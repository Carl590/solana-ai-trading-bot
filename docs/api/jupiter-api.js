// Jupiter API Service - Comprehensive implementation
import axios from 'axios';
import { JUPITER_CONFIG, API_CONFIG } from './api-config.js';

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
    
    this.ultraClient = axios.create({
      baseURL: this.ultraUrl,
      timeout: API_CONFIG.timeout,
      headers: this.headers
    });
    
    this.swapClient = axios.create({
      baseURL: this.swapUrl,
      timeout: API_CONFIG.timeout,
      headers: this.headers
    });
    
    this.priceClient = axios.create({
      baseURL: this.priceUrl,
      timeout: API_CONFIG.timeout,
      headers: this.headers
    });
    
    this.tokenClient = axios.create({
      baseURL: this.tokenUrl,
      timeout: API_CONFIG.timeout,
      headers: this.headers
    });
  }

  // Helper method for making requests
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

  // ULTRA API ENDPOINTS

  // Get a base64-encoded unsigned swap transaction for later execution
  async getOrder(params = {}) {
    return this.makeRequest(this.ultraClient, '/order', params);
  }

  // Execute a signed transaction; returns execution status
  async executeOrder(signedTransaction) {
    return this.makeRequest(this.ultraClient, '/execute', {}, 'POST', { 
      signedTransaction 
    });
  }

  // Detailed token holdings for an account (incl. token account info)
  async getHoldings(address) {
    return this.makeRequest(this.ultraClient, `/holdings/${address}`);
  }

  // Efficient native SOL-only balance
  async getHoldingsNative(address) {
    return this.makeRequest(this.ultraClient, `/holdings/${address}/native`);
  }

  // Token info + warnings for mints
  async getShield(mint) {
    return this.makeRequest(this.ultraClient, '/shield', { mint });
  }

  // Search by token symbol/name/mint
  async searchUltra(query) {
    return this.makeRequest(this.ultraClient, '/search', { query });
  }

  // List routers available in Ultra's routing engine (Juno)
  async getOrderRouters() {
    return this.makeRequest(this.ultraClient, '/order/routers');
  }

  // Deprecated (use /holdings/{address} instead)
  async getBalances(address) {
    return this.makeRequest(this.ultraClient, `/balances/${address}`);
  }

  // SWAP API ENDPOINTS

  // Get a quote to be used with /swap
  async getQuote(params = {}) {
    return this.makeRequest(this.quoteClient, '/v6/quote', params);
  }

  // Get base64-encoded unsigned swap transaction from a quote
  async getSwap(quoteResponse, userPublicKey, options = {}) {
    const swapData = {
      quoteResponse,
      userPublicKey,
      wrapAndUnwrapSol: true,
      dynamicComputeUnitLimit: true,
      ...options
    };
    return this.makeRequest(this.swapClient, '/v1/swap', {}, 'POST', swapData);
  }

  // Get swap instructions from a quote (alternative to tx)
  async getSwapInstructions(quoteResponse, userPublicKey, options = {}) {
    const swapData = {
      quoteResponse,
      userPublicKey,
      wrapAndUnwrapSol: true,
      ...options
    };
    return this.makeRequest(this.swapClient, '/v1/swap-instructions', {}, 'POST', swapData);
  }

  // Map program IDs → human labels (useful for errors/filters)
  async getProgramIdToLabel() {
    return this.makeRequest(this.quoteClient, '/v6/program-id-to-label');
  }

  // LEND API (EARN, BETA) ENDPOINTS

  // Base64 unsigned earn deposit transaction
  async earnDeposit(mint, amount, userPublicKey) {
    return this.makeRequest(this.ultraClient, '/earn/deposit', {}, 'POST', {
      mint,
      amount,
      userPublicKey
    });
  }

  // Base64 unsigned earn withdraw transaction
  async earnWithdraw(mint, amount, userPublicKey) {
    return this.makeRequest(this.ultraClient, '/earn/withdraw', {}, 'POST', {
      mint,
      amount,
      userPublicKey
    });
  }

  // Base64 unsigned mint shares transaction
  async earnMint(mint, amount, userPublicKey) {
    return this.makeRequest(this.ultraClient, '/earn/mint', {}, 'POST', {
      mint,
      amount,
      userPublicKey
    });
  }

  // Base64 unsigned redeem shares transaction
  async earnRedeem(mint, amount, userPublicKey) {
    return this.makeRequest(this.ultraClient, '/earn/redeem', {}, 'POST', {
      mint,
      amount,
      userPublicKey
    });
  }

  // Deposit instructions
  async earnDepositInstructions(mint, amount, userPublicKey) {
    return this.makeRequest(this.ultraClient, '/earn/deposit-instructions', {}, 'POST', {
      mint,
      amount,
      userPublicKey
    });
  }

  // Withdraw instructions
  async earnWithdrawInstructions(mint, amount, userPublicKey) {
    return this.makeRequest(this.ultraClient, '/earn/withdraw-instructions', {}, 'POST', {
      mint,
      amount,
      userPublicKey
    });
  }

  // Mint instructions
  async earnMintInstructions(mint, amount, userPublicKey) {
    return this.makeRequest(this.ultraClient, '/earn/mint-instructions', {}, 'POST', {
      mint,
      amount,
      userPublicKey
    });
  }

  // Redeem instructions
  async earnRedeemInstructions(mint, amount, userPublicKey) {
    return this.makeRequest(this.ultraClient, '/earn/redeem-instructions', {}, 'POST', {
      mint,
      amount,
      userPublicKey
    });
  }

  // Tokens available to deposit + info
  async earnTokens() {
    return this.makeRequest(this.ultraClient, '/earn/tokens');
  }

  // Position data for one/many users
  async earnPositions(users) {
    const usersList = Array.isArray(users) ? users.join(',') : users;
    return this.makeRequest(this.ultraClient, '/earn/positions', { users: usersList });
  }

  // Earnings for one/many positions
  async earnEarnings(users) {
    const usersList = Array.isArray(users) ? users.join(',') : users;
    return this.makeRequest(this.ultraClient, '/earn/earnings', { users: usersList });
  }

  // TRIGGER API ENDPOINTS

  // Base64 unsigned trigger order creation tx
  async createTriggerOrder(params) {
    return this.makeRequest(this.ultraClient, '/trigger/v1/createOrder', {}, 'POST', params);
  }

  // Execute signed trigger tx; returns status/signature
  async executeTriggerOrder(signedTransaction) {
    return this.makeRequest(this.ultraClient, '/trigger/v1/execute', {}, 'POST', {
      signedTransaction
    });
  }

  // Base64 unsigned cancel a trigger order tx
  async cancelTriggerOrder(orderId, userPublicKey) {
    return this.makeRequest(this.ultraClient, '/trigger/v1/cancelOrder', {}, 'POST', {
      orderId,
      userPublicKey
    });
  }

  // Base64 unsigned batch cancel tx (up to 5 per tx if unspecified)
  async cancelTriggerOrders(orderIds, userPublicKey) {
    return this.makeRequest(this.ultraClient, '/trigger/v1/cancelOrders', {}, 'POST', {
      orderIds,
      userPublicKey
    });
  }

  // Fetch active/historical trigger orders for an account
  async getTriggerOrders(wallet, take = 20, lastCursor = null) {
    const params = { wallet, take };
    if (lastCursor) params.lastCursor = lastCursor;
    return this.makeRequest(this.ultraClient, '/trigger/v1/getTriggerOrders', params);
  }

  // RECURRING API ENDPOINTS

  // Base64 unsigned recurring order creation tx (time-based)
  async createRecurringOrder(params) {
    return this.makeRequest(this.ultraClient, '/recurring/v1/createOrder', {}, 'POST', params);
  }

  // Execute signed recurring tx; returns status
  async executeRecurringOrder(signedTransaction) {
    return this.makeRequest(this.ultraClient, '/recurring/v1/execute', {}, 'POST', {
      signedTransaction
    });
  }

  // Base64 unsigned cancel recurring order tx
  async cancelRecurringOrder(orderId, userPublicKey) {
    return this.makeRequest(this.ultraClient, '/recurring/v1/cancelOrder', {}, 'POST', {
      orderId,
      userPublicKey
    });
  }

  // Active/historical recurring orders for an account
  async getRecurringOrders(wallet, take = 20, lastCursor = null) {
    const params = { wallet, take };
    if (lastCursor) params.lastCursor = lastCursor;
    return this.makeRequest(this.ultraClient, '/recurring/v1/getRecurringOrders', params);
  }

  // TOKEN API V2 (BETA) ENDPOINTS

  // Search tokens by symbol/name/mint
  async searchTokens(query, limit = 50) {
    return this.makeRequest(this.tokenClient, '/v2/search', { query, limit });
  }

  // All mints under a tag + info
  async getTokensByTag(tag) {
    return this.makeRequest(this.tokenClient, `/v2/tag/${tag}`);
  }

  // Mints + info for a category over an interval
  async getTokensByCategory(category, interval = '1d') {
    return this.makeRequest(this.tokenClient, `/v2/${category}/${interval}`);
  }

  // Mints with first newly-created pools (defaults to 30)
  async getRecentTokens(limit = 30) {
    return this.makeRequest(this.tokenClient, '/v2/recent', { limit });
  }

  // PRICE API V3 (BETA) ENDPOINTS

  // Return prices for specified tokens
  async getPricesV3(ids, vsToken = 'SOL') {
    const idList = Array.isArray(ids) ? ids.join(',') : ids;
    return this.makeRequest(this.priceClient, '/v3/price', { 
      ids: idList, 
      vsToken 
    });
  }

  // CONVENIENCE METHODS FOR COMMON OPERATIONS

  // Get quote and swap in one call
  async getQuoteAndSwap(inputMint, outputMint, amount, userPublicKey, slippageBps = 50) {
    try {
      // Get quote first
      const quote = await this.getQuote({
        inputMint,
        outputMint,
        amount,
        slippageBps
      });
      
      // Get swap transaction
      const swap = await this.getSwap(quote, userPublicKey);
      
      return {
        quote,
        swap
      };
    } catch (error) {
      console.error('Error in getQuoteAndSwap:', error);
      throw error;
    }
  }

  // Get token price using multiple methods (fallback)
  async getTokenPrice(mint, vsToken = 'SOL') {
    try {
      // Try V3 price API first
      return await this.getPricesV3(mint, vsToken);
    } catch (error) {
      console.error('V3 price API failed, trying quote method:', error);
      // Fallback to quote method
      try {
        const quote = await this.getQuote({
          inputMint: mint,
          outputMint: vsToken === 'SOL' ? 'So11111111111111111111111111111111111111112' : vsToken,
          amount: 1000000, // 1 token with 6 decimals
          slippageBps: 50
        });
        return {
          price: quote.outAmount / quote.inAmount,
          source: 'quote'
        };
      } catch (quoteError) {
        console.error('Quote fallback failed:', quoteError);
        throw quoteError;
      }
    }
  }

  // Check if token is supported
  async isTokenSupported(mint) {
    try {
      await this.getQuote({
        inputMint: mint,
        outputMint: 'So11111111111111111111111111111111111111112', // SOL
        amount: 1000000,
        slippageBps: 50
      });
      return true;
    } catch (error) {
      return false;
    }
  }
}

export { JupiterAPI };
export default new JupiterAPI();