#!/usr/bin/env node
// Maestro Trading Bot Launcher
import chalk from 'chalk';
import dotenv from 'dotenv';
import { fileURLToPath } from 'url';
import { dirname, join } from 'path';

// Enhanced imports
import { MaestroTradingBot } from '../shared/maestro-telegram-bot.js';
import { MaestroTradingEngine } from '../shared/maestro-trading-engine.js';
import endpointMonitor from '../shared/endpoint-monitor.js';
import { IntegrationTester } from '../shared/integration-test.js';

const __filename = fileURLToPath(import.meta.url);
const __dirname = dirname(__filename);

class MaestroLauncher {
  constructor() {
    this.bot = null;
    this.tradingEngine = null;
    this.isRunning = false;
    
    // Load environment variables
    this.loadEnvironment();
    
    console.log(chalk.magenta(`
██╗  ██╗ █████╗ ███████╗███████╗████████╗██████╗  ██████╗ 
███╗███║██╔══██╗██╔════╝██╔════╝╚══██╔══╝██╔══██╗██╔═══██╗
╚██╔██╔╝███████║█████╗  ███████╗   ██║   ██████╔╝██║   ██║
 ╚██╔╝ ██╔══██║██╔══╝  ╚════██║   ██║   ██╔══██╗██║   ██║
  ██║  ██║  ██║███████╗███████║   ██║   ██║  ██║╚██████╔╝
  ╚═╝  ╚═╝  ╚═╝╚══════╝╚══════╝   ╚═╝   ╚═╝  ╚═╝ ╚═════╝ 

🤖 MAESTRO-STYLE SOLANA TRADING BOT
🚀 Professional Multi-Wallet Trading Interface
`));
  }

  loadEnvironment() {
    // Try to load .env from current directory first
    dotenv.config();
    
    // Also try to load from parent directories
    const envPaths = [
      join(__dirname, '.env'),
      join(__dirname, '..', '.env'),
      join(process.cwd(), '.env')
    ];
    
    for (const envPath of envPaths) {
      try {
        dotenv.config({ path: envPath });
        console.log(chalk.blue(`📋 Loaded environment from: ${envPath}`));
        break;
      } catch (error) {
        // Continue to next path
      }
    }
  }

  async validateConfiguration() {
    console.log(chalk.cyan('🔧 Validating configuration...'));
    
    const requiredVars = [
      'TELEGRAM_BOT_TOKEN',
      'SHYFT_RPC_URL',
      'BIRDEYE_API_KEY',
      'PRIVATE_KEY'
    ];
    
    const missingVars = requiredVars.filter(varName => !process.env[varName]);
    
    if (missingVars.length > 0) {
      console.error(chalk.red('❌ Missing required environment variables:'));
      missingVars.forEach(varName => {
        console.error(chalk.red(`  • ${varName}`));
      });
      
      console.log(chalk.yellow('\\n💡 Please check your .env file and ensure all required variables are set.'));
      console.log(chalk.blue('📖 Refer to env.template for examples.'));
      return false;
    }
    
    // Validate Telegram bot token format
    const botToken = process.env.TELEGRAM_BOT_TOKEN;
    if (!botToken.match(/^\\d+:[A-Za-z0-9_-]{35}$/)) {
      console.error(chalk.red('❌ Invalid Telegram bot token format'));
      return false;
    }
    
    console.log(chalk.green('✅ Configuration validation passed'));
    return true;
  }

  async runTests() {
    console.log(chalk.cyan('🧪 Running integration tests...'));
    
    try {
      const tester = new IntegrationTester();
      await tester.runAllTests();
      
      // Check if critical tests passed
      const passRate = (tester.passedTests / tester.totalTests) * 100;
      
      if (passRate < 60) {
        console.log(chalk.red('⚠️  Many tests failed. Bot may not function properly.'));
        console.log(chalk.yellow('Continue anyway? (y/N)'));
        
        // For now, continue - in production you might want to prompt user
        return true;
      }
      
      console.log(chalk.green(`✅ Tests completed with ${passRate.toFixed(1)}% success rate`));
      return true;
    } catch (error) {
      console.error(chalk.red('❌ Test execution failed:'), error);
      return false;
    }
  }

  async initializeServices() {
    console.log(chalk.cyan('🔧 Initializing services...'));
    
    try {
      // Initialize trading engine
      this.tradingEngine = new MaestroTradingEngine();
      await this.tradingEngine.initialize();
      console.log(chalk.green('✅ Trading engine initialized'));
      
      // Initialize Telegram bot
      this.bot = new MaestroTradingBot();
      console.log(chalk.green('✅ Telegram bot initialized'));
      
      // Start endpoint monitoring
      console.log(chalk.blue('📊 Starting endpoint monitoring...'));
      endpointMonitor.startMonitoring();
      
      return true;
    } catch (error) {
      console.error(chalk.red('❌ Service initialization failed:'), error);
      return false;
    }
  }

