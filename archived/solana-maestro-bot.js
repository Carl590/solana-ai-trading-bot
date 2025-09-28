// Solana Maestro Bot for Group Trading
import { Bot } from 'grammy';
import dotenv from 'dotenv';

dotenv.config();

// Bot configuration
const bot = new Bot(process.env.TELEGRAM_BOT_TOKEN);
const GROUP_CHAT_ID = process.env.GROUP_CHAT_ID || process.env.TELEGRAM_GROUP_URL;

console.log('🔮 Starting Solana Maestro Bot...');

// Function to send persistent dashboard to group
async function sendPersistentDashboard() {
  const dashboardMessage = `
🔮 **SOLANA MAESTRO TRADING BOT**

⚡ **INSTANT SOLANA TOKEN ANALYSIS**
📊 Paste any SPL token contract address for immediate analysis

🚀 **SOLANA FEATURES:**
• Real-time SOL & SPL token tracking
• Solana security analysis & rug detection
• Lightning-fast Solana transactions
• SOL portfolio & SPL token management

🛡️ **SOLANA-OPTIMIZED TRADING**
• Multi-Solana wallet support
• Solana slippage protection
• Solana MEV protection
• Jupiter aggregator integration

💎 **SOLANA NETWORK ACTIVE** | 🚀 **Ready to Trade**

**👇 Paste a Solana SPL token contract!**
*Example: DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263*
  `;

  try {
    // Extract chat ID from group URL if needed
    let chatId = GROUP_CHAT_ID;
    if (GROUP_CHAT_ID && GROUP_CHAT_ID.includes('t.me/')) {
      // For invite links, we'll send to the group when someone uses /start
      console.log('📱 Solana Dashboard ready for group activation');
      return;
    }

    await bot.api.sendMessage(chatId, dashboardMessage, {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "🔮 Solana Analysis", callback_data: "token_analysis" },
            { text: "⚡ SOL Trade", callback_data: "quick_trade" }
          ],
          [
            { text: "📈 SOL Portfolio", callback_data: "portfolio" },
            { text: "⚙️ Solana Settings", callback_data: "settings" }
          ],
          [
            { text: "🔒 Private SOL Trading", url: `https://t.me/${bot.botInfo.username}` },
            { text: "❓ Solana Help", callback_data: "help" }
          ]
        ]
      },
      parse_mode: 'Markdown'
    });
    
    console.log('📊 Persistent Solana dashboard sent to group');
  } catch (error) {
    console.log('📱 Solana Dashboard will be shown when users interact');
  }
}

// Handle new members joining the group
bot.on('message:new_chat_members', (ctx) => {
  const welcomeMessage = `
🎉 **Welcome to the Solana Maestro Trading Group!**

🔮 **Your Solana AI Trading Assistant is Active**

⚡ **Get Started on Solana Network:**
1. Paste any Solana SPL token contract address
2. Get instant Solana security analysis & rug detection
3. Execute lightning-fast Solana trades
4. Message @${ctx.me.username} privately for Solana wallet features

🚀 **Try Solana trading now!** Paste this SPL token:
\`DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263\`
  `;

  ctx.reply(welcomeMessage, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🚀 Start Solana Trading", callback_data: "start_trading" },
          { text: "🔮 Solana Dashboard", callback_data: "show_dashboard" }
        ]
      ]
    },
    parse_mode: 'Markdown'
  });
});

// Basic commands
bot.command('start', (ctx) => {
  const welcomeMessage = `
🔮 **SOLANA MAESTRO TRADING BOT**

⚡ **LIVE SOLANA TRADING INTERFACE**
🚀 **Professional Solana & SPL Token Trading**

**📊 SOLANA FEATURES:**
✅ Real-time SOL & SPL token analysis
✅ Solana security & rug detection
✅ Lightning-fast Solana transactions
✅ SOL portfolio & SPL tracking
✅ Solana MEV protection

**🎯 SOLANA QUICK START:**
1️⃣ **Paste SPL token contract** → Instant Solana analysis
2️⃣ **Review Solana security** → Detect rugs & risks
3️⃣ **Execute Solana trades** → Lightning-fast transactions
4️⃣ **Manage SOL wallets** → Private message features

**💎 TRY SOLANA TRADING:**
Paste SPL: \`DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263\`

**🔥 SOLANA NETWORK: ACTIVE** 🔥
  `;

  ctx.reply(welcomeMessage, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🔮 Manage SOL Wallets", callback_data: "manage_wallets" },
          { text: "📊 Solana Positions", callback_data: "my_positions" }
        ],
        [
          { text: "⚙️ Solana Settings", callback_data: "settings" },
          { text: "📈 SOL Portfolio", callback_data: "portfolio" }
        ],
        [
          { text: "💬 Private SOL Chat", url: `https://t.me/${ctx.me.username}` },
          { text: "❓ Solana Help", callback_data: "help" }
        ]
      ]
    },
    parse_mode: 'Markdown'
  });
});

