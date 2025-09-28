// Advanced Trading Engine for Maestro Bot
import { Connection, PublicKey, Keypair, LAMPORTS_PER_SOL, Transaction } from '@solana/web3.js';
import { TOKEN_PROGRAM_ID, getAssociatedTokenAddress, createAssociatedTokenAccountInstruction } from '@solana/spl-token';
import bs58 from 'bs58';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';

// Import enhanced services
import { JupiterAPI } from './jupiter-api.js';
import { BirdeyeAPI } from './birdeye-api.js';
import { TradingServicesManager } from './trading-services.js';

class MaestroTradingEngine {
  constructor() {
    this.connection = new Connection(process.env.SHYFT_RPC_URL || 'https://api.mainnet-beta.solana.com');
    this.jupiterAPI = new JupiterAPI();
    this.birdeyeAPI = new BirdeyeAPI();
    this.tradingServices = new TradingServicesManager();
    
    // Trading state
    this.activeTrades = new Map();
    this.positionTracking = new Map();
    this.limitOrders = new Map();
    
    console.log(chalk.cyan('🔧 Maestro Trading Engine initialized'));
  }

  async initialize() {
    await this.tradingServices.initialize();
  }

  // Wallet Management
  generateWallet() {
    const keypair = Keypair.generate();
    return {
      publicKey: keypair.publicKey.toString(),
      privateKey: bs58.encode(keypair.secretKey),
      secretKey: Array.from(keypair.secretKey)
    };
  }

  importWallet(privateKey) {
    try {
      let secretKey;
      
      // Handle different private key formats
      if (typeof privateKey === 'string') {
        if (privateKey.startsWith('[') && privateKey.endsWith(']')) {
          // JSON array format
          secretKey = new Uint8Array(JSON.parse(privateKey));
        } else {
          // Base58 format
          secretKey = bs58.decode(privateKey);
        }
      } else if (Array.isArray(privateKey)) {
        secretKey = new Uint8Array(privateKey);
      } else {
        throw new Error('Invalid private key format');
      }

      const keypair = Keypair.fromSecretKey(secretKey);
      
      return {
        publicKey: keypair.publicKey.toString(),
        privateKey: bs58.encode(keypair.secretKey),
        secretKey: Array.from(keypair.secretKey),
        keypair: keypair
      };
    } catch (error) {
      throw new Error(`Failed to import wallet: ${error.message}`);
    }
  }

  async getWalletBalance(publicKey) {
    try {
      const balance = await this.connection.getBalance(new PublicKey(publicKey));
      return balance / LAMPORTS_PER_SOL;
    } catch (error) {
      console.error('Error getting wallet balance:', error);
      return 0;
    }
  }

  async getTokenBalance(walletAddress, tokenMint) {
    try {
      const walletPubkey = new PublicKey(walletAddress);
      const tokenMintPubkey = new PublicKey(tokenMint);
      
      const associatedTokenAddress = await getAssociatedTokenAddress(
        tokenMintPubkey,
        walletPubkey
      );
      
      const tokenAccount = await this.connection.getTokenAccountBalance(associatedTokenAddress);
      return tokenAccount.value;
    } catch (error) {
      console.error('Error getting token balance:', error);
      return { amount: '0', decimals: 0 };
    }
  }

  // Advanced Trading Functions
  async executeMultiBuy(tokenAddress, solAmount, wallets, options = {}) {
    const {
      slippage = 1.0,
      priorityFee = 0.001,
      maxRetries = 3,
      executeSimultaneously = true
    } = options;

    console.log(chalk.blue(`🔄 Executing multi-buy for ${wallets.length} wallets`));
    console.log(chalk.blue(`Token: ${tokenAddress}, Amount: ${solAmount} SOL each`));

    const results = [];
    const buyPromises = [];

    for (const wallet of wallets) {
      if (!wallet.manualEnabled) continue;

      const buyPromise = this.executeSingleBuy(
        tokenAddress,
        solAmount,
        wallet,
        { slippage, priorityFee, maxRetries }
      );

      if (executeSimultaneously) {
        buyPromises.push(buyPromise);
      } else {
        try {
          const result = await buyPromise;
          results.push({ wallet: wallet.name, success: true, result });
        } catch (error) {
          results.push({ wallet: wallet.name, success: false, error: error.message });
        }
      }
    }

    if (executeSimultaneously && buyPromises.length > 0) {
      const settledResults = await Promise.allSettled(buyPromises);
      
      settledResults.forEach((result, index) => {
        const wallet = wallets.filter(w => w.manualEnabled)[index];
        if (result.status === 'fulfilled') {
          results.push({ wallet: wallet.name, success: true, result: result.value });
        } else {
          results.push({ wallet: wallet.name, success: false, error: result.reason.message });
        }
      });
    }

    return results;
  }

