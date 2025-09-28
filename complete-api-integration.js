// ====================================================================
// 🚀 SOLANA AI TRADING BOT - COMPLETE API INTEGRATION
// ====================================================================
// All APIs and endpoints consolidated in one file for easy access
// Includes: Birdeye API, Jupiter API, Trading Services, RPC Management
// 
// Author: Carl590
// Repository: https://github.com/Carl590/solana-ai-trading-bot
// ====================================================================

import axios from 'axios';
import { Connection, PublicKey, SystemProgram, Transaction, VersionedTransaction } from '@solana/web3.js';

// ====================================================================
// 🔧 CONFIGURATION
// ====================================================================

const API_CONFIG = {
  timeout: 30000,
  retries: 3,
  retryDelay: 1000,
  headers: {
    'Content-Type': 'application/json',
    'User-Agent': 'Solana-AI-Trading-Bot/1.0'
  }
};

// Birdeye API Configuration
const BIRDEYE_CONFIG = {
  baseUrl: 'https://public-api.birdeye.so',
  apiKey: process.env.BIRDEYE_API_KEY || 'demo-key',
  headers: {
    'X-API-KEY': process.env.BIRDEYE_API_KEY || 'demo-key',
    'Accept': 'application/json'
  }
};

// Jupiter API Configuration
const JUPITER_CONFIG = {
  baseUrl: 'https://quote-api.jup.ag/v6',
  ultraUrl: 'https://jupiter-swap-api.quiknode.pro',
  swapUrl: 'https://swap-api.jupiter-aggregator.network',
  priceUrl: 'https://price.jup.ag/v4',
  tokenUrl: 'https://token.jup.ag',
  headers: {
    'Accept': 'application/json'
  }
};

// Trading Services Configuration
const TRADING_SERVICES = {
  nozomi: {
    baseUrl: 'https://api.nozomi.ai',
    apiKey: process.env.NOZOMI_API_KEY,
    timeout: 15000
  },
  nextblock: {
    baseUrl: 'https://api.nextblock.dev',
    apiKey: process.env.NEXTBLOCK_API_KEY,
    timeout: 10000
  },
  zeroslot: {
    baseUrl: 'https://api.0slot.com',
    apiKey: process.env.ZEROSLOT_API_KEY,
    timeout: 12000
  }
};

// RPC Configuration
const RPC_ENDPOINTS = {
  primary: process.env.RPC_ENDPOINT || 'https://api.mainnet-beta.solana.com',
  backup: [
    'https://solana-mainnet.g.alchemy.com/v2/' + (process.env.ALCHEMY_API_KEY || ''),
    'https://rpc.ankr.com/solana',
    'https://solana-api.projectserum.com',
    'https://api.mainnet-beta.solana.com',
    'https://solana.public-rpc.com'
  ]
};

// ====================================================================
// 🦅 BIRDEYE API CLASS - Market Data & Analytics
// ====================================================================

class BirdeyeAPI {
  constructor() {
    this.baseUrl = BIRDEYE_CONFIG.baseUrl;
    this.apiKey = BIRDEYE_CONFIG.apiKey;
    this.headers = BIRDEYE_CONFIG.headers;
    this.client = axios.create({
      baseURL: this.baseUrl,
      timeout: API_CONFIG.timeout,
      headers: this.headers
    });
  }

  async makeRequest(endpoint, params = {}, method = 'GET', data = null) {
    try {
      const config = {
        method,
        url: endpoint,
        params: method === 'GET' ? params : undefined,
        data: method === 'POST' ? data : undefined
      };
      const response = await this.client(config);
      return response.data;
    } catch (error) {
      console.error(`Birdeye API Error: ${error.message}`);
      throw error;
    }
  }

  // ==================== PRICE ENDPOINTS ====================
  
  // Get latest price for a token
  async getTokenPrice(address) {
    return this.makeRequest('/defi/price', { address });
  }

  // Get multiple token prices (up to 100)
  async getMultiplePrices(addresses) {
    const addressList = Array.isArray(addresses) ? addresses.join(',') : addresses;
    return this.makeRequest('/defi/multi_price', { list_address: addressList });
  }

  // Get price & volume data
  async getPriceVolume(address) {
    return this.makeRequest('/defi/price_volume/single', { address });
  }

