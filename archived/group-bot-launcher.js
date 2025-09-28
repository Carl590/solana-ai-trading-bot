#!/usr/bin/env node
// Group-Specific Maestro Bot Launcher
import chalk from 'chalk';
import dotenv from 'dotenv';
import { IntegratedMaestroBot } from './integrated-maestro-bot.js';

// Load environment variables
dotenv.config();

async function validateGroupConfiguration() {
  console.log(chalk.cyan('🔧 Validating group configuration...'));
  
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  const groupUrl = process.env.TELEGRAM_GROUP_URL;
  
  if (!botToken) {
    console.error(chalk.red('❌ TELEGRAM_BOT_TOKEN is missing'));
    return false;
  }
  
  if (!groupUrl) {
    console.error(chalk.red('❌ TELEGRAM_GROUP_URL is missing'));
    return false;
  }
  
  // Validate bot token format
  if (!botToken.match(/^\d+:[A-Za-z0-9_-]{35,}$/)) {
    console.error(chalk.red('❌ Invalid bot token format'));
    return false;
  }
  
  console.log(chalk.green('✅ Group configuration valid'));
  console.log(chalk.blue(`🤖 Bot Token: ${botToken.substring(0, 10)}...`));
  console.log(chalk.blue(`👥 Group URL: ${groupUrl}`));
  
  return true;
}

async function testBotPermissions() {
  console.log(chalk.cyan('🔐 Testing bot permissions...'));
  
  try {
    const { Bot } = await import('grammy');
    const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN);
    
    // Get bot info
    const botInfo = await bot.api.getMe();
    console.log(chalk.green(`✅ Bot @${botInfo.username} is accessible`));
    
    return true;
  } catch (error) {
    console.error(chalk.red('❌ Bot permission test failed:'), error.message);
    return false;
  }
}

async function displayGroupInstructions() {
  console.log(chalk.magenta(`
╔═══════════════════════════════════════════════════════════════╗
║                    📱 GROUP SETUP INSTRUCTIONS                ║
╠═══════════════════════════════════════════════════════════════╣
║                                                               ║
║  🤖 Bot Username: Your bot should be added to the group      ║
║  👥 Group Link: ${process.env.TELEGRAM_GROUP_URL}            ║
║                                                               ║
║  📋 REQUIRED STEPS:                                          ║
║  1. Add the bot to your Telegram group                       ║
║  2. Make the bot an administrator (optional but recommended)  ║
║  3. Send /start in the group to activate                     ║
║  4. Test by pasting a Solana token contract address          ║
║                                                               ║
║  🎯 GROUP FEATURES:                                          ║
║  • Instant token analysis when contracts are pasted          ║
║  • Quick trading interface with buy/sell buttons             ║
║  • Position tracking and portfolio management                ║
║  • Private chat integration for advanced features            ║
║                                                               ║
║  💡 USAGE:                                                   ║
║  • Paste any Solana contract for instant analysis           ║
║  • Use /trade for the main trading dashboard                 ║
║  • Private message the bot for wallet management             ║
║                                                               ║
╚═══════════════════════════════════════════════════════════════╝
  `));
}

async function startGroupBot() {
  try {
    console.log(chalk.blue('🚀 Starting Maestro Bot for Group Operations...'));
    
    // Step 1: Validate configuration
    if (!(await validateGroupConfiguration())) {
      process.exit(1);
    }
    
    // Step 2: Test bot permissions
    if (!(await testBotPermissions())) {
      console.log(chalk.yellow('⚠️  Permission test failed, but continuing...'));
    }
    
    // Step 3: Display setup instructions
    await displayGroupInstructions();
    
    // Step 4: Start the bot
    const maestroBot = new IntegratedMaestroBot();
    await maestroBot.start();
    
    console.log(chalk.green('🎉 Maestro Bot is now active in your group!'));
    console.log(chalk.cyan('📝 Next steps:'));
    console.log(chalk.white('   1. Go to your Telegram group'));
    console.log(chalk.white('   2. Send /start to activate the bot'));
    console.log(chalk.white('   3. Paste a token contract to test'));
    console.log(chalk.white('   4. Use the trading interface'));
    
    // Graceful shutdown
    process.on('SIGINT', async () => {
      console.log(chalk.yellow('\\n🛑 Shutting down bot...'));
      await maestroBot.stop();
      process.exit(0);
    });
    
    process.on('SIGTERM', async () => {
      console.log(chalk.yellow('\\n🛑 Shutting down bot...'));
      await maestroBot.stop();
      process.exit(0);
    });
    
  } catch (error) {
    console.error(chalk.red('❌ Failed to start group bot:'), error);
    process.exit(1);
  }
}

// Handle command line arguments
const args = process.argv.slice(2);
const command = args[0];

switch (command) {
  case 'validate':
    await validateGroupConfiguration();
    await testBotPermissions();
    process.exit(0);
    break;
    
  case 'instructions':
    await displayGroupInstructions();
    process.exit(0);
    break;
    
  case 'help':
    console.log(chalk.blue(`
🤖 Group Maestro Bot Commands:

node group-bot-launcher.js              - Start the group bot
node group-bot-launcher.js validate     - Validate configuration
node group-bot-launcher.js instructions - Show setup instructions
node group-bot-launcher.js help         - Show this help

📋 Quick Setup:
1. Ensure your .env file is configured with the bot token
2. Add the bot to your Telegram group
3. Run: node group-bot-launcher.js
4. Send /start in the group to activate

🔗 Group Link: ${process.env.TELEGRAM_GROUP_URL || 'Not configured'}
    `));
    process.exit(0);
    break;
    
  default:
    // Start the group bot
    await startGroupBot();
    break;
}

export default startGroupBot;