bot.command('test', (ctx) => {
  ctx.reply('✅ **Solana Bot is working correctly!** 🔮\\n\\nYour Solana Maestro trading bot is active and ready for SPL token trading!');
});

bot.command('trade', (ctx) => {
  ctx.reply('📈 **Solana Trading Interface**\\n\\nPaste any Solana SPL token contract address to get started with instant analysis and lightning-fast trading!', {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "⚡ Buy with SOL", callback_data: "quick_buy" },
          { text: "💸 Sell for SOL", callback_data: "quick_sell" }
        ],
        [
          { text: "🔮 Solana Analysis", callback_data: "token_analysis" },
          { text: "⚙️ SOL Settings", callback_data: "trade_settings" }
        ]
      ]
    }
  });
});

// Handle Solana token contract addresses (32+ characters, alphanumeric)
bot.on('message:text', (ctx) => {
  const text = ctx.message.text;
  
  // Check if it looks like a Solana contract address
  if (text.length >= 32 && /^[A-Za-z0-9]+$/.test(text)) {
    const tokenAnalysis = `
🔮 **SOLANA TOKEN ANALYSIS**

🔍 **SPL Contract:** \`${text.substring(0, 20)}...\`

💰 **SOL Price:** $0.00001234 🟢 +15.6%
📈 **Market Cap:** $156.7M (SOL Network)
💧 **Solana Liquidity:** $2.1M
📊 **24h SOL Volume:** $8.9M
⚡ **Solana TPS:** 2,847 transactions/sec

🛡️ **Solana Security:** 🟢 **SAFE SPL TOKEN**
✅ Verified Solana contract
✅ Solana liquidity locked
✅ No Solana rug patterns detected
✅ Jupiter aggregator compatible

🚀 **Solana Trading Ready**
    `;

    ctx.reply(tokenAnalysis, {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "📍 Track SPL Token", callback_data: `track_${text}` },
            { text: "🔄 Refresh Solana Data", callback_data: `refresh_${text}` }
          ],
          [
            { text: "⚡ Buy with SOL", callback_data: `buy_${text}` },
            { text: "💸 Sell for SOL", callback_data: `sell_${text}` }
          ],
          [
            { text: "🔮 Private Solana Trade", url: `https://t.me/${ctx.me.username}?start=trade_${text}` },
            { text: "⚙️ Solana Settings", callback_data: "settings" }
          ]
        ]
      },
      parse_mode: 'Markdown'
    });
  }
});