  // Get multiple price & volume data
  async getMultiplePriceVolume(addresses) {
    return this.makeRequest('/defi/price_volume/multi', {}, 'POST', { list_address: addresses });
  }

  // ==================== TRADING ENDPOINTS ====================
  
  // Get token trades
  async getTokenTrades(address, limit = 50, offset = 0) {
    return this.makeRequest('/defi/txs/token', { address, limit, offset });
  }

  // Get pair trades
  async getPairTrades(address, limit = 50, offset = 0) {
    return this.makeRequest('/defi/txs/pair', { address, limit, offset });
  }

  // Get trades by time
  async getTokenTradesByTime(address, beforeTime, afterTime, limit = 50) {
    return this.makeRequest('/defi/txs/token/seek_by_time', { 
      address, before_time: beforeTime, after_time: afterTime, limit 
    });
  }

  // ==================== OHLCV ENDPOINTS ====================
  
  // Get OHLCV candles for token
  async getOHLCV(address, type = '1h', timeFrom, timeTo) {
    return this.makeRequest('/defi/ohlcv', { 
      address, type, time_from: timeFrom, time_to: timeTo 
    });
  }

  // Get OHLCV for pair
  async getOHLCVPair(address, type = '1h', timeFrom, timeTo) {
    return this.makeRequest('/defi/ohlcv/pair', { 
      address, type, time_from: timeFrom, time_to: timeTo 
    });
  }

  // ==================== TOKEN ENDPOINTS ====================
  
  // Get token metadata
  async getTokenMetadata(address) {
    return this.makeRequest('/defi/token_overview', { address });
  }

  // Get token list
  async getTokenList(sortBy = 'v24hUSD', sortType = 'desc', offset = 0, limit = 50) {
    return this.makeRequest('/defi/tokenlist', { sort_by: sortBy, sort_type: sortType, offset, limit });
  }

  // Get trending tokens
  async getTrendingTokens(limit = 50, offset = 0) {
    return this.makeRequest('/defi/token_trending', { limit, offset });
  }

  // Get token security info
  async getTokenSecurity(address) {
    return this.makeRequest('/defi/token_security', { address });
  }

  // Get token creation info
  async getTokenCreationInfo(address) {
    return this.makeRequest('/defi/token_creation_info', { address });
  }

  // ==================== WALLET ENDPOINTS ====================
  
  // Get wallet portfolio
  async getWalletPortfolio(wallet) {
    return this.makeRequest('/v1/wallet/token_list', { wallet });
  }

  // Get wallet balance changes
  async getWalletBalanceChange(wallet, address, beforeTime, afterTime) {
    return this.makeRequest('/defi/v3/wallet/token/balance-change', { 
      wallet, address, before_time: beforeTime, after_time: afterTime 
    });
  }

  // Get top traders for token
  async getTopTraders(address, limit = 50, offset = 0) {
    return this.makeRequest('/defi/v2/tokens/top_traders', { address, limit, offset });
  }

  // ==================== MARKET ENDPOINTS ====================
  
  // Get all markets
  async getAllMarkets() {
    return this.makeRequest('/defi/v2/markets');
  }

  // Get gainers/losers
  async getTraderGainersLosers(type = 'gainers', limit = 50, offset = 0) {
    return this.makeRequest('/defi/v3/traders/gainers-losers', { type, limit, offset });
  }
}

// ====================================================================
// 🪐 JUPITER API CLASS - DEX Aggregation & Swaps
// ====================================================================

class JupiterAPI {
  constructor() {
    this.baseUrl = JUPITER_CONFIG.baseUrl;
    this.ultraUrl = JUPITER_CONFIG.ultraUrl;
    this.swapUrl = JUPITER_CONFIG.swapUrl;
    this.priceUrl = JUPITER_CONFIG.priceUrl;
    this.tokenUrl = JUPITER_CONFIG.tokenUrl;
    this.headers = JUPITER_CONFIG.headers;
    
    // Create clients for different services
    this.quoteClient = axios.create({
      baseURL: this.baseUrl,
      timeout: API_CONFIG.timeout,
      headers: this.headers
    });
    
    this.priceClient = axios.create({
      baseURL: this.priceUrl,
      timeout: API_CONFIG.timeout,
      headers: this.headers
    });
  }