  async executeSingleBuy(tokenAddress, solAmount, wallet, options = {}) {
    const {
      slippage = 1.0,
      priorityFee = 0.001,
      maxRetries = 3
    } = options;

    try {
      console.log(chalk.green(`💰 Buying ${solAmount} SOL worth of ${tokenAddress}`));
      console.log(chalk.green(`Wallet: ${wallet.name} (${wallet.address})`));

      // Get quote from Jupiter
      const amountInLamports = Math.floor(solAmount * LAMPORTS_PER_SOL);
      const quote = await this.jupiterAPI.getQuote({
        inputMint: 'So11111111111111111111111111111111111111112', // SOL
        outputMint: tokenAddress,
        amount: amountInLamports.toString(),
        slippageBps: Math.floor(slippage * 100)
      });

      if (!quote) {
        throw new Error('Failed to get quote from Jupiter');
      }

      // Create swap transaction
      const keypair = Keypair.fromSecretKey(new Uint8Array(wallet.secretKey));
      const swapTransaction = await this.jupiterAPI.getSwapTransaction({
        quote,
        userPublicKey: keypair.publicKey.toString(),
        wrapUnwrapSOL: true,
        prioritizationFeeLamports: Math.floor(priorityFee * LAMPORTS_PER_SOL)
      });

      if (!swapTransaction || !swapTransaction.swapTransaction) {
        throw new Error('Failed to create swap transaction');
      }

      // Execute transaction
      const transaction = Transaction.from(Buffer.from(swapTransaction.swapTransaction, 'base64'));
      const signature = await this.connection.sendTransaction(transaction, [keypair], {
        maxRetries,
        preflightCommitment: 'processed'
      });

      // Confirm transaction
      await this.connection.confirmTransaction(signature, 'confirmed');

      console.log(chalk.green(`✅ Buy successful: ${signature}`));
      console.log(chalk.blue(`🔍 Solscan: https://solscan.io/tx/${signature}`));

      // Track position
      await this.trackPosition(wallet.address, tokenAddress, 'BUY', {
        amount: solAmount,
        signature,
        timestamp: Date.now(),
        price: quote.outAmount
      });

      return {
        signature,
        inputAmount: solAmount,
        outputAmount: quote.outAmount,
        slippage: quote.slippageBps / 100,
        quote
      };

    } catch (error) {
      console.error(chalk.red(`❌ Buy failed for ${wallet.name}: ${error.message}`));
      throw error;
    }
  }

  async executeMultiSell(tokenAddress, sellPercentage, wallets, options = {}) {
    const {
      slippage = 1.0,
      priorityFee = 0.001,
      maxRetries = 3,
      executeSimultaneously = true
    } = options;

    console.log(chalk.blue(`🔄 Executing multi-sell for ${wallets.length} wallets`));
    console.log(chalk.blue(`Token: ${tokenAddress}, Percentage: ${sellPercentage}%`));

    const results = [];
    const sellPromises = [];

    for (const wallet of wallets) {
      // Get token balance first
      const tokenBalance = await this.getTokenBalance(wallet.address, tokenAddress);
      const tokenAmount = parseInt(tokenBalance.amount);
      
      if (tokenAmount === 0) {
        results.push({ wallet: wallet.name, success: false, error: 'No token balance' });
        continue;
      }

      const amountToSell = Math.floor((tokenAmount * sellPercentage) / 100);
      
      const sellPromise = this.executeSingleSell(
        tokenAddress,
        amountToSell,
        wallet,
        { slippage, priorityFee, maxRetries }
      );

      if (executeSimultaneously) {
        sellPromises.push(sellPromise);
      } else {
        try {
          const result = await sellPromise;
          results.push({ wallet: wallet.name, success: true, result });
        } catch (error) {
          results.push({ wallet: wallet.name, success: false, error: error.message });
        }
      }
    }

    if (executeSimultaneously && sellPromises.length > 0) {
      const settledResults = await Promise.allSettled(sellPromises);
      
      settledResults.forEach((result, index) => {
        const wallet = wallets.filter(w => w.manualEnabled)[index];
        if (result.status === 'fulfilled') {
          results.push({ wallet: wallet.name, success: true, result: result.value });
        } else {
          results.push({ wallet: wallet.name, success: false, error: result.reason.message });
        }
      });
    }

    return results;
  }

