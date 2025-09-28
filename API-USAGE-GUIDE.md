# 🔧 Consolidated API Usage Guide

## Overview

All APIs have been consolidated into `complete-api-integration.js` for easier management and optimal performance. This single file contains all Birdeye, Jupiter, Trading Services, and RPC endpoints.

## 🚀 Quick Start

```javascript
import UnifiedAPIManager from './complete-api-integration.js';

const api = new UnifiedAPIManager();
```

## 🦅 Birdeye API (80+ Endpoints)

### Price Data
```javascript
// Single token price
const price = await api.birdeye.getTokenPrice('So11111111111111111111111111111111111111112');

// Multiple token prices (up to 100)
const prices = await api.birdeye.getMultiplePrices([
  'So11111111111111111111111111111111111111112',
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
]);

// Price & volume data
const priceVolume = await api.birdeye.getPriceVolume(tokenAddress);
```

### Trading Data
```javascript
// Token trades
const trades = await api.birdeye.getTokenTrades(tokenAddress, 50, 0);

// Pair trades
const pairTrades = await api.birdeye.getPairTrades(pairAddress, 50, 0);

// Trades by time range
const timeBasedTrades = await api.birdeye.getTokenTradesByTime(
  tokenAddress, 
  beforeTime, 
  afterTime, 
  50
);
```

### OHLCV Data
```javascript
// Token OHLCV candles
const candles = await api.birdeye.getOHLCV(
  tokenAddress, 
  '1h',    // timeframe: 1m, 5m, 15m, 1h, 4h, 1d
  timeFrom, 
  timeTo
);

// Pair OHLCV candles  
const pairCandles = await api.birdeye.getOHLCVPair(
  pairAddress,
  '1h',
  timeFrom,
  timeTo
);
```

### Token Information
```javascript
// Comprehensive token metadata
const metadata = await api.birdeye.getTokenMetadata(tokenAddress);

// Token security analysis
const security = await api.birdeye.getTokenSecurity(tokenAddress);

// Token creation info
const creation = await api.birdeye.getTokenCreationInfo(tokenAddress);

// Trending tokens
const trending = await api.birdeye.getTrendingTokens(50, 0);

// Token list with sorting
const tokenList = await api.birdeye.getTokenList(
  'v24hUSD',  // sort by: v24hUSD, mc, price, etc.
  'desc',     // sort type: desc, asc
  0,          // offset
  50          // limit
);
```

### Wallet Analytics
```javascript
// Wallet portfolio
const portfolio = await api.birdeye.getWalletPortfolio(walletAddress);

// Balance changes
const balanceChange = await api.birdeye.getWalletBalanceChange(
  walletAddress,
  tokenAddress,
  beforeTime,
  afterTime
);

// Top traders for token
const topTraders = await api.birdeye.getTopTraders(tokenAddress, 50, 0);
```

### Market Data
```javascript
// All markets
const markets = await api.birdeye.getAllMarkets();

// Gainers/losers
const gainers = await api.birdeye.getTraderGainersLosers('gainers', 50, 0);
const losers = await api.birdeye.getTraderGainersLosers('losers', 50, 0);
```

## 🪐 Jupiter API (40+ Endpoints)

### Swap Quotes
```javascript
// Basic quote
const quote = await api.jupiter.getQuote(
  inputMint,
  outputMint,
  amount,
  50  // slippage in bps (0.5%)
);

// Advanced quote with options
const advancedQuote = await api.jupiter.getSwapRoutes(
  inputMint,
  outputMint,
  amount,
  {
    slippageBps: 50,
    onlyDirectRoutes: false,
    asLegacyTransaction: false,
    platformFeeBps: 0,
    maxAccounts: 64
  }
);
```

### Swap Execution
```javascript
// Execute swap
const swapResult = await api.jupiter.swap(
  quoteResponse,
  userPublicKey,
  true  // wrapUnwrapSOL
);

// Get swap instructions only
const instructions = await api.jupiter.getSwapInstructions(
  quoteResponse,
  userPublicKey,
  options
);
```

### Price Data
```javascript
// Token prices
const prices = await api.jupiter.getPrice('So11111111111111111111111111111111111111112');

// Multiple token prices
const multiplePrices = await api.jupiter.getPrice([
  'So11111111111111111111111111111111111111112',
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'
]);

// Historical prices
const historicalPrice = await api.jupiter.getHistoricalPrice(
  tokenId,
  'USDC',  // vs token
  timestamp
);
```

### Token Management
```javascript
// All supported tokens
const allTokens = await api.jupiter.getAllTokens();

// Specific token info
const tokenInfo = await api.jupiter.getTokenInfo(tokenAddress);
```

### Limit Orders
```javascript
// Create limit order
const limitOrder = await api.jupiter.createLimitOrder({
  inputMint: 'So11111111111111111111111111111111111111112',
  outputMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
  inAmount: '1000000000',  // 1 SOL
  outAmount: '100000000',  // 100 USDC
  expiredAt: Date.now() + 86400000  // 24 hours
});

// Get limit orders
const orders = await api.jupiter.getLimitOrders(walletAddress);

// Cancel limit order
await api.jupiter.cancelLimitOrder(orderId);
```

### Platform Information
```javascript
// Supported platforms/DEXes
const platforms = await api.jupiter.getPlatforms();

// Program ID mappings
const programMappings = await api.jupiter.getProgramIdToLabel();
```

## 🔄 Trading Services (Nozomi, NextBlock, ZeroSlot)