  async makeRequest(client, endpoint, params = {}, method = 'GET', data = null) {
    try {
      const config = {
        method,
        url: endpoint,
        params: method === 'GET' ? params : undefined,
        data: method === 'POST' ? data : undefined
      };
      const response = await client(config);
      return response.data;
    } catch (error) {
      console.error(`Jupiter API Error: ${error.message}`);
      throw error;
    }
  }

  // ==================== QUOTE ENDPOINTS ====================
  
  // Get swap quote
  async getQuote(inputMint, outputMint, amount, slippageBps = 50) {
    return this.makeRequest(this.quoteClient, '/quote', {
      inputMint,
      outputMint,
      amount,
      slippageBps
    });
  }

  // Get swap routes with all options
  async getSwapRoutes(inputMint, outputMint, amount, options = {}) {
    const params = {
      inputMint,
      outputMint,
      amount,
      slippageBps: options.slippageBps || 50,
      onlyDirectRoutes: options.onlyDirectRoutes || false,
      asLegacyTransaction: options.asLegacyTransaction || false,
      platformFeeBps: options.platformFeeBps || 0,
      maxAccounts: options.maxAccounts || 64,
      ...options
    };
    
    return this.makeRequest(this.quoteClient, '/quote', params);
  }

  // ==================== SWAP ENDPOINTS ====================
  
  // Execute swap transaction
  async swap(quoteResponse, userPublicKey, wrapUnwrapSOL = true) {
    return this.makeRequest(this.quoteClient, '/swap', {
      userPublicKey,
      wrapUnwrapSOL,
      quoteResponse
    }, 'POST');
  }

  // Get swap instructions
  async getSwapInstructions(quoteResponse, userPublicKey, options = {}) {
    return this.makeRequest(this.quoteClient, '/swap-instructions', {
      userPublicKey,
      quoteResponse,
      ...options
    }, 'POST');
  }

  // ==================== PRICE ENDPOINTS ====================
  
  // Get token price
  async getPrice(ids) {
    const idsParam = Array.isArray(ids) ? ids.join(',') : ids;
    return this.makeRequest(this.priceClient, '/price', { ids: idsParam });
  }

  // Get historical prices
  async getHistoricalPrice(id, vsToken = 'USDC', time) {
    return this.makeRequest(this.priceClient, '/history', { id, vs_token: vsToken, time });
  }

  // ==================== TOKEN ENDPOINTS ====================
  
  // Get all tokens
  async getAllTokens() {
    return this.makeRequest(this.quoteClient, '/tokens');
  }

  // Get token info
  async getTokenInfo(tokenAddress) {
    return this.makeRequest(this.quoteClient, `/tokens/${tokenAddress}`);
  }

  // ==================== PLATFORM ENDPOINTS ====================
  
  // Get supported platforms
  async getPlatforms() {
    return this.makeRequest(this.quoteClient, '/platforms');
  }

  // Get program ID to label mapping
  async getProgramIdToLabel() {
    return this.makeRequest(this.quoteClient, '/program-id-to-label');
  }

  // ==================== LIMIT ORDER ENDPOINTS ====================
  
  // Create limit order
  async createLimitOrder(orderParams) {
    return this.makeRequest(this.quoteClient, '/limit-order', orderParams, 'POST');
  }

  // Get limit orders
  async getLimitOrders(wallet) {
    return this.makeRequest(this.quoteClient, '/limit-orders', { wallet });
  }

  // Cancel limit order
  async cancelLimitOrder(orderId) {
    return this.makeRequest(this.quoteClient, `/limit-order/${orderId}`, {}, 'DELETE');
  }
}

// ====================================================================
// 🔄 TRADING SERVICES MANAGER - Nozomi, NextBlock, ZeroSlot
// ====================================================================

class TradingServicesManager {
  constructor() {
    this.services = {
      nozomi: new NozomiService(),
      nextblock: new NextBlockService(),
      zeroslot: new ZeroSlotService()
    };
  }

  getService(serviceName) {
    return this.services[serviceName.toLowerCase()];
  }

  async executeTransaction(serviceName, transaction, options = {}) {
    const service = this.getService(serviceName);
    if (!service) {
      throw new Error(`Unknown trading service: ${serviceName}`);
    }
    return await service.executeTransaction(transaction, options);
  }

  async getServiceStatus(serviceName) {
    const service = this.getService(serviceName);
    return await service.getStatus();
  }

