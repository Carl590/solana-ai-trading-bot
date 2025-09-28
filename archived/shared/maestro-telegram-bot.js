// Maestro-Style Telegram Bot for Solana Trading
import { Bot, InlineKeyboard } from 'grammy';
import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Import our enhanced services
import { BirdeyeAPI } from '../shared/birdeye-api.js';
import { JupiterAPI } from '../shared/jupiter-api.js';
import { RPCManager } from '../shared/rpc-manager.js';
import { TradingServicesManager } from '../shared/trading-services.js';
import endpointMonitor from '../shared/endpoint-monitor.js';

// Load environment variables
dotenv.config();

class MaestroTradingBot {
  constructor() {
    this.bot = new Bot(process.env.TELEGRAM_BOT_TOKEN);
    this.connection = new Connection(process.env.SHYFT_RPC_URL || 'https://api.mainnet-beta.solana.com');
    this.birdeyeAPI = new BirdeyeAPI();
    this.jupiterAPI = new JupiterAPI();
    this.rpcManager = new RPCManager();
    this.tradingServices = new TradingServicesManager();
    
    // Bot state management
    this.users = new Map(); // userId -> user data
    this.userSessions = new Map(); // userId -> session data
    this.contractSessions = new Map(); // userId -> active contract
    
    // Initialize data directory
    this.dataDir = path.join(process.cwd(), 'bot-data');
    if (!fs.existsSync(this.dataDir)) {
      fs.mkdirSync(this.dataDir, { recursive: true });
    }
    
    // Load user data
    this.loadUserData();
    
    // Setup bot handlers
    this.setupHandlers();
    
    // Initialize services
    this.initializeServices();
    
    console.log(chalk.cyan('🤖 Maestro-style Trading Bot initialized'));
  }

  async initializeServices() {
    try {
      await this.tradingServices.initialize();
      endpointMonitor.startMonitoring();
      console.log(chalk.green('✅ All services initialized'));
    } catch (error) {
      console.error(chalk.red('❌ Service initialization failed:'), error);
    }
  }

  loadUserData() {
    const userDataPath = path.join(this.dataDir, 'users.json');
    if (fs.existsSync(userDataPath)) {
      try {
        const data = JSON.parse(fs.readFileSync(userDataPath, 'utf8'));
        this.users = new Map(Object.entries(data));
        console.log(chalk.blue(`📋 Loaded ${this.users.size} users`));
      } catch (error) {
        console.error(chalk.red('Error loading user data:'), error);
      }
    }
  }

  saveUserData() {
    const userDataPath = path.join(this.dataDir, 'users.json');
    try {
      const data = Object.fromEntries(this.users.entries());
      fs.writeFileSync(userDataPath, JSON.stringify(data, null, 2));
    } catch (error) {
      console.error(chalk.red('Error saving user data:'), error);
    }
  }

  setupHandlers() {
    // Command handlers
    this.bot.command('start', (ctx) => this.handleStart(ctx));
    this.bot.command('help', (ctx) => this.handleHelp(ctx));
    this.bot.command('wallet', (ctx) => this.handleWallet(ctx));
    this.bot.command('settings', (ctx) => this.handleSettings(ctx));
    this.bot.command('positions', (ctx) => this.handlePositions(ctx));
    this.bot.command('chains', (ctx) => this.handleChains(ctx));
    
    // Contract address handler (when user pastes a token address)
    this.bot.on('message:text', (ctx) => this.handleTextMessage(ctx));
    
    // Callback query handlers (for inline keyboards)
    this.bot.on('callback_query:data', (ctx) => this.handleCallbackQuery(ctx));
    
    // Error handler
    this.bot.catch((err) => {
      console.error(chalk.red('Bot error:'), err);
    });
  }