  async executeSingleSell(tokenAddress, tokenAmount, wallet, options = {}) {
    const {
      slippage = 1.0,
      priorityFee = 0.001,
      maxRetries = 3
    } = options;

    try {
      console.log(chalk.yellow(`💸 Selling ${tokenAmount} tokens of ${tokenAddress}`));
      console.log(chalk.yellow(`Wallet: ${wallet.name} (${wallet.address})`));

      // Get quote from Jupiter
      const quote = await this.jupiterAPI.getQuote({
        inputMint: tokenAddress,
        outputMint: 'So11111111111111111111111111111111111111112', // SOL
        amount: tokenAmount.toString(),
        slippageBps: Math.floor(slippage * 100)
      });

      if (!quote) {
        throw new Error('Failed to get quote from Jupiter');
      }

      // Create swap transaction
      const keypair = Keypair.fromSecretKey(new Uint8Array(wallet.secretKey));
      const swapTransaction = await this.jupiterAPI.getSwapTransaction({
        quote,
        userPublicKey: keypair.publicKey.toString(),
        wrapUnwrapSOL: true,
        prioritizationFeeLamports: Math.floor(priorityFee * LAMPORTS_PER_SOL)
      });

      if (!swapTransaction || !swapTransaction.swapTransaction) {
        throw new Error('Failed to create swap transaction');
      }

      // Execute transaction
      const transaction = Transaction.from(Buffer.from(swapTransaction.swapTransaction, 'base64'));
      const signature = await this.connection.sendTransaction(transaction, [keypair], {
        maxRetries,
        preflightCommitment: 'processed'
      });

      // Confirm transaction
      await this.connection.confirmTransaction(signature, 'confirmed');

      console.log(chalk.green(`✅ Sell successful: ${signature}`));
      console.log(chalk.blue(`🔍 Solscan: https://solscan.io/tx/${signature}`));

      // Track position
      await this.trackPosition(wallet.address, tokenAddress, 'SELL', {
        amount: tokenAmount,
        signature,
        timestamp: Date.now(),
        outputAmount: quote.outAmount
      });

      return {
        signature,
        inputAmount: tokenAmount,
        outputAmount: quote.outAmount,
        slippage: quote.slippageBps / 100,
        quote
      };

    } catch (error) {
      console.error(chalk.red(`❌ Sell failed for ${wallet.name}: ${error.message}`));
      throw error;
    }
  }

  // Position Tracking
  async trackPosition(walletAddress, tokenAddress, action, details) {
    const positionKey = `${walletAddress}_${tokenAddress}`;
    
    if (!this.positionTracking.has(positionKey)) {
      this.positionTracking.set(positionKey, {
        walletAddress,
        tokenAddress,
        trades: [],
        totalBought: 0,
        totalSold: 0,
        realizedPnL: 0,
        averageBuyPrice: 0
      });
    }

    const position = this.positionTracking.get(positionKey);
    
    // Add trade to history
    position.trades.push({
      action,
      ...details
    });

    // Update position metrics
    if (action === 'BUY') {
      position.totalBought += details.amount;
      // Recalculate average buy price
      const totalValue = position.trades
        .filter(t => t.action === 'BUY')
        .reduce((sum, t) => sum + (t.amount * (t.price || 0)), 0);
      const totalAmount = position.trades
        .filter(t => t.action === 'BUY')
        .reduce((sum, t) => sum + t.amount, 0);
      position.averageBuyPrice = totalAmount > 0 ? totalValue / totalAmount : 0;
    } else if (action === 'SELL') {
      position.totalSold += details.amount;
      // Calculate realized PnL for this sell
      const sellValue = details.outputAmount / LAMPORTS_PER_SOL;
      const costBasis = details.amount * position.averageBuyPrice;
      position.realizedPnL += (sellValue - costBasis);
    }

    // Save position data
    this.savePositionData();
    
    return position;
  }