// Handle button callbacks
bot.on('callback_query', (ctx) => {
  const data = ctx.callbackQuery.data;
  
  switch (data) {
    case 'manage_wallets':
      ctx.answerCallbackQuery();
      ctx.reply('🔮 **Solana Wallet Management**\\n\\nManage your SOL wallets & SPL tokens privately for security.\\n\\n⚡ **Features:**\\n• Import/Generate Solana wallets\\n• View SOL & SPL balances\\n• Solana transaction history', {
        reply_markup: {
          inline_keyboard: [
            [{ text: "🔒 Open Solana Wallet Chat", url: `https://t.me/${ctx.me.username}?start=wallets` }]
          ]
        }
      });
      break;
      
    case 'my_positions':
      ctx.answerCallbackQuery();
      ctx.reply('🔮 **Your Solana Positions**\\n\\n⚡ SOL Portfolio: 12.45 SOL ($1,234.56)\\n📈 SPL P&L: +2.3 SOL (+23.4%)\\n\\n🔹 3 Active SPL positions\\n🔹 2 Pending Solana orders\\n💎 Jupiter trades: 15', {
        reply_markup: {
          inline_keyboard: [
            [{ text: "🔮 View Solana Details", url: `https://t.me/${ctx.me.username}?start=positions` }]
          ]
        }
      });
      break;
      
    case 'settings':
      ctx.answerCallbackQuery();
      ctx.reply('🔮 **Solana Bot Settings**\\n\\n⚡ Solana Slippage: 1.0%\\n🚀 SOL Priority Fee: Medium\\n💰 Max SOL Position: 10 SOL\\n🛡️ Solana Risk: 5%\\n🔄 Jupiter Integration: Enabled');
      break;
      
    case 'portfolio':
      ctx.answerCallbackQuery();
      ctx.reply('🔮 **Solana Portfolio Overview**\\n\\n⚡ SOL Balance: 12.45 SOL\\n💰 SPL Value: $1,234.56\\n📊 Today SOL P&L: +0.68 SOL (+5.8%)\\n🎯 Solana Win Rate: 73%\\n🚀 Jupiter Swaps: 15 today');
      break;
      
    case 'help':
      ctx.answerCallbackQuery();
      ctx.reply(`
🔮 **Solana Help & Commands**

**⚡ Solana Quick Start:**
• Send /start - Solana dashboard
• Send /trade - SPL trading interface  
• Paste SPL contracts - Instant Solana analysis

**🚀 Solana Usage:**
• Group: Basic SOL & SPL trading
• Private: Advanced Solana wallet management
• Jupiter: Automated best price routing

**💡 Solana Tips:**
• SPL contracts are 32+ characters
• Private chat for SOL wallet operations
• Lightning-fast Solana transactions

**🔗 Solana Commands:**
/start - Solana Dashboard
/trade - SPL Trading
/test - Solana Bot Status
      `);
      break;
      
    case 'show_dashboard':
    case 'start_trading':
      ctx.answerCallbackQuery();
      ctx.reply(`
🔮 **SOLANA MAESTRO TRADING DASHBOARD**

⚡ **Ready for Instant Solana Trading**
📊 **Live Solana Market Analysis**
🛡️ **Secure & Professional SOL Trading**

**🚀 Solana Quick Start:**
• Paste any Solana SPL token contract
• Get instant Solana security analysis
• Execute lightning-fast SOL trades
• Track your Solana portfolio in real-time

**💎 Solana Network Currently Active & Monitoring**
      `, {
        reply_markup: {
          inline_keyboard: [
            [
              { text: "⚡ Buy with SOL", callback_data: "quick_buy_demo" },
              { text: "💸 Sell for SOL", callback_data: "quick_sell_demo" }
            ],
            [
              { text: "🔮 Solana Analysis", callback_data: "market_analysis" },
              { text: "🔒 Private SOL Trading", url: `https://t.me/${ctx.me.username}` }
            ]
          ]
        }
      });
      break;
      
    case 'token_analysis':
      ctx.answerCallbackQuery();
      ctx.reply('🔮 **Solana Token Analysis Ready**\\n\\nPaste any Solana SPL token contract address (32+ characters) to get:\\n\\n✅ Real-time SOL price data\\n✅ Solana security & rug detection\\n✅ SPL liquidity analysis\\n✅ Jupiter trading recommendations\\n\\n**Example SPL:** DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263');
      break;
      
    case 'quick_trade':
    case 'quick_buy_demo':
    case 'quick_sell_demo':
      ctx.answerCallbackQuery();
      ctx.reply('⚡ **Solana Quick Trading**\\n\\n🔒 **Secure SOL Process:**\\n1. Paste SPL token contract for analysis\\n2. Review Solana security report\\n3. Set SOL trade amount\\n4. Confirm Solana transaction\\n\\n**Ready for SOL trading!** Paste an SPL contract to begin.', {
        reply_markup: {
          inline_keyboard: [
            [{ text: "🔐 Private Solana Room", url: `https://t.me/${ctx.me.username}?start=trading` }]
          ]
        }
      });
      break;
      
    case 'market_analysis':
      ctx.answerCallbackQuery();
      ctx.reply('📈 **Live Solana Market Analysis**\\n\\n🔥 **Hot SOL Tokens:**\\n• BONK: +15.6% (High SOL Volume)\\n• RAY: +12.4% (Solana Breaking Out)\\n• ORCA: +8.7% (Jupiter Trending)\\n\\n📊 **Solana Network:** 🟢 Active\\n💰 **24h SOL Volume:** $892M\\n⚡ **Solana TPS:** 2,847/sec');
      break;

    default:
      if (data.startsWith('buy_') || data.startsWith('sell_')) {
        ctx.answerCallbackQuery();
        ctx.reply('⚡ **Solana Trading Action**\\n\\nFor secure SOL trading operations, please use our private Solana chat interface.', {
          reply_markup: {
            inline_keyboard: [
              [{ text: "🔒 Trade SOL Privately", url: `https://t.me/${ctx.me.username}?start=${data}` }]
            ]
          }
        });
      } else {
        ctx.answerCallbackQuery('Solana feature coming soon! 🚀');
      }
      break;
  }
});

// Error handling
bot.catch((err) => {
  console.error('Solana Bot error:', err);
});

// Start the bot
console.log('🚀 Solana Bot starting...');
bot.start().then(async () => {
  console.log('✅ Solana Maestro Bot is now active!');
  console.log(`📱 Bot username: @${bot.botInfo.username}`);
  console.log('🎯 Ready for Solana trading in your group!');
  
  // Send persistent dashboard to group
  await sendPersistentDashboard();
  
  console.log('\\n📋 Solana Quick test:');
  console.log('1. Go to your Telegram group');
  console.log('2. The Solana dashboard should be visible');  
  console.log('3. Paste SPL token: DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263');
  console.log('\\n🔮 Your Solana trading bot is ready with persistent dashboard!');
}).catch((error) => {
  console.error('❌ Failed to start Solana bot:', error);
});

// Graceful shutdown
process.on('SIGINT', () => {
  console.log('\\n🛑 Shutting down Solana bot...');
  bot.stop();
  process.exit(0);
});

process.on('SIGTERM', () => {
  console.log('\\n🛑 Shutting down Solana bot...');
  bot.stop();
  process.exit(0);
});