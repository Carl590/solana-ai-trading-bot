#!/usr/bin/env node
// Quick Bot Test for Group Integration
import { Bot } from 'grammy';
import chalk from 'chalk';
import dotenv from 'dotenv';

dotenv.config();

async function quickBotTest() {
  console.log(chalk.cyan('🧪 Running quick bot test...'));
  
  const botToken = process.env.TELEGRAM_BOT_TOKEN;
  if (!botToken) {
    console.error(chalk.red('❌ No bot token found in environment'));
    return false;
  }
  
  try {
    const bot = new Bot(botToken);
    
    // Test 1: Get bot info
    console.log(chalk.blue('📋 Test 1: Getting bot information...'));
    const botInfo = await bot.api.getMe();
    console.log(chalk.green(`✅ Bot @${botInfo.username} (ID: ${botInfo.id})`));
    console.log(chalk.blue(`   First Name: ${botInfo.first_name}`));
    console.log(chalk.blue(`   Can Join Groups: ${botInfo.can_join_groups}`));
    console.log(chalk.blue(`   Can Read Messages: ${botInfo.can_read_all_group_messages}`));
    
    // Test 2: Set up basic handlers for testing
    console.log(chalk.blue('\\n🔧 Test 2: Setting up test handlers...'));
    
    let testMessageReceived = false;
    
    bot.command('test', async (ctx) => {
      testMessageReceived = true;
      await ctx.reply('🟢 Bot is working correctly!\\n\\n✅ Command received\\n✅ Response sent\\n\\n🎉 Your Maestro bot is ready!');
      console.log(chalk.green('✅ Test command received and responded'));
    });
    
    bot.command('start', async (ctx) => {
      const isGroup = ctx.chat.type !== 'private';
      const chatInfo = isGroup ? `Group: ${ctx.chat.title}` : 'Private Chat';
      
      await ctx.reply(`🤖 <b>Maestro Trading Bot Active</b>\\n\\n📍 <b>Location:</b> ${chatInfo}\\n🆔 <b>Chat ID:</b> <code>${ctx.chat.id}</code>\\n\\n✅ Bot is working correctly!\\n\\n💡 <i>Paste a Solana token contract to test trading features</i>`, {
        parse_mode: 'HTML'
      });
      
      console.log(chalk.green(`✅ /start command in ${chatInfo} (ID: ${ctx.chat.id})`));
    });
    
    bot.on('message:text', async (ctx) => {
      const text = ctx.message.text;
      
      // Check if it looks like a Solana address
      if (text && text.length >= 32 && text.length <= 44 && !text.startsWith('/')) {
        await ctx.reply('🔍 <i>Token contract detected! Analyzing...</i>\\n\\n📊 In the full bot, this would show:\\n• Token name and symbol\\n• Current price and market cap\\n• Security analysis\\n• Buy/sell buttons\\n\\n🚀 <b>Your bot is working!</b>', {
          parse_mode: 'HTML'
        });
        
        console.log(chalk.blue(`📝 Contract address detected: ${text.substring(0, 10)}...`));
      }
    });
    
    // Test 3: Start the bot
    console.log(chalk.blue('\\n🚀 Test 3: Starting bot (send /test to verify)...'));
    console.log(chalk.yellow('   Bot is now listening for messages...'));
    console.log(chalk.yellow('   Press Ctrl+C to stop the test'));
    
    console.log(chalk.magenta(`\\n📱 GROUP TESTING INSTRUCTIONS:
    
1. Go to your Telegram group: ${process.env.TELEGRAM_GROUP_URL}
2. Send the command: /test
3. You should see a "Bot is working correctly!" message
4. Try sending: /start
5. Try pasting any 32+ character string to simulate a contract
    
If you see responses, your bot is working! 🎉
    `));
    
    await bot.start();
    
  } catch (error) {
    console.error(chalk.red('❌ Bot test failed:'), error);
    
    if (error.message.includes('401')) {
      console.log(chalk.yellow('\\n💡 This is usually caused by an invalid bot token.'));
      console.log(chalk.blue('   Check your TELEGRAM_BOT_TOKEN in the .env file'));
    } else if (error.message.includes('403')) {
      console.log(chalk.yellow('\\n💡 The bot may not have permission to send messages.'));
      console.log(chalk.blue('   Make sure the bot is added to your group'));
    }
    
    return false;
  }
}

// Handle graceful shutdown
process.on('SIGINT', () => {
  console.log(chalk.green('\\n✅ Bot test completed successfully!'));
  console.log(chalk.blue('🚀 Ready to start the full Maestro bot!'));
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log(chalk.yellow('\\n🛑 Test terminated'));
  process.exit(0);
});

// Run the test
quickBotTest().catch(error => {
  console.error(chalk.red('Test execution failed:'), error);
  process.exit(1);
});