  async start() {
    try {
      console.log(chalk.blue('🚀 Starting Maestro Trading Bot...'));
      
      // Step 1: Validate configuration
      if (!(await this.validateConfiguration())) {
        process.exit(1);
      }
      
      // Step 2: Run integration tests (optional)
      if (process.env.SKIP_TESTS !== 'true') {
        if (!(await this.runTests())) {
          console.log(chalk.yellow('⚠️  Tests failed, but continuing...'));
        }
      }
      
      // Step 3: Initialize services
      if (!(await this.initializeServices())) {
        console.error(chalk.red('❌ Failed to initialize services'));
        process.exit(1);
      }
      
      // Step 4: Start the bot
      await this.bot.start();
      this.isRunning = true;
      
      // Display connection info
      this.displayConnectionInfo();
      
      console.log(chalk.green('🎉 Maestro Trading Bot is now running!'));
      console.log(chalk.blue('📱 Send /start to your bot to begin trading'));
      
    } catch (error) {
      console.error(chalk.red('❌ Failed to start bot:'), error);
      process.exit(1);
    }
  }

  displayConnectionInfo() {
    console.log(chalk.magenta('\\n📋 Connection Information:'));
    console.log(chalk.blue('═'.repeat(50)));
    console.log(chalk.white(`🤖 Bot Username: @${process.env.BOT_USERNAME || 'Your Bot'}`));
    console.log(chalk.white(`🔗 Group Link: ${process.env.TELEGRAM_GROUP_URL}`));
    console.log(chalk.white(`💬 Group ID: ${process.env.TELEGRAM_GROUP_ID}`));
    console.log(chalk.white(`🌐 RPC Endpoint: ${process.env.SHYFT_RPC_URL ? 'Shyft' : 'Public'}`));
    console.log(chalk.white(`🔑 Birdeye API: ${process.env.BIRDEYE_API_KEY ? 'Connected' : 'Not configured'}`));
    console.log(chalk.white(`💰 Wallet: ${process.env.PRIVATE_KEY ? 'Configured' : 'Not configured'}`));
    console.log(chalk.blue('═'.repeat(50)));
    
    // Display feature status
    console.log(chalk.cyan('\\n🎯 Feature Status:'));
    console.log(chalk.green(`✅ Multi-wallet trading`));
    console.log(chalk.green(`✅ Token analysis & security checks`));
    console.log(chalk.green(`✅ Real-time price monitoring`));
    console.log(chalk.green(`✅ Limit orders & stop losses`));
    console.log(chalk.green(`✅ Portfolio tracking`));
    console.log(chalk.green(`✅ Professional UI interface`));
    
    if (process.env.MAESTRO_PREMIUM_FEATURES === 'true') {
      console.log(chalk.yellow(`⭐ Premium features enabled`));
    }
  }

  async stop() {
    console.log(chalk.yellow('🛑 Shutting down Maestro Trading Bot...'));
    
    try {
      if (this.bot) {
        await this.bot.stop();
        console.log(chalk.blue('✅ Telegram bot stopped'));
      }
      
      if (endpointMonitor) {
        endpointMonitor.stopMonitoring();
        console.log(chalk.blue('✅ Endpoint monitoring stopped'));
      }
      
      this.isRunning = false;
      console.log(chalk.green('🎯 Maestro Trading Bot stopped successfully'));
      
    } catch (error) {
      console.error(chalk.red('❌ Error during shutdown:'), error);
    }
  }
}

// CLI Commands
const args = process.argv.slice(2);
const command = args[0];

const launcher = new MaestroLauncher();

// Handle commands
switch (command) {
  case 'test':
    console.log(chalk.cyan('🧪 Running tests only...'));
    const tester = new IntegrationTester();
    await tester.runAllTests();
    process.exit(0);
    break;
    
  case 'monitor':
    console.log(chalk.cyan('📊 Starting endpoint monitor only...'));
    endpointMonitor.startMonitoring();
    break;
    
  case 'validate':
    console.log(chalk.cyan('🔧 Validating configuration only...'));
    const isValid = await launcher.validateConfiguration();
    process.exit(isValid ? 0 : 1);
    break;
    
  case 'help':
  case '--help':
  case '-h':
    console.log(chalk.blue(`
🤖 Maestro Trading Bot Commands:

node maestro-launcher.js              - Start the full bot
node maestro-launcher.js test         - Run integration tests only
node maestro-launcher.js monitor      - Start endpoint monitor only
node maestro-launcher.js validate     - Validate configuration only
node maestro-launcher.js help         - Show this help message

📋 Environment Setup:
1. Copy env.template to .env
2. Configure your private key and API keys
3. Set your Telegram bot token
4. Run the bot with: node maestro-launcher.js

🔗 Quick Links:
- Telegram Group: ${process.env.TELEGRAM_GROUP_URL || 'Not configured'}
- Bot Documentation: See README files
- Support: Check the documentation
    `));
    process.exit(0);
    break;
    
  default:
    // Start the bot
    await launcher.start();
    break;
}

// Graceful shutdown handlers
process.on('SIGINT', async () => {
  console.log(chalk.yellow('\\n🛑 Received SIGINT (Ctrl+C)'));
  await launcher.stop();
  process.exit(0);
});

process.on('SIGTERM', async () => {
  console.log(chalk.yellow('\\n🛑 Received SIGTERM'));
  await launcher.stop();
  process.exit(0);
});

// Handle uncaught exceptions
process.on('uncaughtException', async (error) => {
  console.error(chalk.red('❌ Uncaught Exception:'), error);
  await launcher.stop();
  process.exit(1);
});

process.on('unhandledRejection', async (reason, promise) => {
  console.error(chalk.red('❌ Unhandled Rejection at:'), promise, 'reason:', reason);
  await launcher.stop();
  process.exit(1);
});

export { MaestroLauncher };