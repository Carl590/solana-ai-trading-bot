// Trading Services Manager - Nozomi, NextBlock, ZeroSlot
import axios from 'axios';
import { Connection, PublicKey, SystemProgram, Transaction, VersionedTransaction } from '@solana/web3.js';
import { TRADING_SERVICES, API_CONFIG } from './api-config.js';
import { getConnection } from './rpc-manager.js';

class TradingServicesManager {
  constructor() {
    this.services = {
      nozomi: new NozomiService(),
      nextblock: new NextBlockService(),
      zeroslot: new ZeroSlotService()
    };
  }

  // Get service by name
  getService(serviceName) {
    return this.services[serviceName.toLowerCase()];
  }

  // Execute transaction using specified service
  async executeTransaction(serviceName, transaction, options = {}) {
    const service = this.getService(serviceName);
    if (!service) {
      throw new Error(`Unknown trading service: ${serviceName}`);
    }
    
    return await service.executeTransaction(transaction, options);
  }

  // Get service status
  async getServiceStatus(serviceName) {
    const service = this.getService(serviceName);
    if (!service) {
      throw new Error(`Unknown trading service: ${serviceName}`);
    }
    
    return await service.getStatus();
  }

  // Get all service statuses
  async getAllServiceStatuses() {
    const statuses = {};
    
    for (const [name, service] of Object.entries(this.services)) {
      try {
        statuses[name] = await service.getStatus();
      } catch (error) {
        statuses[name] = { healthy: false, error: error.message };
      }
    }
    
    return statuses;
  }
}

// Nozomi Service Implementation
class NozomiService {
  constructor() {
    this.config = TRADING_SERVICES.nozomi;
    this.connection = null;
    this.backupConnection = null;
    this.initializeConnections();
  }

  initializeConnections() {
    // Primary connection
    if (this.config.url && this.config.uuid) {
      this.connection = new Connection(
        `${this.config.url}?c=${this.config.uuid}`,
        'confirmed'
      );
    }
    
    // Backup connection  
    if (this.config.backupUrl) {
      this.backupConnection = new Connection(
        this.config.backupUrl,
        'confirmed'
      );
    }
  }

  async executeTransaction(transaction, options = {}) {
    let connectionToUse = this.connection;

    try {
      // Try primary connection first
      if (!connectionToUse) {
        throw new Error('Nozomi primary connection not available');
      }

      let txToSend = transaction;

      // If it's a VersionedTransaction, handle accordingly
      if (transaction instanceof VersionedTransaction) {
        // Add tip instruction if specified
        if (options.addTip && options.tipLamports > 0) {
          txToSend = await this.addTipToTransaction(transaction, options.tipLamports, options.wallet);
        }

        // Send the transaction
        const signature = await connectionToUse.sendRawTransaction(
          txToSend.serialize(),
          {
            skipPreflight: options.skipPreflight || false,
            preflightCommitment: 'confirmed',
            maxRetries: options.maxRetries || 3
          }
        );

        return {
          signature,
          service: 'nozomi',
          connection: 'primary',
          success: true
        };
      } else {
        throw new Error('Transaction must be a VersionedTransaction for Nozomi service');
      }
    } catch (error) {
      console.error('Nozomi primary connection failed:', error);
      
      // Try backup connection
      if (this.backupConnection && options.useBackup !== false) {
        try {
          console.log('Trying Nozomi backup connection...');
          
          const signature = await this.backupConnection.sendRawTransaction(
            txToSend.serialize(),
            {
              skipPreflight: options.skipPreflight || false,
              preflightCommitment: 'confirmed',
              maxRetries: options.maxRetries || 3
            }
          );

          return {
            signature,
            service: 'nozomi',
            connection: 'backup',
            success: true
          };
        } catch (backupError) {
          console.error('Nozomi backup connection also failed:', backupError);
          throw backupError;
        }
      }
      
      throw error;
    }
  }

  async addTipToTransaction(transaction, tipLamports, wallet) {
    const tipInstruction = SystemProgram.transfer({
      fromPubkey: wallet.publicKey,
      toPubkey: new PublicKey(this.config.tipAccount),
      lamports: tipLamports
    });

    // For VersionedTransaction, we need to reconstruct with tip
    // This is a simplified approach - in practice you'd need to handle lookup tables
    return transaction; // Return original for now - implement full logic as needed
  }

