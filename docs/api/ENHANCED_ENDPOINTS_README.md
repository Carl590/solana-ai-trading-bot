# Enhanced API Integration Documentation

## 🚀 Overview

This document provides comprehensive information about the enhanced API integration for the Solana trading bot ecosystem, including all newly implemented endpoints for ZeroSlot, Nozomi, and additional trading services.

## 📋 Table of Contents

- [New Endpoints Summary](#new-endpoints-summary)
- [Environment Configuration](#environment-configuration)
- [Trading Services](#trading-services)
- [Endpoint Monitoring](#endpoint-monitoring)
- [Integration Testing](#integration-testing)
- [Usage Examples](#usage-examples)
- [Troubleshooting](#troubleshooting)

## 🆕 New Endpoints Summary

### ZeroSlot Endpoints
| Endpoint | Purpose | Status |
|----------|---------|--------|
| `ZERO_SLOT_URL` | Primary ZeroSlot trading endpoint | ✅ Implemented |
| `ZERO_SLOT_HEALTH` | Health monitoring endpoint | ✅ Implemented |
| `ZERO_SLOT_TIP_VALUE` | Tip value configuration | ✅ Implemented |

### Nozomi Endpoints  
| Endpoint | Purpose | Status |
|----------|---------|--------|
| `NOZOMI_URL` | Primary Nozomi backup endpoint | ✅ Implemented |

### Additional Services
| Service | Endpoints | Failover Support |
|---------|-----------|------------------|
| NextBlock | Primary + backup | ✅ Yes |
| ZeroSlot | New + primary + backup + health | ✅ Yes |
| Nozomi | Primary + backup | ✅ Yes |

## ⚙️ Environment Configuration

### Required Environment Variables

Add these to your `.env` file in each bot directory:

```bash
# ZeroSlot Configuration
ZERO_SLOT_URL=http://ny1.0slot.trade/?api-key=f5815cad762f468882f1b66cf0d905ff
ZERO_SLOT_HEALTH=https://ny1.0slot.trade/health
ZERO_SLOT_TIP_VALUE=10000
ZERO_SLOT_PRIMARY_URL=https://api.zeroslot.trade/v1
ZERO_SLOT_BACKUP_URL=https://backup.zeroslot.trade/v1

# Nozomi Configuration
NOZOMI_URL=http://ewr1.nozomi.temporal.xyz/?c=4516a74a-ad06-4faf-9de4-10cce6e37f6b
NOZOMI_BACKUP_URL=https://backup.nozomi.trade/v1

# NextBlock Configuration
NEXTBLOCK_URL=https://api.nextblock.trade/v1
NEXTBLOCK_BACKUP_URL=https://backup.nextblock.trade/v1

# RPC Configuration (with failover)
SHYFT_RPC_URL=https://rpc.shyft.to/?api_key=YOUR_API_KEY
PUBLIC_NODE_RPC_URL=https://api.mainnet-beta.solana.com
HELIUS_RPC_URL=https://rpc.helius.xyz/?api-key=YOUR_API_KEY
INSTANT_NODES_RPC_URL=https://solana-mainnet.rpc.instantnodes.io/YOUR_API_KEY

# API Keys
BIRDEYE_API_KEY=your_birdeye_api_key
JUPITER_API_KEY=your_jupiter_api_key (optional)

# Telegram Configuration (optional)
TELEGRAM_BOT_TOKEN=your_telegram_bot_token
TELEGRAM_CHAT_ID=your_telegram_chat_id
```

## 🔄 Trading Services

### Enhanced ZeroSlot Service

The ZeroSlot service now includes:
- **Connection Prioritization**: New endpoint → Primary → Backup
- **Health Monitoring**: Dedicated health endpoint checking
- **Automatic Failover**: Seamless switching between endpoints
- **Tip Value Management**: Configurable tip amounts

#### ZeroSlot Configuration Priority:
1. `ZERO_SLOT_URL` (New endpoint) - **Highest Priority**
2. `ZERO_SLOT_PRIMARY_URL` (Primary) - **Medium Priority**  
3. `ZERO_SLOT_BACKUP_URL` (Backup) - **Lowest Priority**

```javascript
// Example ZeroSlot service usage
import { TradingServicesManager } from './shared/trading-services.js';

const tradingManager = new TradingServicesManager();
await tradingManager.initialize();

// Get optimal ZeroSlot connection
const zeroslotStatus = await tradingManager.zeroslotService.getStatus();
console.log('ZeroSlot Status:', zeroslotStatus);

// Execute transaction with automatic failover
const txResult = await tradingManager.zeroslotService.executeTransaction({
  transaction: 'your_transaction_data',
  commitment: 'confirmed'
});
```

### Enhanced Nozomi Service

The Nozomi service includes:
- **Primary + Backup URLs**: Automatic failover between endpoints
- **Connection Health Monitoring**: Real-time status tracking
- **RPC Integration**: Seamless Solana network integration

```javascript
// Example Nozomi service usage
const nozomiStatus = await tradingManager.nozomiService.getStatus();
console.log('Nozomi Status:', nozomiStatus);

// Execute with failover support
const result = await tradingManager.nozomiService.executeTransaction({
  data: 'transaction_data'
});
```

### NextBlock Service

Maintains existing functionality with enhanced error handling:
- **Dual Endpoint Support**: Primary and backup URLs
- **Health Monitoring**: Connection status tracking
- **Automatic Recovery**: Self-healing connections

## 📊 Endpoint Monitoring

### Real-time Health Monitoring

The enhanced endpoint monitoring system provides:

- **Automated Health Checks**: Every 30 seconds by default
- **Performance Metrics**: Latency and uptime tracking
- **Service Recommendations**: Best endpoint selection
- **Historical Data**: Performance trend analysis

#### Monitor Usage:

```bash
# Start continuous monitoring
node shared/endpoint-monitor.js monitor start

# Check current status
node shared/endpoint-monitor.js monitor check

# View statistics
node shared/endpoint-monitor.js monitor stats

# Get service recommendations
node shared/endpoint-monitor.js monitor recommend

# Stop monitoring
node shared/endpoint-monitor.js monitor stop
```

#### Programmatic Usage:

```javascript
import endpointMonitor from './shared/endpoint-monitor.js';

// Check all endpoints
const results = await endpointMonitor.checkAllEndpoints();

// Get best endpoint for a service
const bestZeroSlot = endpointMonitor.getBestEndpoint('zeroslot');
console.log('Best ZeroSlot endpoint:', bestZeroSlot);

// Get service recommendations
const recommendations = endpointMonitor.getServiceRecommendations();
console.log('Recommended services:', recommendations);
```

## 🧪 Integration Testing

### Comprehensive Test Suite

Run the integration test suite to verify all services:

```bash
# Run full integration tests
node shared/integration-test.js

# The test will check:
# - Environment configuration
# - Endpoint connectivity
# - Trading service health
# - API functionality
# - Failover mechanisms
```

#### Test Categories:

1. **Environment Configuration**: Validates all required variables
2. **Endpoint Health**: Tests connectivity to all services
3. **Trading Services**: Verifies ZeroSlot, Nozomi, NextBlock
4. **API Integration**: Tests Birdeye and Jupiter APIs
5. **RPC Manager**: Validates Solana RPC connections
6. **Failover Systems**: Tests automatic switching

## 💡 Usage Examples

### Complete Bot Integration

```javascript
import { TradingServicesManager } from './shared/trading-services.js';
import { BirdeyeAPI } from './shared/birdeye-api.js';
import { JupiterAPI } from './shared/jupiter-api.js';
import { RPCManager } from './shared/rpc-manager.js';
import endpointMonitor from './shared/endpoint-monitor.js';

class EnhancedTradingBot {
  constructor() {
    this.tradingManager = new TradingServicesManager();
    this.birdeye = new BirdeyeAPI();
    this.jupiter = new JupiterAPI();
    this.rpcManager = new RPCManager();
  }

  async initialize() {
    // Initialize all services
    await this.tradingManager.initialize();
    
    // Start endpoint monitoring
    endpointMonitor.startMonitoring();
    
    console.log('🚀 Enhanced trading bot initialized');
  }

  async executeSmartTrade(tokenAddress, amount) {
    try {
      // 1. Get token analysis from Birdeye
      const tokenData = await this.birdeye.getTokenOverview(tokenAddress);
      console.log('Token analysis:', tokenData);

      // 2. Get best quote from Jupiter
      const quote = await this.jupiter.getQuote({
        inputMint: 'So11111111111111111111111111111111111111112', // SOL
        outputMint: tokenAddress,
        amount: amount,
        slippageBps: 50
      });

      // 3. Get best trading service based on health
      const bestService = endpointMonitor.getBestEndpoint('zeroslot');
      console.log('Using service:', bestService?.name);

      // 4. Execute trade with optimal service
      const result = await this.tradingManager.zeroslotService.executeTransaction({
        transaction: quote.swapTransaction,
        commitment: 'confirmed'
      });

      return result;
    } catch (error) {
      console.error('Trade execution failed:', error);
      
      // Automatic failover to backup service
      try {
        const backupResult = await this.tradingManager.nozomiService.executeTransaction({
          data: 'backup_transaction_data'
        });
        return backupResult;
      } catch (backupError) {
        console.error('Backup trade also failed:', backupError);
        throw backupError;
      }
    }
  }
}

// Usage
const bot = new EnhancedTradingBot();
await bot.initialize();

// Execute smart trade with full integration
const result = await bot.executeSmartTrade(
  'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
  '1000000' // 0.001 SOL
);
```

### Health Monitoring Integration

```javascript
// Monitor and respond to service health
setInterval(async () => {
  const recommendations = endpointMonitor.getServiceRecommendations();
  
  // Reconfigure services based on health
  Object.entries(recommendations).forEach(([service, rec]) => {
    if (rec.uptime < 95) {
      console.warn(`⚠️ ${service} uptime low: ${rec.uptime}%`);
      // Trigger failover or alert
    }
  });
}, 60000); // Check every minute
```

## 🔧 Troubleshooting

### Common Issues

#### 1. **Connection Failures**
```
Error: ECONNREFUSED or timeout errors
```
**Solution**: Check endpoint URLs and API keys, verify network connectivity

#### 2. **Authentication Errors**  
```
Error: 401 Unauthorized or 403 Forbidden
```
**Solution**: Verify API keys in environment variables

#### 3. **Rate Limiting**
```
Error: 429 Too Many Requests
```
**Solution**: Implemented automatic rate limiting and retry logic

#### 4. **Service Unavailable**
```
Error: 503 Service Unavailable
```
**Solution**: Automatic failover to backup endpoints

### Debugging Commands

```bash
# Check environment variables
node -e "console.log(process.env.ZERO_SLOT_URL)"

# Test specific endpoint
curl -X GET "https://ny1.0slot.trade/health"

# Run endpoint health check
node shared/endpoint-monitor.js monitor check

# Run integration tests
node shared/integration-test.js
```

### Health Check Endpoints

| Service | Health URL | Expected Response |
|---------|------------|-------------------|
| ZeroSlot | `https://ny1.0slot.trade/health` | `200 OK` |
| Nozomi | Auto-detected via RPC call | JSON-RPC response |
| NextBlock | Auto-detected via API call | API response |

## 📈 Performance Optimization

### Connection Pooling
- Reuse HTTP connections where possible
- Implement connection pooling for high-frequency trading

### Caching Strategy
- Cache token metadata for 5 minutes
- Cache price data for 30 seconds
- Cache health status for 30 seconds

### Failover Strategy
1. **Primary Service**: Use main endpoint
2. **Health Check**: Monitor every 30 seconds  
3. **Automatic Failover**: Switch on failure
4. **Recovery**: Attempt to restore primary connection
5. **Alerting**: Notify on service degradation

## 🎯 Best Practices

1. **Always Use Failover**: Never rely on single endpoints
2. **Monitor Health**: Implement continuous health checking
3. **Rate Limiting**: Respect API rate limits
4. **Error Handling**: Implement comprehensive error handling
5. **Logging**: Log all important events and errors
6. **Testing**: Regular integration testing
7. **Security**: Never commit API keys to version control

## 🔐 Security Considerations

- Store sensitive data in environment variables
- Use HTTPS endpoints when available
- Implement request signing where required
- Regular security audits of dependencies
- Monitor for suspicious API usage patterns

---

## 📞 Support

For issues or questions:
1. Check this documentation
2. Run integration tests: `node shared/integration-test.js`
3. Check endpoint health: `node shared/endpoint-monitor.js monitor check`
4. Review logs in `/logs` directory
5. Verify environment configuration

---

*This documentation covers the enhanced API integration with all newly implemented ZeroSlot and Nozomi endpoints, comprehensive failover systems, and advanced monitoring capabilities.*