### Service Management
```javascript
// Execute transaction with specific service
const result = await api.trading.executeTransaction('nozomi', transaction, options);

// Get service status
const status = await api.trading.getServiceStatus('nextblock');

// Get all services status
const allStatus = await api.trading.getAllServicesStatus();
```

### Individual Service Access
```javascript
// Nozomi service
const nozomi = api.trading.getService('nozomi');
const fee = await nozomi.getTransactionFee(transaction);

// NextBlock service
const nextblock = api.trading.getService('nextblock');
const priorityFee = await nextblock.getPriorityFee();

// ZeroSlot service
const zeroslot = api.trading.getService('zeroslot');
const slots = await zeroslot.getSlots();
```

## 🌐 RPC Management with Failover

### Connection Management
```javascript
// Get healthy connection (auto-failover)
const connection = await api.rpc.getHealthyConnection();

// Execute with retry logic
const result = await api.rpc.executeWithRetry(async (connection) => {
  return await connection.getAccountInfo(publicKey);
});
```

### Common Operations
```javascript
// Get account info with failover
const accountInfo = await api.rpc.getAccountInfo(publicKey);

// Send transaction with failover
const signature = await api.rpc.sendTransaction(transaction, signers);

// Get balance with failover
const balance = await api.rpc.getBalance(publicKey);

// Confirm transaction
const confirmation = await api.rpc.confirmTransaction(signature);
```

## 🎯 Unified API Manager (Recommended)

### Smart Market Data
```javascript
// Automatic failover: Birdeye → Jupiter
const price = await api.getTokenPrice(tokenAddress);

// Comprehensive token analysis
const analysis = await api.getTokenAnalysis(tokenAddress);
// Returns: { metadata, security, trades }
```

### Trading Operations
```javascript
// Get swap quote
const quote = await api.getSwapQuote(inputMint, outputMint, amount, slippage);

// Execute swap with service selection
const result = await api.executeSwap(quote, userPublicKey, 'nozomi');
```

### Portfolio Management
```javascript
// Complete wallet overview
const wallet = await api.getWalletOverview(walletAddress);
// Returns: { portfolio, solBalance, address }
```

### Health Monitoring
```javascript
// System-wide health check
const health = await api.getSystemHealth();
// Returns: { birdeye, jupiter, trading, rpc, timestamp }
```

## 🔧 Configuration

All API configurations are centralized in the file:

```javascript
// Modify these in complete-api-integration.js
const BIRDEYE_CONFIG = {
  baseUrl: 'https://public-api.birdeye.so',
  apiKey: process.env.BIRDEYE_API_KEY || 'demo-key'
};

const JUPITER_CONFIG = {
  baseUrl: 'https://quote-api.jup.ag/v6',
  ultraUrl: 'https://jupiter-swap-api.quiknode.pro'
};

const TRADING_SERVICES = {
  nozomi: { baseUrl: 'https://api.nozomi.ai' },
  nextblock: { baseUrl: 'https://api.nextblock.dev' },
  zeroslot: { baseUrl: 'https://api.0slot.com' }
};

const RPC_ENDPOINTS = {
  primary: process.env.RPC_ENDPOINT,
  backup: [
    'https://solana-mainnet.g.alchemy.com/v2/' + process.env.ALCHEMY_API_KEY,
    'https://rpc.ankr.com/solana',
    'https://api.mainnet-beta.solana.com'
  ]
};
```

## 🚀 Environment Variables

Set these in your `.env` file:

```bash
# Required
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
BIRDEYE_API_KEY=your_birdeye_api_key

# Optional (with defaults)
RPC_ENDPOINT=https://api.mainnet-beta.solana.com
ALCHEMY_API_KEY=your_alchemy_api_key
NOZOMI_API_KEY=your_nozomi_api_key
NEXTBLOCK_API_KEY=your_nextblock_api_key
ZEROSLOT_API_KEY=your_zeroslot_api_key
```

## 📊 Usage Examples

### Complete Token Analysis Pipeline
```javascript
import UnifiedAPIManager from './complete-api-integration.js';

const api = new UnifiedAPIManager();

async function analyzeToken(address) {
  // 1. Get basic price data
  const price = await api.getTokenPrice(address);
  
  // 2. Get comprehensive analysis
  const analysis = await api.getTokenAnalysis(address);
  
  // 3. Get trading data
  const trades = await api.birdeye.getTokenTrades(address, 100);
  
  // 4. Get security information
  const security = await api.birdeye.getTokenSecurity(address);
  
  // 5. Calculate risk score
  const riskScore = calculateRiskScore(analysis, trades, security);
  
  return {
    price,
    analysis,
    trades: trades.data,
    security: security.data,
    riskScore,
    timestamp: Date.now()
  };
}
```

### Automated Trading Bot
```javascript
async function executeTrade(inputMint, outputMint, amount, userKey) {
  try {
    // 1. Get best quote
    const quote = await api.getSwapQuote(inputMint, outputMint, amount, 50);
    
    // 2. Validate quote
    if (quote.outAmount < expectedMinimum) {
      throw new Error('Slippage too high');
    }
    
    // 3. Execute with preferred service (try Nozomi first, fallback to Jupiter)
    let result;
    try {
      result = await api.executeSwap(quote, userKey, 'nozomi');
    } catch (error) {
      console.warn('Nozomi failed, using Jupiter:', error.message);
      result = await api.executeSwap(quote, userKey, 'jupiter');
    }
    
    return result;
  } catch (error) {
    console.error('Trade execution failed:', error);
    throw error;
  }
}
```

This consolidated API provides a powerful, unified interface for all your Solana trading needs with built-in failover, retry logic, and comprehensive market data access.