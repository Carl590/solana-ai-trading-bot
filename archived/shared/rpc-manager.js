// RPC Connection Manager with automatic failover
import { Connection, PublicKey } from '@solana/web3.js';
import { RPC_ENDPOINTS, WEBSOCKET_ENDPOINTS, API_CONFIG } from './api-config.js';

class RPCConnectionManager {
  constructor() {
    this.connections = [];
    this.currentIndex = 0;
    this.healthCheckInterval = 30000; // 30 seconds
    this.initializeConnections();
    this.startHealthChecks();
  }

  initializeConnections() {
    // Initialize primary connection
    const primaryConnection = new Connection(
      RPC_ENDPOINTS.primary,
      {
        commitment: 'confirmed',
        wsEndpoint: WEBSOCKET_ENDPOINTS.primary,
        httpHeaders: {
          'Content-Type': 'application/json'
        }
      }
    );

    this.connections.push({
      connection: primaryConnection,
      endpoint: RPC_ENDPOINTS.primary,
      isHealthy: true,
      isPrimary: true,
      lastChecked: Date.now(),
      errors: 0
    });

    // Initialize backup connections
    RPC_ENDPOINTS.backups.forEach((endpoint, index) => {
      const wsEndpoint = WEBSOCKET_ENDPOINTS.backups[index] || null;
      const connection = new Connection(
        endpoint,
        {
          commitment: 'confirmed',
          wsEndpoint: wsEndpoint,
          httpHeaders: {
            'Content-Type': 'application/json'
          }
        }
      );

      this.connections.push({
        connection: connection,
        endpoint: endpoint,
        isHealthy: true,
        isPrimary: false,
        lastChecked: Date.now(),
        errors: 0
      });
    });
  }

  // Get current healthy connection
  getCurrentConnection() {
    // First try primary if healthy
    if (this.connections[0].isHealthy) {
      return this.connections[0].connection;
    }

    // Find first healthy backup
    for (let i = 1; i < this.connections.length; i++) {
      if (this.connections[i].isHealthy) {
        this.currentIndex = i;
        console.log(`Switched to backup RPC: ${this.connections[i].endpoint}`);
        return this.connections[i].connection;
      }
    }

    // If no healthy connections, return primary (will likely fail but allow error handling)
    console.warn('No healthy RPC connections available, using primary');
    return this.connections[0].connection;
  }

  // Health check for all connections
  async performHealthCheck(connectionInfo) {
    try {
      const start = Date.now();
      await connectionInfo.connection.getLatestBlockhash('finalized');
      const latency = Date.now() - start;
      
      connectionInfo.isHealthy = true;
      connectionInfo.errors = 0;
      connectionInfo.lastChecked = Date.now();
      connectionInfo.latency = latency;
      
      return true;
    } catch (error) {
      connectionInfo.errors++;
      connectionInfo.lastChecked = Date.now();
      
      // Mark as unhealthy after 3 consecutive errors
      if (connectionInfo.errors >= 3) {
        connectionInfo.isHealthy = false;
        console.warn(`RPC connection unhealthy: ${connectionInfo.endpoint} - ${error.message}`);
      }
      
      return false;
    }
  }

  // Start periodic health checks
  startHealthChecks() {
    setInterval(async () => {
      const promises = this.connections.map(conn => this.performHealthCheck(conn));
      await Promise.all(promises);
      
      // Log connection status
      const healthyCount = this.connections.filter(c => c.isHealthy).length;
      console.log(`RPC Health Check: ${healthyCount}/${this.connections.length} connections healthy`);
    }, this.healthCheckInterval);
  }

  // Get connection statistics
  getConnectionStats() {
    return this.connections.map(conn => ({
      endpoint: conn.endpoint,
      isHealthy: conn.isHealthy,
      isPrimary: conn.isPrimary,
      errors: conn.errors,
      lastChecked: conn.lastChecked,
      latency: conn.latency || 0
    }));
  }

  // Manual failover
  async failover() {
    const currentConn = this.connections[this.currentIndex];
    currentConn.isHealthy = false;
    
    // Find next healthy connection
    for (let i = 0; i < this.connections.length; i++) {
      if (i !== this.currentIndex && this.connections[i].isHealthy) {
        this.currentIndex = i;
        console.log(`Manual failover to: ${this.connections[i].endpoint}`);
        return this.connections[i].connection;
      }
    }
    
    throw new Error('No healthy RPC connections available for failover');
  }

  // Execute RPC call with automatic retry and failover
  async executeWithRetry(method, ...args) {
    let lastError;
    
    for (let attempt = 0; attempt < API_CONFIG.retryAttempts; attempt++) {
      try {
        const connection = this.getCurrentConnection();
        const result = await connection[method](...args);
        return result;
      } catch (error) {
        lastError = error;
        console.warn(`RPC call failed (attempt ${attempt + 1}): ${error.message}`);
        
        // Try to failover on error
        if (attempt < API_CONFIG.retryAttempts - 1) {
          try {
            await this.failover();
            await new Promise(resolve => setTimeout(resolve, API_CONFIG.retryDelay));
          } catch (failoverError) {
            console.error('Failover failed:', failoverError.message);
          }
        }
      }
    }
    
    throw lastError;
  }
}

// Create singleton instance
const rpcManager = new RPCConnectionManager();

// Export connection methods
export const getConnection = () => rpcManager.getCurrentConnection();
export const getConnectionWithRetry = (method, ...args) => rpcManager.executeWithRetry(method, ...args);
export const getConnectionStats = () => rpcManager.getConnectionStats();
export const forceFailover = () => rpcManager.failover();

// Common RPC methods with retry logic
export const getLatestBlockhash = () => rpcManager.executeWithRetry('getLatestBlockhash', 'confirmed');
export const getBalance = (pubkey) => rpcManager.executeWithRetry('getBalance', new PublicKey(pubkey));
export const getTokenAccountBalance = (pubkey) => rpcManager.executeWithRetry('getTokenAccountBalance', new PublicKey(pubkey));
export const getSignatureStatus = (signature) => rpcManager.executeWithRetry('getSignatureStatus', signature);
export const sendRawTransaction = (transaction, options) => rpcManager.executeWithRetry('sendRawTransaction', transaction, options);
export const simulateTransaction = (transaction, options) => rpcManager.executeWithRetry('simulateTransaction', transaction, options);
export const getSlot = () => rpcManager.executeWithRetry('getSlot');
export const getBlockHeight = () => rpcManager.executeWithRetry('getBlockHeight');

export default rpcManager;