  async getStatus() {
    const results = {
      primary: null,
      backup: null
    };

    // Check primary connection
    if (this.connection) {
      try {
        const start = Date.now();
        await this.connection.getLatestBlockhash();
        const latency = Date.now() - start;
        
        results.primary = {
          healthy: true,
          latency,
          endpoint: this.config.url
        };
      } catch (error) {
        results.primary = {
          healthy: false,
          error: error.message,
          endpoint: this.config.url
        };
      }
    }

    // Check backup connection
    if (this.backupConnection) {
      try {
        const start = Date.now();
        await this.backupConnection.getLatestBlockhash();
        const latency = Date.now() - start;
        
        results.backup = {
          healthy: true,
          latency,
          endpoint: this.config.backupUrl
        };
      } catch (error) {
        results.backup = {
          healthy: false,
          error: error.message,
          endpoint: this.config.backupUrl
        };
      }
    }

    return {
      healthy: results.primary?.healthy || results.backup?.healthy,
      connections: results,
      tipAccount: this.config.tipAccount,
      tipLamports: this.config.tipLamports
    };
  }
}

// NextBlock Service Implementation
class NextBlockService {
  constructor() {
    this.config = TRADING_SERVICES.nextblock;
    this.client = axios.create({
      baseURL: this.config.url,
      timeout: API_CONFIG.timeout,
      headers: {
        'Authorization': `Bearer ${this.config.apiKey}`,
        'Content-Type': 'application/json'
      }
    });
  }

  async executeTransaction(transaction, options = {}) {
    try {
      let serializedTx;

      if (transaction instanceof VersionedTransaction) {
        serializedTx = Buffer.from(transaction.serialize()).toString('base64');
      } else if (transaction instanceof Transaction) {
        serializedTx = Buffer.from(transaction.serialize()).toString('base64');
      } else if (typeof transaction === 'string') {
        serializedTx = transaction;
      } else {
        throw new Error('Invalid transaction format for NextBlock');
      }

      const requestBody = {
        transaction: serializedTx,
        options: {
          skipPreflight: options.skipPreflight || false,
          maxRetries: options.maxRetries || 3,
          preflightCommitment: 'confirmed'
        }
      };

      const response = await this.client.post('', requestBody);

      return {
        signature: response.data.signature,
        service: 'nextblock',
        success: true,
        response: response.data
      };
    } catch (error) {
      console.error('NextBlock execution error:', error);
      throw error;
    }
  }

  async getStatus() {
    try {
      // NextBlock doesn't have a specific health endpoint, so we'll use a simple request
      const response = await this.client.get('', {
        timeout: 5000
      });

      return {
        healthy: response.status === 200,
        endpoint: this.config.url,
        authenticated: !!this.config.apiKey
      };
    } catch (error) {
      return { 
        healthy: false, 
        error: error.message,
        status: error.response?.status 
      };
    }
  }
}

// ZeroSlot Service Implementation
class ZeroSlotService {
  constructor() {
    this.config = TRADING_SERVICES.zeroslot;
    this.connection = null;
    this.backupConnection = null;
    this.newConnection = null;
    this.initializeConnections();
  }

  initializeConnections() {
    // Original connection
    if (this.config.url) {
      this.connection = new Connection(this.config.url, 'confirmed');
    }
    
    // Backup connection
    if (this.config.backupUrl) {
      this.backupConnection = new Connection(this.config.backupUrl, 'confirmed');
    }
    
    // New endpoint connection
    if (this.config.newUrl) {
      this.newConnection = new Connection(this.config.newUrl, 'confirmed');
    }
  }