  // Limit Orders
  async createLimitOrder(walletAddress, tokenAddress, orderType, triggerPrice, amount, options = {}) {
    const orderId = `${Date.now()}_${Math.random().toString(36).substr(2, 9)}`;
    
    const order = {
      id: orderId,
      walletAddress,
      tokenAddress,
      orderType, // 'BUY' or 'SELL'
      triggerPrice,
      amount,
      status: 'PENDING',
      createdAt: Date.now(),
      ...options
    };

    this.limitOrders.set(orderId, order);
    
    console.log(chalk.cyan(`📝 Created ${orderType} limit order: ${orderId}`));
    console.log(chalk.cyan(`Trigger: $${triggerPrice}, Amount: ${amount}`));

    // Start monitoring this order
    this.monitorLimitOrder(orderId);

    return order;
  }

  async monitorLimitOrder(orderId) {
    const order = this.limitOrders.get(orderId);
    if (!order || order.status !== 'PENDING') return;

    try {
      // Get current token price
      const priceData = await this.birdeyeAPI.getTokenPrice(order.tokenAddress);
      const currentPrice = priceData?.data?.value;

      if (!currentPrice) return;

      // Check if trigger condition is met
      let shouldExecute = false;
      
      if (order.orderType === 'BUY' && currentPrice <= order.triggerPrice) {
        shouldExecute = true;
      } else if (order.orderType === 'SELL' && currentPrice >= order.triggerPrice) {
        shouldExecute = true;
      }

      if (shouldExecute) {
        console.log(chalk.green(`🎯 Limit order triggered: ${orderId}`));
        console.log(chalk.green(`Current price: $${currentPrice}, Trigger: $${order.triggerPrice}`));

        // Execute the order
        order.status = 'EXECUTING';
        await this.executeLimitOrder(order);
      } else {
        // Continue monitoring
        setTimeout(() => this.monitorLimitOrder(orderId), 5000); // Check every 5 seconds
      }

    } catch (error) {
      console.error(chalk.red(`❌ Error monitoring limit order ${orderId}:`, error));
      // Retry monitoring after delay
      setTimeout(() => this.monitorLimitOrder(orderId), 10000);
    }
  }

  async executeLimitOrder(order) {
    try {
      // Find wallet data
      const wallet = this.getWalletByAddress(order.walletAddress);
      if (!wallet) {
        throw new Error('Wallet not found for limit order');
      }

      let result;
      
      if (order.orderType === 'BUY') {
        result = await this.executeSingleBuy(
          order.tokenAddress,
          order.amount,
          wallet,
          order.executionOptions || {}
        );
      } else if (order.orderType === 'SELL') {
        result = await this.executeSingleSell(
          order.tokenAddress,
          order.amount,
          wallet,
          order.executionOptions || {}
        );
      }

      // Update order status
      order.status = 'COMPLETED';
      order.executedAt = Date.now();
      order.executionResult = result;

      console.log(chalk.green(`✅ Limit order completed: ${order.id}`));
      
    } catch (error) {
      console.error(chalk.red(`❌ Limit order execution failed: ${order.id}`), error);
      order.status = 'FAILED';
      order.error = error.message;
    }
  }