  async getAllServicesStatus() {
    const statuses = {};
    for (const [name, service] of Object.entries(this.services)) {
      try {
        statuses[name] = await service.getStatus();
      } catch (error) {
        statuses[name] = { status: 'error', error: error.message };
      }
    }
    return statuses;
  }
}

// Nozomi Service Implementation
class NozomiService {
  constructor() {
    this.config = TRADING_SERVICES.nozomi;
    this.client = axios.create({
      baseURL: this.config.baseUrl,
      timeout: this.config.timeout,
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
  }

  async executeTransaction(transaction, options = {}) {
    return this.client.post('/execute', { transaction, options });
  }

  async getStatus() {
    return this.client.get('/status');
  }

  async getTransactionFee(transaction) {
    return this.client.post('/fee', { transaction });
  }
}

// NextBlock Service Implementation  
class NextBlockService {
  constructor() {
    this.config = TRADING_SERVICES.nextblock;
    this.client = axios.create({
      baseURL: this.config.baseUrl,
      timeout: this.config.timeout,
      headers: {
        'X-API-Key': this.config.apiKey,
        'Content-Type': 'application/json'
      }
    });
  }

  async executeTransaction(transaction, options = {}) {
    return this.client.post('/tx/submit', { transaction, ...options });
  }

  async getStatus() {
    return this.client.get('/health');
  }

  async getPriorityFee() {
    return this.client.get('/fee/priority');
  }
}

// ZeroSlot Service Implementation
class ZeroSlotService {
  constructor() {
    this.config = TRADING_SERVICES.zeroslot;
    this.client = axios.create({
      baseURL: this.config.baseUrl,
      timeout: this.config.timeout,
      headers: {
        'Authorization': `Api-Key ${this.config.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
  }

  async executeTransaction(transaction, options = {}) {
    return this.client.post('/submit', { tx: transaction, options });
  }

  async getStatus() {
    return this.client.get('/ping');
  }

  async getSlots() {
    return this.client.get('/slots');
  }
}

// ====================================================================
// 🌐 RPC MANAGER - Connection Handling & Failover
// ====================================================================

class RPCManager {
  constructor() {
    this.connections = new Map();
    this.currentIndex = 0;
    this.endpoints = [RPC_ENDPOINTS.primary, ...RPC_ENDPOINTS.backup].filter(url => url);
    this.maxRetries = 3;
    this.retryDelay = 1000;
  }

  // Get or create connection
  getConnection(endpoint = null) {
    const url = endpoint || this.endpoints[this.currentIndex];
    
    if (!this.connections.has(url)) {
      this.connections.set(url, new Connection(url, 'confirmed'));
    }
    
    return this.connections.get(url);
  }

  // Get connection with automatic failover
  async getHealthyConnection() {
    for (let i = 0; i < this.endpoints.length; i++) {
      try {
        const connection = this.getConnection(this.endpoints[i]);
        await connection.getVersion(); // Health check
        this.currentIndex = i;
        return connection;
      } catch (error) {
        console.warn(`RPC endpoint ${this.endpoints[i]} failed:`, error.message);
        continue;
      }
    }
    throw new Error('All RPC endpoints failed');
  }

  // Execute with retry and failover
  async executeWithRetry(operation, maxRetries = this.maxRetries) {
    let lastError;
    
    for (let attempt = 0; attempt < maxRetries; attempt++) {
      try {
        const connection = await this.getHealthyConnection();
        return await operation(connection);
      } catch (error) {
        lastError = error;
        console.error(`RPC operation failed (attempt ${attempt + 1}):`, error.message);
        
        if (attempt < maxRetries - 1) {
          await new Promise(resolve => setTimeout(resolve, this.retryDelay * (attempt + 1)));
        }
      }
    }
    
    throw lastError;
  }

  // Get account info with failover
  async getAccountInfo(publicKey) {
    return this.executeWithRetry(async (connection) => {
      return await connection.getAccountInfo(publicKey);
    });
  }

  // Send transaction with failover
  async sendTransaction(transaction, signers = []) {
    return this.executeWithRetry(async (connection) => {
      return await connection.sendTransaction(transaction, signers);
    });
  }

  // Get balance with failover
  async getBalance(publicKey) {
    return this.executeWithRetry(async (connection) => {
      return await connection.getBalance(publicKey);
    });
  }

  // Confirm transaction
  async confirmTransaction(signature) {
    return this.executeWithRetry(async (connection) => {
      return await connection.confirmTransaction(signature);
    });
  }
}

// ====================================================================
// 🎯 UNIFIED API MANAGER - Master Class
// ====================================================================

class UnifiedAPIManager {
  constructor() {
    this.birdeye = new BirdeyeAPI();
    this.jupiter = new JupiterAPI();
    this.trading = new TradingServicesManager();
    this.rpc = new RPCManager();
  }

  // ==================== MARKET DATA ====================
  
  async getTokenPrice(address) {
    try {
      return await this.birdeye.getTokenPrice(address);
    } catch (error) {
      console.warn('Birdeye failed, trying Jupiter...');
      return await this.jupiter.getPrice(address);
    }
  }

  async getTokenAnalysis(address) {
    const [metadata, security, trades] = await Promise.allSettled([
      this.birdeye.getTokenMetadata(address),
      this.birdeye.getTokenSecurity(address),
      this.birdeye.getTokenTrades(address, 10)
    ]);

    return {
      metadata: metadata.status === 'fulfilled' ? metadata.value : null,
      security: security.status === 'fulfilled' ? security.value : null,
      trades: trades.status === 'fulfilled' ? trades.value : null
    };
  }

  // ==================== TRADING ====================
  
  async getSwapQuote(inputMint, outputMint, amount, slippage = 50) {
    return await this.jupiter.getQuote(inputMint, outputMint, amount, slippage);
  }

  async executeSwap(quote, userPublicKey, service = 'jupiter') {
    if (service === 'jupiter') {
      return await this.jupiter.swap(quote, userPublicKey);
    } else {
      const swapTx = await this.jupiter.swap(quote, userPublicKey);
      return await this.trading.executeTransaction(service, swapTx);
    }
  }

  // ==================== PORTFOLIO ====================
  
  async getWalletOverview(walletAddress) {
    const [portfolio, balance] = await Promise.allSettled([
      this.birdeye.getWalletPortfolio(walletAddress),
      this.rpc.getBalance(new PublicKey(walletAddress))
    ]);

    return {
      portfolio: portfolio.status === 'fulfilled' ? portfolio.value : null,
      solBalance: balance.status === 'fulfilled' ? balance.value / 1e9 : 0,
      address: walletAddress
    };
  }

  // ==================== HEALTH CHECKS ====================
  
  async getSystemHealth() {
    const [birdeyeStatus, jupiterTokens, tradingStatus, rpcHealth] = await Promise.allSettled([
      this.birdeye.getTrendingTokens(1),
      this.jupiter.getAllTokens(),
      this.trading.getAllServicesStatus(),
      this.rpc.getHealthyConnection()
    ]);

    return {
      birdeye: birdeyeStatus.status === 'fulfilled',
      jupiter: jupiterTokens.status === 'fulfilled',
      trading: tradingStatus.status === 'fulfilled' ? tradingStatus.value : {},
      rpc: rpcHealth.status === 'fulfilled',
      timestamp: Date.now()
    };
  }
}

// ====================================================================
// 📊 EXPORT ALL CLASSES
// ====================================================================

export {
  BirdeyeAPI,
  JupiterAPI,
  TradingServicesManager,
  NozomiService,
  NextBlockService,
  ZeroSlotService,
  RPCManager,
  UnifiedAPIManager,
  API_CONFIG,
  BIRDEYE_CONFIG,
  JUPITER_CONFIG,
  TRADING_SERVICES,
  RPC_ENDPOINTS
};

// Default export for easy importing
export default UnifiedAPIManager;

// ====================================================================
// 🚀 USAGE EXAMPLES
// ====================================================================

/* 

// Basic Usage:
import UnifiedAPIManager from './complete-api-integration.js';

const api = new UnifiedAPIManager();

// Get token price
const price = await api.getTokenPrice('So11111111111111111111111111111111111111112'); // SOL

// Get token analysis
const analysis = await api.getTokenAnalysis('EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'); // USDC

// Get swap quote
const quote = await api.getSwapQuote(
  'So11111111111111111111111111111111111111112', // SOL
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  1000000000, // 1 SOL
  50 // 0.5% slippage
);

// Execute swap
const swapResult = await api.executeSwap(quote, userPublicKey, 'nozomi');

// Get wallet overview
const wallet = await api.getWalletOverview('YourWalletAddressHere');

// Check system health
const health = await api.getSystemHealth();

*/