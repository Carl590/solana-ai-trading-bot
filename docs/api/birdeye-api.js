// Birdeye API Service - Comprehensive implementation
import axios from 'axios';
import { BIRDEYE_CONFIG, API_CONFIG } from './api-config.js';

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

  // Rate limiting helper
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

  // DEFI ENDPOINTS

  // Price - latest price for a token
  async getTokenPrice(address) {
    return this.makeRequest('/defi/price', { address });
  }

  // Price Multiple (GET) - latest prices for up to 100 tokens
  async getMultiplePrices(addresses) {
    const addressList = Array.isArray(addresses) ? addresses.join(',') : addresses;
    return this.makeRequest('/defi/multi_price', { list_address: addressList });
  }

  // Price Multiple (POST) - latest prices for up to 100 tokens
  async getMultiplePricesPost(addresses) {
    return this.makeRequest('/defi/multi_price', {}, 'POST', { list_address: addresses });
  }

  // Trades Token - trades of a token
  async getTokenTrades(address, limit = 50, offset = 0) {
    return this.makeRequest('/defi/txs/token', { address, limit, offset });
  }

  // Trades Pair - trades of a pair
  async getPairTrades(address, limit = 50, offset = 0) {
    return this.makeRequest('/defi/txs/pair', { address, limit, offset });
  }

  // Trades Token Seek By Time - token trades with time cursor
  async getTokenTradesByTime(address, beforeTime, afterTime, limit = 50) {
    return this.makeRequest('/defi/txs/token/seek_by_time', { 
      address, before_time: beforeTime, after_time: afterTime, limit 
    });
  }

  // Trades Pair Seek By Time - pair trades with time cursor
  async getPairTradesByTime(address, beforeTime, afterTime, limit = 50) {
    return this.makeRequest('/defi/txs/pair/seek_by_time', { 
      address, before_time: beforeTime, after_time: afterTime, limit 
    });
  }

  // Trades All (V3) - trades across markets
  async getAllTradesV3(filters = {}) {
    return this.makeRequest('/defi/v3/txs', filters);
  }

  // Trades Token (V3) - V3 trades for a token
  async getTokenTradesV3(address, limit = 50, offset = 0) {
    return this.makeRequest('/defi/v3/token/txs', { address, limit, offset });
  }

  // Trades Recent (V3) - recent V3 trades
  async getRecentTradesV3(limit = 50) {
    return this.makeRequest('/defi/v3/txs/recent', { limit });
  }

  // OHLCV - candles for a token
  async getOHLCV(address, type = '1h', timeFrom, timeTo) {
    return this.makeRequest('/defi/ohlcv', { 
      address, type, time_from: timeFrom, time_to: timeTo 
    });
  }

  // OHLCV Pair - candles for a pair
  async getOHLCVPair(address, type = '1h', timeFrom, timeTo) {
    return this.makeRequest('/defi/ohlcv/pair', { 
      address, type, time_from: timeFrom, time_to: timeTo 
    });
  }

  // OHLCV Base/Quote - candles for base/quote pair
  async getOHLCVBaseQuote(baseAddress, quoteAddress, type = '1h', timeFrom, timeTo) {
    return this.makeRequest('/defi/ohlcv/base_quote', { 
      base_address: baseAddress, quote_address: quoteAddress, 
      type, time_from: timeFrom, time_to: timeTo 
    });
  }

  // OHLCV V3 - high-granularity candles
  async getOHLCVV3(address, type = '1m', timeFrom, timeTo) {
    return this.makeRequest('/defi/v3/ohlcv', { 
      address, type, time_from: timeFrom, time_to: timeTo 
    });
  }

  // OHLCV V3 Pair - high-granularity candles for a pair
  async getOHLCVV3Pair(address, type = '1m', timeFrom, timeTo) {
    return this.makeRequest('/defi/v3/ohlcv/pair', { 
      address, type, time_from: timeFrom, time_to: timeTo 
    });
  }

  // Price Historical - line price history
  async getHistoricalPrice(address, addressTo, type = '1h', timeFrom, timeTo) {
    return this.makeRequest('/defi/history_price', { 
      address, address_to: addressTo, type, time_from: timeFrom, time_to: timeTo 
    });
  }

  // Price Historical by unix time
  async getHistoricalPriceUnix(address, unixTimes) {
    return this.makeRequest('/defi/historical_price_unix', { 
      address, unix_times: unixTimes 
    });
  }

  // Price Volume Single - price & 24h volume for a token
  async getPriceVolumeSingle(address) {
    return this.makeRequest('/defi/price_volume/single', { address });
  }

  // Price Volume Multi (POST) - price & 24h volume for many tokens
  async getPriceVolumeMulti(addresses) {
    return this.makeRequest('/defi/price_volume/multi', {}, 'POST', { list_address: addresses });
  }

  // Pair Overview Single (V3) - stats for one V3 pool
  async getPairOverviewSingle(address) {
    return this.makeRequest('/defi/v3/pair/overview/single', { address });
  }

  // Pair Overview Multiple (V3) - stats for multiple V3 pools
  async getPairOverviewMultiple(addresses) {
    const addressList = Array.isArray(addresses) ? addresses.join(',') : addresses;
    return this.makeRequest('/defi/v3/pair/overview/multiple', { list_address: addressList });
  }

  // Price stats Single - price/HL/percent change by timeframe
  async getPriceStatsSingle(address) {
    return this.makeRequest('/defi/v3/price/stats/single', { address });
  }

  // Price stats Multiple - same for multiple tokens
  async getPriceStatsMultiple(addresses) {
    return this.makeRequest('/defi/v3/price/stats/multiple', {}, 'POST', { list_address: addresses });
  }

  // TOKEN ENDPOINTS

  // Token List (V1) - list tokens on a chain
  async getTokenList(sortBy = 'v24hUSD', sortType = 'desc', offset = 0, limit = 50) {
    return this.makeRequest('/defi/tokenlist', { sort_by: sortBy, sort_type: sortType, offset, limit });
  }

  // Token List (V3) - list tokens (V3)
  async getTokenListV3(sortBy = 'v24hUSD', sortType = 'desc', offset = 0, limit = 50) {
    return this.makeRequest('/defi/v3/token/list', { sort_by: sortBy, sort_type: sortType, offset, limit });
  }

  // Token List (V3) Scroll - paginated scroll up to 5,000
  async getTokenListV3Scroll(cursor = null, limit = 50) {
    const params = { limit };
    if (cursor) params.cursor = cursor;
    return this.makeRequest('/defi/v3/token/list/scroll', params);
  }

  // Token Overview - token stats snapshot
  async getTokenOverview(address) {
    return this.makeRequest('/defi/token_overview', { address });
  }

  // Token Metadata Single (V3)
  async getTokenMetadataSingle(address) {
    return this.makeRequest('/defi/v3/token/meta-data/single', { address });
  }

  // Token Metadata Multiple (V3)
  async getTokenMetadataMultiple(addresses) {
    const addressList = Array.isArray(addresses) ? addresses.join(',') : addresses;
    return this.makeRequest('/defi/v3/token/meta-data/multiple', { list_address: addressList });
  }

  // Token Market Data Single (V3)
  async getTokenMarketDataSingle(address) {
    return this.makeRequest('/defi/v3/token/market-data', { address });
  }

  // Token Market Data Multiple (V3)
  async getTokenMarketDataMultiple(addresses) {
    const addressList = Array.isArray(addresses) ? addresses.join(',') : addresses;
    return this.makeRequest('/defi/v3/token/market-data/multiple', { list_address: addressList });
  }

  // Token Trade Data Single (V3)
  async getTokenTradeDataSingle(address) {
    return this.makeRequest('/defi/v3/token/trade-data/single', { address });
  }

  // Token Trade Data Multiple (V3)
  async getTokenTradeDataMultiple(addresses) {
    const addressList = Array.isArray(addresses) ? addresses.join(',') : addresses;
    return this.makeRequest('/defi/v3/token/trade-data/multiple', { list_address: addressList });
  }

  // Token New listing
  async getNewListings(limit = 50, offset = 0) {
    return this.makeRequest('/defi/v2/tokens/new_listing', { limit, offset });
  }

  // Token Top traders
  async getTopTraders(address, limit = 50, offset = 0) {
    return this.makeRequest('/defi/v2/tokens/top_traders', { address, limit, offset });
  }

  // Token All Market List
  async getAllMarkets() {
    return this.makeRequest('/defi/v2/markets');
  }

  // Token Trending List
  async getTrendingTokens(limit = 50, offset = 0) {
    return this.makeRequest('/defi/token_trending', { limit, offset });
  }

  // Token Security
  async getTokenSecurity(address) {
    return this.makeRequest('/defi/token_security', { address });
  }

  // Token Creation Info
  async getTokenCreationInfo(address) {
    return this.makeRequest('/defi/token_creation_info', { address });
  }

  // Token Mint/Burn (V3)
  async getTokenMintBurn(address, limit = 50, offset = 0) {
    return this.makeRequest('/defi/v3/token/mint-burn/txs', { address, limit, offset });
  }

  // All Time Trades Single
  async getAllTimeTradesSingle(address) {
    return this.makeRequest('/defi/v3/all-time-trades/single', { address });
  }

  // All Time Trades Multiple
  async getAllTimeTradesMultiple(addresses) {
    return this.makeRequest('/defi/v3/all-time-trades/multiple', {}, 'POST', { list_address: addresses });
  }

  // Token Exit Liquidity Single
  async getTokenExitLiquiditySingle(address) {
    return this.makeRequest('/defi/v3/token/exit-liquidity', { address });
  }

  // Token Exit Liquidity Multiple
  async getTokenExitLiquidityMultiple(addresses) {
    const addressList = Array.isArray(addresses) ? addresses.join(',') : addresses;
    return this.makeRequest('/defi/v3/token/exit-liquidity/multiple', { list_address: addressList });
  }

  // Token Holder
  async getTokenHolder(address, limit = 50, offset = 0) {
    return this.makeRequest('/defi/v3/token/holder', { address, limit, offset });
  }

  // Token Holder Batch
  async getTokenHolderBatch(addresses) {
    return this.makeRequest('/token/v1/holder/batch', {}, 'POST', { list_address: addresses });
  }

  // Meme Token List
  async getMemeTokenList(sortBy = 'v24hUSD', sortType = 'desc', offset = 0, limit = 50) {
    return this.makeRequest('/defi/meme-token-list', { sort_by: sortBy, sort_type: sortType, offset, limit });
  }

  // Meme Token Detail Single
  async getMemeTokenDetail(address) {
    return this.makeRequest('/defi/meme-token-detail/single', { address });
  }

  // WALLET ENDPOINTS

  // Trader Gainers/Losers
  async getTraderGainersLosers(type = 'gainers', limit = 50, offset = 0) {
    return this.makeRequest('/defi/v3/traders/gainers-losers', { type, limit, offset });
  }

  // Trader Trades Seek By Time (wallet tokens)
  async getWalletTokenTrades(wallet, beforeTime, afterTime, limit = 50) {
    return this.makeRequest('/defi/v3/wallet/tokens/trades/seek-by-time', { 
      wallet, before_time: beforeTime, after_time: afterTime, limit 
    });
  }

  // Wallet Balance Change (per token)
  async getWalletBalanceChange(wallet, address, beforeTime, afterTime) {
    return this.makeRequest('/defi/v3/wallet/token/balance-change', { 
      wallet, address, before_time: beforeTime, after_time: afterTime 
    });
  }

  // Wallet Portfolio (Beta)
  async getWalletPortfolio(wallet) {
    return this.makeRequest('/v1/wallet/token_list', { wallet });
  }

  // Wallet Token Balance (Beta)
  async getWalletTokenBalance(wallet, address) {
    return this.makeRequest('/v1/wallet/token_balance', { wallet, address });
  }

  // Wallet Transaction History (Beta)
  async getWalletTransactionHistory(wallet, limit = 50, offset = 0) {
    return this.makeRequest('/v1/wallet/tx_list', { wallet, limit, offset });
  }

  // Wallet Current Net Worth
  async getWalletCurrentNetWorth(wallet) {
    return this.makeRequest('/wallet/v2/current-net-worth', { wallet });
  }

  // Wallet Net Worth Chart
  async getWalletNetWorthChart(wallet, timeframe = '1D') {
    return this.makeRequest('/wallet/v2/net-worth', { wallet, timeframe });
  }

  // Wallet Net Worth Details
  async getWalletNetWorthDetails(wallet) {
    return this.makeRequest('/wallet/v2/net-worth-details', { wallet });
  }

  // Wallet PnL (Per Token)
  async getWalletPnL(wallet, address) {
    return this.makeRequest('/wallet/v2/pnl', { wallet, address });
  }

  // Wallet PnL (Per Wallet)
  async getWalletPnLMultiple(wallets) {
    return this.makeRequest('/wallet/v2/pnl/multiple', { wallets });
  }

  // Wallet Tokens Balance (batch, POST)
  async getWalletTokensBalance(wallet, addresses) {
    return this.makeRequest('/wallet/v2/token-balance', {}, 'POST', { wallet, list_address: addresses });
  }

  // Wallet First Tx Funded (POST)
  async getWalletFirstTxFunded(wallets) {
    return this.makeRequest('/wallet/v2/tx/first-funded', {}, 'POST', { wallets });
  }

  // SEARCH & UTILS ENDPOINTS

  // Search Token & Market Data
  async search(keyword, limit = 50, offset = 0) {
    return this.makeRequest('/defi/v3/search', { keyword, limit, offset });
  }

  // Trades Latest Block Number
  async getLatestBlockNumber() {
    return this.makeRequest('/defi/v3/txs/latest-block');
  }

  // Supported Networks
  async getSupportedNetworks() {
    return this.makeRequest('/defi/networks');
  }

  // Wallet Supported Networks
  async getWalletSupportedNetworks() {
    return this.makeRequest('/v1/wallet/list_supported_chain');
  }
}

export { BirdeyeAPI };
export default new BirdeyeAPI();