  async executeTransaction(transaction, options = {}) {
    // Try connections in order: new -> primary -> backup
    const connections = [
      { conn: this.newConnection, name: 'new', url: this.config.newUrl },
      { conn: this.connection, name: 'primary', url: this.config.url },
      { conn: this.backupConnection, name: 'backup', url: this.config.backupUrl }
    ].filter(c => c.conn); // Only include initialized connections

    let lastError;

    for (const { conn, name, url } of connections) {
      try {
        let txToSend = transaction;

        // Add tip if specified (use dynamic tip value for new endpoint)
        if (options.addTip && options.tipLamports > 0) {
          const tipAmount = name === 'new' && this.config.tipValue 
            ? Math.floor(this.config.tipValue * 1000000000) // Convert SOL to lamports
            : options.tipLamports;
          txToSend = await this.addTipToTransaction(transaction, tipAmount, options.wallet);
        }

        console.log(`Trying ZeroSlot ${name} connection (${url})...`);

        const signature = await conn.sendRawTransaction(
          txToSend instanceof VersionedTransaction ? txToSend.serialize() : txToSend.serialize(),
          {
            skipPreflight: options.skipPreflight || false,
            preflightCommitment: 'confirmed',
            maxRetries: options.maxRetries || 1 // Lower retries for faster failover
          }
        );

        return {
          signature,
          service: 'zeroslot',
          success: true,
          connection: name,
          endpoint: url
        };
      } catch (error) {
        lastError = error;
        console.error(`ZeroSlot ${name} connection failed:`, error.message);
        
        // Don't continue trying if explicitly disabled
        if (options.useBackup === false && name !== 'new') {
          break;
        }
      }
    }
    
    throw lastError || new Error('All ZeroSlot connections failed');
  }

  async addTipToTransaction(transaction, tipLamports, wallet) {
    const tipInstruction = SystemProgram.transfer({
      fromPubkey: wallet.publicKey,
      toPubkey: new PublicKey(this.config.tipAccount),
      lamports: tipLamports
    });

    // For VersionedTransaction, we need to handle this properly
    // This is a simplified implementation
    return transaction;
  }

  async getStatus() {
    const results = {
      new: null,
      primary: null,
      backup: null,
      health: null
    };

    // Check new connection
    if (this.newConnection) {
      try {
        const start = Date.now();
        await this.newConnection.getLatestBlockhash();
        const latency = Date.now() - start;
        
        results.new = {
          healthy: true,
          latency,
          endpoint: this.config.newUrl
        };
      } catch (error) {
        results.new = {
          healthy: false,
          error: error.message,
          endpoint: this.config.newUrl
        };
      }
    }

    // Check primary connection
    if (this.connection) {
      try {
        const start = Date.now();
        await this.connection.getLatestBlockhash();
        const latency = Date.now() - start;
        
        results.primary = {
          healthy: true,
          latency,
          endpoint: this.config.url
        };
      } catch (error) {
        results.primary = {
          healthy: false,
          error: error.message,
          endpoint: this.config.url
        };
      }
    }

    // Check backup connection
    if (this.backupConnection) {
      try {
        const start = Date.now();
        await this.backupConnection.getLatestBlockhash();
        const latency = Date.now() - start;
        
        results.backup = {
          healthy: true,
          latency,
          endpoint: this.config.backupUrl
        };
      } catch (error) {
        results.backup = {
          healthy: false,
          error: error.message,
          endpoint: this.config.backupUrl
        };
      }
    }

    // Check dedicated health endpoint
    if (this.config.healthUrl) {
      try {
        const axios = (await import('axios')).default;
        const start = Date.now();
        const response = await axios.get(this.config.healthUrl, { timeout: 5000 });
        const latency = Date.now() - start;
        
        results.health = {
          healthy: response.status === 200,
          latency,
          endpoint: this.config.healthUrl,
          data: response.data
        };
      } catch (error) {
        results.health = {
          healthy: false,
          error: error.message,
          endpoint: this.config.healthUrl
        };
      }
    }

    const anyHealthy = results.new?.healthy || results.primary?.healthy || results.backup?.healthy;

    return {
      healthy: anyHealthy,
      connections: results,
      tipAccount: this.config.tipAccount,
      tipValue: this.config.tipValue,
      healthEndpoint: this.config.healthUrl
    };
  }
}

// Export singleton instance
const tradingServicesManager = new TradingServicesManager();

export { TradingServicesManager, NozomiService, NextBlockService, ZeroSlotService };
export default tradingServicesManager;