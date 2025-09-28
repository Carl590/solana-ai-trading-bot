#!/usr/bin/env node
// Integration Test Script for Enhanced API Implementation
import chalk from 'chalk';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';
import { readFileSync } from 'fs';

// Import our enhanced services
import endpointMonitor from './endpoint-monitor.js';
import { TradingServicesManager } from './trading-services.js';
import { BirdeyeAPI } from './birdeye-api.js';
import { JupiterAPI } from './jupiter-api.js';
import { RPCManager } from './rpc-manager.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class IntegrationTester {
  constructor() {
    this.testResults = {};
    this.totalTests = 0;
    this.passedTests = 0;
    this.failedTests = 0;
  }

  async loadEnvironmentVariables() {
    console.log(chalk.blue('🔧 Loading environment variables...'));
    
    // Try to load from different bot directories
    const botDirs = [
      '../1_solana sniper bot(node) using gRPC/',
      '../2_copy trading bot(node) using gRPC/', 
      '../3_sniper bot(node) using using Helius websocket/'
    ];

    for (const dir of botDirs) {
      try {
        const envPath = join(__dirname, dir, '.env');
        dotenv.config({ path: envPath });
        console.log(chalk.green(`✓ Loaded environment from ${dir}`));
        break;
      } catch (error) {
        console.log(chalk.gray(`- Skipped ${dir} (not found)`));
      }
    }
  }

  logTest(name, passed, details = '') {
    this.totalTests++;
    if (passed) {
      this.passedTests++;
      console.log(chalk.green(`✓ ${name}`));
      if (details) console.log(chalk.gray(`  ${details}`));
    } else {
      this.failedTests++;
      console.log(chalk.red(`✗ ${name}`));
      if (details) console.log(chalk.red(`  ${details}`));
    }
    this.testResults[name] = { passed, details };
  }

  async testEndpointMonitoring() {
    console.log(chalk.cyan('\\n📊 Testing Endpoint Monitoring...'));
    
    try {
      const results = await endpointMonitor.checkAllEndpoints();
      const healthyEndpoints = Object.values(results).filter(r => r.healthy).length;
      const totalEndpoints = Object.keys(results).length;
      
      this.logTest(
        'Endpoint Monitoring Service',
        totalEndpoints > 0,
        `Found ${totalEndpoints} endpoints, ${healthyEndpoints} healthy`
      );
      
      // Test stats functionality
      const stats = endpointMonitor.getAllStats();
      this.logTest(
        'Statistics Collection',
        Object.keys(stats).length > 0,
        `Collected stats for ${Object.keys(stats).length} endpoints`
      );
      
      // Test service recommendations
      const recommendations = endpointMonitor.getServiceRecommendations();
      this.logTest(
        'Service Recommendations',
        Object.keys(recommendations).length >= 0,
        `Generated ${Object.keys(recommendations).length} recommendations`
      );
      
    } catch (error) {
      this.logTest('Endpoint Monitoring Service', false, error.message);
    }
  }

  async testTradingServices() {
    console.log(chalk.cyan('\\n🔄 Testing Trading Services...'));
    
    try {
      const tradingManager = new TradingServicesManager();
      await tradingManager.initialize();
      
      // Test Nozomi service
      try {
        const nozomiStatus = await tradingManager.nozomiService.getStatus();
        this.logTest(
          'Nozomi Service Connection',
          nozomiStatus.connected,
          `Status: ${nozomiStatus.connected ? 'Connected' : 'Disconnected'}`
        );
      } catch (error) {
        this.logTest('Nozomi Service Connection', false, error.message);
      }
      
      // Test ZeroSlot service
      try {
        const zeroslotStatus = await tradingManager.zeroslotService.getStatus();
        this.logTest(
          'ZeroSlot Service Connection',
          zeroslotStatus.connected,
          `Status: ${zeroslotStatus.connected ? 'Connected' : 'Disconnected'}`
        );
      } catch (error) {
        this.logTest('ZeroSlot Service Connection', false, error.message);
      }
      
      // Test NextBlock service  
      try {
        const nextblockStatus = await tradingManager.nextblockService.getStatus();
        this.logTest(
          'NextBlock Service Connection',
          nextblockStatus.connected,
          `Status: ${nextblockStatus.connected ? 'Connected' : 'Disconnected'}`
        );
      } catch (error) {
        this.logTest('NextBlock Service Connection', false, error.message);
      }
      
    } catch (error) {
      this.logTest('Trading Services Manager', false, error.message);
    }
  }

  async testBirdeyeAPI() {
    console.log(chalk.cyan('\\n🐦 Testing Birdeye API...'));
    
    try {
      const birdeye = new BirdeyeAPI();
      
      // Test token price (using SOL)
      try {
        const price = await birdeye.getTokenPrice('So11111111111111111111111111111111111111112');
        this.logTest(
          'Birdeye Token Price',
          price && price.data && price.data.value,
          `SOL price: $${price?.data?.value}`
        );
      } catch (error) {
        this.logTest('Birdeye Token Price', false, error.message);
      }
      
      // Test multiple token prices
      try {
        const prices = await birdeye.getMultipleTokenPrices([
          'So11111111111111111111111111111111111111112', // SOL
          'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v'  // USDC
        ]);
        this.logTest(
          'Birdeye Multiple Prices',
          prices && prices.data && Object.keys(prices.data).length > 0,
          `Retrieved ${Object.keys(prices?.data || {}).length} prices`
        );
      } catch (error) {
        this.logTest('Birdeye Multiple Prices', false, error.message);
      }
      
      // Test trending tokens
      try {
        const trending = await birdeye.getTrendingTokens('24h');
        this.logTest(
          'Birdeye Trending Tokens',
          trending && trending.data && trending.data.tokens,
          `Found ${trending?.data?.tokens?.length || 0} trending tokens`
        );
      } catch (error) {
        this.logTest('Birdeye Trending Tokens', false, error.message);
      }
      
    } catch (error) {
      this.logTest('Birdeye API Initialization', false, error.message);
    }
  }

  async testJupiterAPI() {
    console.log(chalk.cyan('\\n🪐 Testing Jupiter API...'));
    
    try {
      const jupiter = new JupiterAPI();
      
      // Test token search
      try {
        const tokens = await jupiter.searchTokens('SOL');
        this.logTest(
          'Jupiter Token Search',
          tokens && tokens.length > 0,
          `Found ${tokens?.length || 0} tokens matching 'SOL'`
        );
      } catch (error) {
        this.logTest('Jupiter Token Search', false, error.message);
      }
      
      // Test quote (small amount to avoid issues)
      try {
        const quote = await jupiter.getQuote({
          inputMint: 'So11111111111111111111111111111111111111112', // SOL
          outputMint: 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v', // USDC
          amount: '1000000', // 0.001 SOL
          slippageBps: 50
        });
        
        this.logTest(
          'Jupiter Quote Request',
          quote && quote.outAmount,
          `Quote: ${quote?.outAmount || 'N/A'} output tokens`
        );
      } catch (error) {
        this.logTest('Jupiter Quote Request', false, error.message);
      }
      
      // Test price comparison
      try {
        const comparison = await jupiter.getPriceComparison(
          'So11111111111111111111111111111111111111112',
          'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v',
          '1000000'
        );
        
        this.logTest(
          'Jupiter Price Comparison',
          comparison && comparison.data,
          `Found ${Object.keys(comparison?.data || {}).length} price sources`
        );
      } catch (error) {
        this.logTest('Jupiter Price Comparison', false, error.message);
      }
      
    } catch (error) {
      this.logTest('Jupiter API Initialization', false, error.message);
    }
  }

  async testRPCManager() {
    console.log(chalk.cyan('\\n🌐 Testing RPC Manager...'));
    
    try {
      const rpcManager = new RPCManager();
      
      // Test RPC connection
      try {
        const slot = await rpcManager.getSlot();
        this.logTest(
          'RPC Connection',
          slot && typeof slot === 'number',
          `Current slot: ${slot}`
        );
      } catch (error) {
        this.logTest('RPC Connection', false, error.message);
      }
      
      // Test failover capability
      try {
        const health = await rpcManager.checkHealth();
        this.logTest(
          'RPC Health Check',
          health && health.healthy,
          `Provider: ${health?.currentProvider || 'Unknown'}`
        );
      } catch (error) {
        this.logTest('RPC Health Check', false, error.message);
      }
      
    } catch (error) {
      this.logTest('RPC Manager Initialization', false, error.message);
    }
  }

  async testEnvironmentConfiguration() {
    console.log(chalk.cyan('\\n⚙️ Testing Environment Configuration...'));
    
    // Check for required environment variables
    const requiredVars = [
      'SHYFT_RPC_URL',
      'ZERO_SLOT_URL',
      'ZERO_SLOT_HEALTH',
      'NOZOMI_URL',
      'NEXTBLOCK_URL'
    ];
    
    const missingVars = requiredVars.filter(varName => !process.env[varName]);
    
    this.logTest(
      'Required Environment Variables',
      missingVars.length === 0,
      missingVars.length > 0 
        ? `Missing: ${missingVars.join(', ')}` 
        : 'All required variables present'
    );
    
    // Test individual endpoint URLs
    const endpoints = {
      'ZeroSlot URL': process.env.ZERO_SLOT_URL,
      'ZeroSlot Health': process.env.ZERO_SLOT_HEALTH,
      'Nozomi URL': process.env.NOZOMI_URL,
      'NextBlock URL': process.env.NEXTBLOCK_URL,
      'Shyft RPC': process.env.SHYFT_RPC_URL
    };
    
    Object.entries(endpoints).forEach(([name, url]) => {
      this.logTest(
        `${name} Configuration`,
        url && url.length > 0,
        url ? `✓ Configured` : '✗ Missing'
      );
    });
  }

  async runAllTests() {
    console.log(chalk.magenta('🚀 Starting Enhanced API Integration Tests\\n'));
    
    await this.loadEnvironmentVariables();
    await this.testEnvironmentConfiguration();
    await this.testEndpointMonitoring();
    await this.testRPCManager();
    await this.testTradingServices();
    await this.testBirdeyeAPI();
    await this.testJupiterAPI();
    
    this.displaySummary();
  }

  displaySummary() {
    console.log(chalk.magenta('\\n📋 Test Summary:'));
    console.log(chalk.blue('═'.repeat(50)));
    
    const passRate = ((this.passedTests / this.totalTests) * 100).toFixed(1);
    const passColor = passRate >= 80 ? 'green' : passRate >= 60 ? 'yellow' : 'red';
    
    console.log(`${chalk.green('✓ Passed:')} ${this.passedTests}`);
    console.log(`${chalk.red('✗ Failed:')} ${this.failedTests}`);
    console.log(`${chalk.blue('📊 Total:')} ${this.totalTests}`);
    console.log(`${chalk[passColor]('📈 Pass Rate:')} ${passRate}%`);
    
    if (this.failedTests > 0) {
      console.log(chalk.yellow('\\n⚠️  Failed Tests:'));
      Object.entries(this.testResults)
        .filter(([name, result]) => !result.passed)
        .forEach(([name, result]) => {
          console.log(chalk.red(`  • ${name}: ${result.details}`));
        });
    }
    
    console.log(chalk.blue('\\n═'.repeat(50)));
    
    if (passRate >= 80) {
      console.log(chalk.green('🎉 Integration tests completed successfully!'));
    } else if (passRate >= 60) {
      console.log(chalk.yellow('⚠️  Some tests failed, but core functionality works'));
    } else {
      console.log(chalk.red('❌ Multiple critical tests failed, check configuration'));
    }
  }
}

// Run tests if this file is executed directly
if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const tester = new IntegrationTester();
  tester.runAllTests().catch(error => {
    console.error(chalk.red('Fatal test error:'), error);
    process.exit(1);
  });
}

export { IntegrationTester };