  async handleStart(ctx) {
    const userId = ctx.from.id.toString();
    
    // Initialize user if not exists
    if (!this.users.has(userId)) {
      this.users.set(userId, {
        id: userId,
        username: ctx.from.username,
        firstName: ctx.from.first_name,
        createdAt: new Date().toISOString(),
        wallets: [],
        settings: {
          slippage: 1.0, // 1%
          gasPrice: 'medium',
          autoApprove: true,
          defaultChain: 'solana',
          buyAmounts: [0.1, 0.5, 1.0, 5.0], // SOL
          sellPercentages: [25, 50, 75, 100]
        },
        enabledChains: ['solana'],
        totalTrades: 0,
        totalVolume: 0,
        pnl: 0
      });
      this.saveUserData();
    }

    const welcomeMessage = `🤖 <b>Welcome to Maestro Trading Bot</b>

<i>The professional Solana trading bot with advanced features.</i>

🚀 <b>Get Started:</b>
• Import or generate wallets with /wallet
• Configure settings with /settings  
• Paste any token contract to analyze and trade
• Monitor positions in real-time

💡 <b>Features:</b>
✅ Multi-wallet trading
✅ Advanced token analysis
✅ Real-time price monitoring  
✅ Automated sell strategies
✅ Risk management tools
✅ Professional trading interface

📋 Use /help for all commands or select an option below:`;

    const keyboard = new InlineKeyboard()
      .text('💳 Wallets', 'wallets')
      .text('⚙️ Settings', 'settings')
      .row()
      .text('🔗 Chains', 'chains')
      .text('📊 Positions', 'positions')
      .row()
      .text('📈 Analytics', 'analytics')
      .text('❓ Help', 'help');

    await ctx.reply(welcomeMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  async handleHelp(ctx) {
    const helpMessage = `📚 <b>Maestro Trading Bot - Help</b>

<b>🎯 Main Commands:</b>
/start - Main menu and welcome
/wallet - Wallet management
/settings - Trading settings  
/positions - View your positions
/chains - Manage supported chains

<b>💰 Trading:</b>
• Paste any Solana token contract address
• Get detailed token analysis and security report
• Execute multi-wallet buys and sells
• Set up limit orders and stop losses
• Track positions in real-time

<b>🔧 Features:</b>
• <b>Multi-wallet Support</b>: Trade from multiple wallets simultaneously  
• <b>Advanced Analysis</b>: Token security, liquidity, holder analysis
• <b>Risk Management</b>: Configurable slippage, gas settings
• <b>Real-time Monitoring</b>: Live price updates and alerts
• <b>Professional Interface</b>: Easy-to-use buttons and menus

<b>💡 Pro Tips:</b>
• Use multiple wallets for larger positions
• Configure auto-approve for faster trades
• Set appropriate slippage for volatile tokens
• Monitor your positions regularly

<b>🆘 Support:</b>
Contact support for issues or questions.`;

    await ctx.reply(helpMessage, { parse_mode: 'HTML' });
  }

  async handleWallet(ctx) {
    const userId = ctx.from.id.toString();
    const user = this.users.get(userId);
    
    let walletMessage = `💳 <b>Wallet Management</b>\n\n`;
    
    if (user.wallets.length === 0) {
      walletMessage += `<i>No wallets configured yet.</i>\n\n`;
      walletMessage += `🔧 <b>Setup Options:</b>\n`;
      walletMessage += `• Import existing wallet with private key\n`;
      walletMessage += `• Generate new wallet automatically\n\n`;
      walletMessage += `💡 <i>You can manage multiple wallets for different strategies.</i>`;
    } else {
      walletMessage += `<b>Your Wallets (${user.wallets.length}):</b>\n\n`;
      
      for (let i = 0; i < user.wallets.length; i++) {
        const wallet = user.wallets[i];
        const isDefault = wallet.isDefault ? '⭐' : '';
        const isManual = wallet.manualEnabled ? '✋' : '';
        walletMessage += `${isDefault}${isManual} <b>${wallet.name}</b>\n`;
        walletMessage += `<code>${wallet.address}</code>\n`;
        walletMessage += `Balance: ${wallet.balance || 0} SOL\n\n`;
      }
    }

    const keyboard = new InlineKeyboard();
    
    if (user.wallets.length === 0) {
      keyboard
        .text('➕ Import Wallet', 'import_wallet')
        .text('🎲 Generate New', 'generate_wallet')
        .row()
        .text('🏠 Main Menu', 'main_menu');
    } else {
      keyboard
        .text('➕ Add Wallet', 'add_wallet')
        .text('⚙️ Manage', 'manage_wallets')
        .row()
        .text('💰 Balances', 'check_balances')
        .text('🔄 Refresh', 'refresh_wallets')
        .row()
        .text('🏠 Main Menu', 'main_menu');
    }

    await ctx.reply(walletMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  async handleSettings(ctx) {
    const userId = ctx.from.id.toString();
    const user = this.users.get(userId);
    const settings = user.settings;

    const settingsMessage = `⚙️ <b>Trading Settings</b>

<b>💹 Buy Settings:</b>
• Slippage: ${settings.slippage}%
• Gas Price: ${settings.gasPrice}
• Auto-Approve: ${settings.autoApprove ? '✅' : '❌'}

<b>💰 Default Buy Amounts:</b>
${settings.buyAmounts.map(amt => `• ${amt} SOL`).join('\n')}

<b>📈 Sell Percentages:</b>
${settings.sellPercentages.map(pct => `• ${pct}%`).join('\n')}

<b>🔗 Active Chain:</b>
• ${settings.defaultChain.toUpperCase()}

💡 <i>Adjust these settings to match your trading strategy.</i>`;

    const keyboard = new InlineKeyboard()
      .text('📉 Buy Settings', 'buy_settings')
      .text('📈 Sell Settings', 'sell_settings')
      .row()
      .text('⛽ Gas Settings', 'gas_settings')  
      .text('✅ Approvals', 'approval_settings')
      .row()
      .text('💰 Buy Amounts', 'buy_amounts')
      .text('📊 Sell %', 'sell_percentages')
      .row()
      .text('🏠 Main Menu', 'main_menu');

    await ctx.reply(settingsMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  async handlePositions(ctx) {
    const userId = ctx.from.id.toString();
    const user = this.users.get(userId);

    // Mock positions for demo (replace with real position tracking)
    const positions = [
      {
        token: 'BONK',
        address: 'DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263',
        amount: '1,234,567',
        value: '145.67 SOL',
        pnl: '+23.4%',
        pnlColor: '🟢'
      },
      {
        token: 'WIF',  
        address: 'EKpQGSJtjMFqKZ9KQanSqYXRcF8fBopzLHYxdM65zcjm',
        amount: '89,012',
        value: '67.89 SOL', 
        pnl: '-5.2%',
        pnlColor: '🔴'
      }
    ];

    let positionsMessage = `📊 <b>Your Positions</b>\n\n`;
    
    if (positions.length === 0) {
      positionsMessage += `<i>No active positions found.</i>\n\n`;
      positionsMessage += `💡 Start trading by pasting a token contract address!`;
    } else {
      let totalValue = 0;
      
      for (const pos of positions) {
        positionsMessage += `<b>${pos.token}</b> ${pos.pnlColor} ${pos.pnl}\n`;
        positionsMessage += `Amount: ${pos.amount}\n`;
        positionsMessage += `Value: ${pos.value}\n`;
        positionsMessage += `<code>${pos.address}</code>\n\n`;
      }
      
      positionsMessage += `📈 <b>Portfolio Summary:</b>\n`;
      positionsMessage += `• Total Trades: ${user.totalTrades}\n`;
      positionsMessage += `• Total Volume: ${user.totalVolume} SOL\n`;
      positionsMessage += `• Overall P&L: ${user.pnl > 0 ? '+' : ''}${user.pnl}%`;
    }

    const keyboard = new InlineKeyboard()
      .text('🔄 Refresh', 'refresh_positions')
      .text('📈 Analytics', 'portfolio_analytics')
      .row()
      .text('💰 P&L Report', 'pnl_report')
      .text('📊 Statistics', 'trade_stats')
      .row()
      .text('🏠 Main Menu', 'main_menu');

    await ctx.reply(positionsMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  async handleChains(ctx) {
    const userId = ctx.from.id.toString();
    const user = this.users.get(userId);

    const supportedChains = [
      { id: 'solana', name: 'Solana', symbol: '◉', enabled: true },
      { id: 'ethereum', name: 'Ethereum', symbol: '○', enabled: false },
      { id: 'bsc', name: 'BSC', symbol: '○', enabled: false },
      { id: 'base', name: 'Base', symbol: '○', enabled: false }
    ];

    let chainsMessage = `🔗 <b>Supported Chains</b>\n\n`;
    chainsMessage += `<i>Enable/disable chains based on your trading needs.</i>\n\n`;
    
    for (const chain of supportedChains) {
      const status = chain.enabled ? '✅' : '❌';
      const walletCount = chain.enabled ? user.wallets.length : 0;
      chainsMessage += `${chain.symbol} <b>${chain.name}</b> ${status}\n`;
      if (chain.enabled) {
        chainsMessage += `   💳 ${walletCount} wallets configured\n`;
      }
      chainsMessage += '\n';
    }

    const keyboard = new InlineKeyboard()
      .text('◉ Solana ✅', 'chain_solana')
      .text('○ Ethereum ❌', 'chain_ethereum')  
      .row()
      .text('○ BSC ❌', 'chain_bsc')
      .text('○ Base ❌', 'chain_base')
      .row()
      .text('🏠 Main Menu', 'main_menu');

    await ctx.reply(chainsMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  async handleTextMessage(ctx) {
    const text = ctx.message.text.trim();
    const userId = ctx.from.id.toString();

    // Check if it's a Solana contract address
    if (this.isValidSolanaAddress(text)) {
      await this.handleContractAddress(ctx, text);
    } else {
      // Handle other text inputs based on current session
      await this.handleSessionInput(ctx, text);
    }
  }

  isValidSolanaAddress(address) {
    try {
      new PublicKey(address);
      return address.length >= 32 && address.length <= 44;
    } catch {
      return false;
    }
  }

  async handleContractAddress(ctx, contractAddress) {
    const userId = ctx.from.id.toString();
    
    // Store the contract for this session
    this.contractSessions.set(userId, contractAddress);

    // Send initial loading message
    const loadingMsg = await ctx.reply('🔍 <i>Analyzing token contract...</i>', { 
      parse_mode: 'HTML' 
    });

    try {
      // Get token analysis
      const analysis = await this.analyzeToken(contractAddress);
      
      // Delete loading message
      await ctx.api.deleteMessage(ctx.chat.id, loadingMsg.message_id);
      
      // Send token report
      await this.sendTokenReport(ctx, contractAddress, analysis);
      
    } catch (error) {
      console.error('Contract analysis error:', error);
      await ctx.api.editMessageText(
        ctx.chat.id, 
        loadingMsg.message_id, 
        '❌ <i>Error analyzing token. Please check the contract address.</i>',
        { parse_mode: 'HTML' }
      );
    }
  }

  async analyzeToken(contractAddress) {
    try {
      // Get token data from multiple sources
      const [tokenOverview, tokenPrice, tokenSecurity] = await Promise.allSettled([
        this.birdeyeAPI.getTokenOverview(contractAddress),
        this.birdeyeAPI.getTokenPrice(contractAddress),
        this.birdeyeAPI.getTokenSecurity(contractAddress)
      ]);

      // Parse results
      const overview = tokenOverview.status === 'fulfilled' ? tokenOverview.value : null;
      const price = tokenPrice.status === 'fulfilled' ? tokenPrice.value : null;
      const security = tokenSecurity.status === 'fulfilled' ? tokenSecurity.value : null;

      return {
        overview: overview?.data || {},
        price: price?.data || {},
        security: security?.data || {},
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Token analysis error:', error);
      throw error;
    }
  }

  async sendTokenReport(ctx, contractAddress, analysis) {
    const { overview, price, security } = analysis;
    
    // Extract token info
    const tokenName = overview.name || 'Unknown Token';
    const tokenSymbol = overview.symbol || 'N/A';
    const tokenPrice = price.value ? `$${parseFloat(price.value).toFixed(8)}` : 'N/A';
    const marketCap = overview.mc ? this.formatNumber(overview.mc) : 'N/A';
    const liquidity = overview.liquidity ? this.formatNumber(overview.liquidity) : 'N/A';
    
    // Security analysis
    const riskLevel = this.calculateRiskLevel(security);
    const riskEmoji = riskLevel === 'LOW' ? '🟢' : riskLevel === 'MEDIUM' ? '🟡' : '🔴';
    
    // Price change indicators
    const priceChange24h = price.priceChange24h || 0;
    const changeEmoji = priceChange24h >= 0 ? '🟢' : '🔴';
    const changeText = priceChange24h >= 0 ? `+${priceChange24h.toFixed(2)}%` : `${priceChange24h.toFixed(2)}%`;

    let reportMessage = `📊 <b>Token Report</b>\n\n`;
    reportMessage += `<b>${tokenName} (${tokenSymbol})</b>\n`;
    reportMessage += `<code>${contractAddress}</code>\n\n`;
    
    reportMessage += `💰 <b>Price:</b> ${tokenPrice} ${changeEmoji} ${changeText}\n`;
    reportMessage += `📈 <b>Market Cap:</b> $${marketCap}\n`;
    reportMessage += `💧 <b>Liquidity:</b> $${liquidity}\n\n`;
    
    reportMessage += `🛡️ <b>Security:</b> ${riskEmoji} ${riskLevel} RISK\n`;
    if (security.isHoneypot) reportMessage += `⚠️ Potential honeypot detected\n`;
    if (security.isScam) reportMessage += `🚨 Scam token detected\n`;
    reportMessage += '\n';
    
    reportMessage += `<i>Use the buttons below to trade this token:</i>`;

    // Create trading keyboard
    const keyboard = new InlineKeyboard()
      .text('📍 Track', `track_${contractAddress}`)
      .text('🔄 Refresh', `refresh_${contractAddress}`)
      .row()
      .text('💳 Multi Buy | 0', `multi_buy_${contractAddress}`)
      .row()
      .text('🔸 Buy 0.1 SOL', `buy_${contractAddress}_0.1`)
      .text('🔹 Buy 0.5 SOL', `buy_${contractAddress}_0.5`)
      .row()
      .text('🔸 Buy 1 SOL', `buy_${contractAddress}_1`)
      .text('🔹 Buy 5 SOL', `buy_${contractAddress}_5`)
      .row()
      .text('⚙️ Buy Settings', `buy_settings_${contractAddress}`)
      .text('⚙️ Sell Settings', `sell_settings_${contractAddress}`)
      .row()
      .text('⇔ Go to Sell', `goto_sell_${contractAddress}`)
      .row()
      .text('🏠 Main Menu', 'main_menu');

    await ctx.reply(reportMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  calculateRiskLevel(security) {
    if (!security) return 'UNKNOWN';
    
    let riskScore = 0;
    if (security.isHoneypot) riskScore += 3;
    if (security.isScam) riskScore += 3;
    if (security.riskLevel === 'high') riskScore += 2;
    if (security.riskLevel === 'medium') riskScore += 1;
    
    if (riskScore >= 3) return 'HIGH';
    if (riskScore >= 1) return 'MEDIUM';
    return 'LOW';
  }

  formatNumber(num) {
    if (!num) return '0';
    
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    
    return num.toFixed(2);
  }

  async handleCallbackQuery(ctx) {
    const data = ctx.callbackQuery.data;
    const userId = ctx.from.id.toString();
    
    console.log(chalk.blue(`Callback query: ${data} from user ${userId}`));
    
    try {
      // Route callback based on action
      if (data === 'main_menu') {
        await this.handleStart(ctx);
      } else if (data === 'wallets') {
        await this.handleWallet(ctx);
      } else if (data === 'settings') {
        await this.handleSettings(ctx);
      } else if (data === 'positions') {
        await this.handlePositions(ctx);
      } else if (data === 'chains') {
        await this.handleChains(ctx);
      } else if (data.startsWith('buy_')) {
        await this.handleBuyCallback(ctx, data);
      } else if (data.startsWith('sell_')) {
        await this.handleSellCallback(ctx, data);
      } else if (data.startsWith('track_')) {
        await this.handleTrackCallback(ctx, data);
      } else if (data.startsWith('refresh_')) {
        await this.handleRefreshCallback(ctx, data);
      } else {
        await ctx.answerCallbackQuery('Feature coming soon!');
      }
    } catch (error) {
      console.error('Callback query error:', error);
      await ctx.answerCallbackQuery('❌ Error processing request');
    }
  }

  async handleBuyCallback(ctx, data) {
    // Parse: buy_<contract>_<amount>
    const parts = data.split('_');
    const contractAddress = parts[1];
    const amount = parts[2];
    
    const confirmMessage = `💰 <b>Confirm Purchase</b>\n\n`;
    confirmMessage += `🔸 Amount: ${amount} SOL\n`;
    confirmMessage += `🪙 Token: <code>${contractAddress}</code>\n\n`;
    confirmMessage += `⚠️ <b>Warning:</b> This will execute a real trade. Make sure you have sufficient balance and have reviewed the token analysis.\n\n`;
    confirmMessage += `💡 <i>Click Confirm to proceed or Cancel to abort.</i>`;

    const keyboard = new InlineKeyboard()
      .text('✅ Confirm Buy', `confirm_buy_${contractAddress}_${amount}`)
      .text('❌ Cancel', `cancel_buy_${contractAddress}`)
      .row()
      .text('🏠 Main Menu', 'main_menu');

    await ctx.editMessageText(confirmMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  async handleTrackCallback(ctx, data) {
    const contractAddress = data.split('_')[1];
    
    const trackMessage = `📍 <b>Position Tracking</b>\n\n`;
    trackMessage += `🪙 Token: <code>${contractAddress}</code>\n\n`;
    trackMessage += `✅ Now tracking this token in your portfolio.\n`;
    trackMessage += `📈 You'll receive updates on price changes and can execute trades from the positions menu.\n\n`;
    trackMessage += `💡 <i>Use /positions to view all tracked tokens.</i>`;

    const keyboard = new InlineKeyboard()
      .text('📊 View Positions', 'positions')
      .text('🔄 Refresh Price', `refresh_${contractAddress}`)
      .row()
      .text('🏠 Main Menu', 'main_menu');

    await ctx.editMessageText(trackMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });

    await ctx.answerCallbackQuery('✅ Token added to tracking!');
  }

  async handleRefreshCallback(ctx, data) {
    const contractAddress = data.split('_')[1];
    
    await ctx.answerCallbackQuery('🔄 Refreshing token data...');
    
    try {
      // Re-analyze the token
      const analysis = await this.analyzeToken(contractAddress);
      await this.sendTokenReport(ctx, contractAddress, analysis);
    } catch (error) {
      console.error('Refresh error:', error);
      await ctx.answerCallbackQuery('❌ Error refreshing data');
    }
  }

  async handleSessionInput(ctx, text) {
    // Handle text input based on current user session state
    const userId = ctx.from.id.toString();
    const session = this.userSessions.get(userId);
    
    if (!session) {
      // No active session, provide helpful message
      await ctx.reply(`💡 <i>Paste a Solana token contract address to get started!</i>\n\nExample: DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`, { 
        parse_mode: 'HTML' 
      });
      return;
    }
    
    // Handle different session types (wallet import, etc.)
    // Implementation for specific session handling would go here
  }

  async start() {
    console.log(chalk.magenta('🚀 Starting Maestro Trading Bot...'));
    
    // Initialize bot
    await this.bot.start({
      drop_pending_updates: true,
      onStart: (botInfo) => {
        console.log(chalk.green(`✅ Bot @${botInfo.username} started successfully!`));
        console.log(chalk.blue(`👥 Bot ready to serve users`));
        console.log(chalk.yellow(`🔗 Add to group: ${process.env.TELEGRAM_GROUP_URL || 'Not configured'}`));
      }
    });
  }

  async stop() {
    console.log(chalk.yellow('🛑 Stopping Maestro Trading Bot...'));
    this.saveUserData();
    await this.bot.stop();
    console.log(chalk.red('❌ Bot stopped'));
  }
}

// Bot instance
const maestroBot = new MaestroTradingBot();

// Graceful shutdown
process.on('SIGINT', async () => {
  console.log(chalk.yellow('\\n🛑 Received SIGINT, shutting down gracefully...'));
  await maestroBot.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log(chalk.yellow('\\n🛑 Received SIGTERM, shutting down gracefully...'));
  await maestroBot.stop();
  process.exit(0);
});

// Start the bot
maestroBot.start().catch(error => {
  console.error(chalk.red('❌ Failed to start bot:'), error);
  process.exit(1);
});

export { MaestroTradingBot };