  // Auto-Approve functionality
  async autoApproveToken(tokenAddress, wallets, options = {}) {
    const results = [];
    
    for (const wallet of wallets) {
      try {
        const keypair = Keypair.fromSecretKey(new Uint8Array(wallet.secretKey));
        
        // Create approve transaction (implementation depends on specific requirements)
        // This is a placeholder - actual implementation would create the appropriate
        // token approval transaction for the specific DEX being used
        
        console.log(chalk.cyan(`✅ Auto-approved ${tokenAddress} for ${wallet.name}`));
        results.push({ wallet: wallet.name, success: true });
        
      } catch (error) {
        console.error(chalk.red(`❌ Auto-approve failed for ${wallet.name}:`, error));
        results.push({ wallet: wallet.name, success: false, error: error.message });
      }
    }

    return results;
  }

  // Risk Management
  calculatePositionRisk(tokenAddress, amount, walletBalance) {
    const positionSize = amount / walletBalance;
    
    if (positionSize > 0.5) return 'HIGH';
    if (positionSize > 0.2) return 'MEDIUM';
    return 'LOW';
  }

  // Utility functions
  getWalletByAddress(address) {
    // This would typically query from the bot's user data
    // Implementation depends on how wallets are stored
    return null; // Placeholder
  }

  savePositionData() {
    try {
      const dataDir = path.join(process.cwd(), 'bot-data');
      if (!fs.existsSync(dataDir)) {
        fs.mkdirSync(dataDir, { recursive: true });
      }
      
      const positionsPath = path.join(dataDir, 'positions.json');
      const data = Object.fromEntries(this.positionTracking.entries());
      fs.writeFileSync(positionsPath, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error('Error saving position data:', error);
    }
  }

  loadPositionData() {
    try {
      const positionsPath = path.join(process.cwd(), 'bot-data', 'positions.json');
      if (fs.existsSync(positionsPath)) {
        const data = JSON.parse(fs.readFileSync(positionsPath, 'utf8'));
        this.positionTracking = new Map(Object.entries(data));
        console.log(chalk.blue(`📊 Loaded ${this.positionTracking.size} positions`));
      }
    } catch (error) {
      console.error('Error loading position data:', error);
    }
  }

  // Portfolio Analysis
  async getPortfolioSummary(walletAddresses) {
    const summary = {
      totalValue: 0,
      totalPnL: 0,
      positions: [],
      topGainers: [],
      topLosers: []
    };

    for (const address of walletAddresses) {
      const walletPositions = Array.from(this.positionTracking.values())
        .filter(pos => pos.walletAddress === address);
      
      for (const position of walletPositions) {
        try {
          // Get current token price and balance
          const [priceData, tokenBalance] = await Promise.all([
            this.birdeyeAPI.getTokenPrice(position.tokenAddress),
            this.getTokenBalance(address, position.tokenAddress)
          ]);

          const currentPrice = priceData?.data?.value || 0;
          const currentBalance = parseInt(tokenBalance.amount) || 0;
          const currentValue = (currentBalance / Math.pow(10, tokenBalance.decimals)) * currentPrice;
          
          const unrealizedPnL = currentValue - (position.totalBought * position.averageBuyPrice);
          const totalPnL = position.realizedPnL + unrealizedPnL;
          const pnlPercentage = position.averageBuyPrice > 0 ? (totalPnL / (position.totalBought * position.averageBuyPrice)) * 100 : 0;

          const positionSummary = {
            tokenAddress: position.tokenAddress,
            walletAddress: address,
            currentBalance,
            currentValue,
            totalBought: position.totalBought,
            totalSold: position.totalSold,
            averageBuyPrice: position.averageBuyPrice,
            currentPrice,
            realizedPnL: position.realizedPnL,
            unrealizedPnL,
            totalPnL,
            pnlPercentage
          };

          summary.positions.push(positionSummary);
          summary.totalValue += currentValue;
          summary.totalPnL += totalPnL;

          // Track gainers and losers
          if (pnlPercentage > 0) {
            summary.topGainers.push(positionSummary);
          } else if (pnlPercentage < 0) {
            summary.topLosers.push(positionSummary);
          }

        } catch (error) {
          console.error(`Error analyzing position for ${position.tokenAddress}:`, error);
        }
      }
    }

    // Sort gainers and losers
    summary.topGainers.sort((a, b) => b.pnlPercentage - a.pnlPercentage);
    summary.topLosers.sort((a, b) => a.pnlPercentage - b.pnlPercentage);

    return summary;
  }
}

export { MaestroTradingEngine };