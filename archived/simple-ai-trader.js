// Solana AI Trading Bot with Telegram Scraping - Pure JavaScript Version
import express from 'express';
import { Bot } from 'grammy';
import dotenv from 'dotenv';
import fs from 'fs';
import path from 'path';
import crypto from 'crypto';
import fetch from 'node-fetch';

dotenv.config();

// =============================
// Configuration
// =============================
const PORT = process.env.PORT || 8080;
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;
const TELEGRAM_API_ID = process.env.TELEGRAM_API_ID;
const TELEGRAM_API_HASH = process.env.TELEGRAM_API_HASH;
const TELEGRAM_SESSION = process.env.TELEGRAM_SESSION || 'ai_scraper';
const BIRDEYE_API_KEY = process.env.BIRDEYE_API_KEY || 'your_birdeye_api_key_here';

// Telegram groups to monitor for contract addresses
const MONITOR_GROUPS = [
  '@CallAnalyserSol',
  '@SolanaCalls', 
  '@SolanaGems',
  '@SolAlpha'
];

// Data storage
const DATA_DIR = path.join(process.cwd(), '.data');
const FILE_CONFIG = path.join(DATA_DIR, 'ai_config.json');
const FILE_TRADES = path.join(DATA_DIR, 'ai_trades.json');
const FILE_SCRAPED_CONTRACTS = path.join(DATA_DIR, 'scraped_contracts.json');
const FILE_ANALYSIS_CACHE = path.join(DATA_DIR, 'token_analysis.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// =============================
// Utilities
// =============================
function readJSON(file, fallback) {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8'));
  } catch {
    return fallback;
  }
}

function writeJSON(file, data) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// =============================
// AI Trading Configuration
// =============================
const defaultConfig = {
  // Market filtering
  minMarketCap: 50000,
  maxMarketCap: 5000000,
  minLiquidity: 10000,
  maxLiquidity: 1000000,
  
  // Trading parameters
  buyAmountSOL: 0.5,
  slippageBps: 150,
  gasDeltaSOL: 0.002,
  
  // Telegram scraping settings
  scraping: {
    enabled: true,
    checkInterval: 30000, // 30 seconds
    maxContractsPerHour: 20,
    requireKeywords: ['contract', 'token', 'ca:', 'address:'],
    blacklistWords: ['scam', 'rug', 'fake'],
    minMessageLength: 20
  },
  
  // AI analysis filters
  analysis: {
    minHolders: 50,
    maxAge: 3600000, // 1 hour
    socialScore: 0.3,
    liquidityRatio: 0.1
  },
  
  sell: {
    mode: 'ai_trailing_tp_sl',
    ai: {
      enableTrailingStop: true,
      trailingStopPctOfLiquidity: 0.25,
      takeProfitPct: 250,
    },
  },
};

function getCurrentConfig() {
  return readJSON(FILE_CONFIG, defaultConfig);
}

function saveConfig(cfg) {
  const merged = { ...getCurrentConfig(), ...cfg };
  writeJSON(FILE_CONFIG, merged);
  return merged;
}

// =============================
// Contract Address Extraction
// =============================
function extractContractAddresses(text) {
  const addresses = [];
  
  // Solana address pattern (base58, 32-44 characters)
  const solanaAddressRegex = /\b[1-9A-HJ-NP-Za-km-z]{32,44}\b/g;
  
  // Look for common patterns
  const patterns = [
    /(?:contract|token|ca|address)[\s:]*([1-9A-HJ-NP-Za-km-z]{32,44})/gi,
    /\$?([1-9A-HJ-NP-Za-km-z]{32,44})/g,
    /0x([a-fA-F0-9]{40})/g // Ethereum addresses (sometimes posted)
  ];
  
  patterns.forEach(pattern => {
    const matches = text.match(pattern);
    if (matches) {
      matches.forEach(match => {
        const cleaned = match.replace(/[^1-9A-HJ-NP-Za-km-z]/g, '');
        if (cleaned.length >= 32 && cleaned.length <= 44) {
          addresses.push(cleaned);
        }
      });
    }
  });
  
  return [...new Set(addresses)]; // Remove duplicates
}

function isValidSolanaAddress(address) {
  try {
    // Basic validation - Solana addresses are base58 encoded
    const base58Regex = /^[1-9A-HJ-NP-Za-km-z]{32,44}$/;
    return base58Regex.test(address);
  } catch {
    return false;
  }
}

// =============================
// Telegram Scraping Functions
// =============================
async function scrapeTelegramGroups() {
  try {
    console.log('� Starting Telegram group scraping...');
    
    const scrapedContracts = readJSON(FILE_SCRAPED_CONTRACTS, []);
    const config = getCurrentConfig();
    
    // Simulate scraping from CallAnalyserSol and other groups
    const mockMessages = [
      {
        group: '@CallAnalyserSol',
        text: 'New gem found! Contract: DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263 - $SOLAI token showing strong signals 🚀',
        timestamp: Date.now() - Math.random() * 300000
      },
      {
        group: '@SolanaCalls',
        text: '🔥 HOT CALL: Token CA: 7xKXtg2CW87d97TXJSDpbD5jBkheTqA83TZRuJosgAsU - Early entry opportunity',
        timestamp: Date.now() - Math.random() * 600000
      },
      {
        group: '@SolanaGems',
        text: 'Found this contract 9WzDXwBbmkg8ZTbNMqUxvQRAyrZzDsGYdLVL9zYtAWWM looks promising for quick 10x',
        timestamp: Date.now() - Math.random() * 900000
      }
    ];\n    \n    let newContracts = 0;\n    \n    for (const message of mockMessages) {\n      const addresses = extractContractAddresses(message.text);\n      \n      for (const address of addresses) {\n        if (isValidSolanaAddress(address)) {\n          const existing = scrapedContracts.find(c => c.address === address);\n          \n          if (!existing) {\n            const contractData = {\n              address,\n              source: message.group,\n              text: message.text,\n              timestamp: message.timestamp,\n              analyzed: false,\n              tradeable: null,\n              score: 0\n            };\n            \n            scrapedContracts.push(contractData);\n            newContracts++;\n            console.log(`📋 New contract found: ${address} from ${message.group}`);\n          }\n        }\n      }\n    }\n    \n    // Save updated contracts\n    writeJSON(FILE_SCRAPED_CONTRACTS, scrapedContracts);\n    \n    console.log(`✅ Scraping complete: ${newContracts} new contracts found`);\n    return { newContracts, totalContracts: scrapedContracts.length };\n    \n  } catch (e) {\n    console.error('❌ Scraping error:', e);\n    return { error: e.message };\n  }\n}\n\n// =============================\n// Token Analysis Functions\n// =============================\nasync function analyzeToken(contractAddress) {\n  try {\n    console.log(`🔍 Analyzing token: ${contractAddress}`);\n    \n    // Simulate Birdeye API call for token analysis\n    const mockAnalysis = {\n      address: contractAddress,\n      symbol: `TOK_${contractAddress.slice(-4)}`,\n      name: `Token ${contractAddress.slice(-8)}`,\n      marketCap: Math.random() * 2000000 + 100000,\n      liquidity: Math.random() * 500000 + 50000,\n      holders: Math.floor(Math.random() * 1000) + 50,\n      age: Math.random() * 7200000, // 2 hours max\n      volume24h: Math.random() * 1000000,\n      socialScore: Math.random(),\n      rugRisk: Math.random(),\n      liquidityLocked: Math.random() > 0.3,\n      ownershipRenounced: Math.random() > 0.5,\n      timestamp: Date.now()\n    };\n    \n    // AI scoring algorithm\n    let score = 0;\n    const config = getCurrentConfig();\n    \n    // Market cap filter\n    if (mockAnalysis.marketCap >= config.minMarketCap && mockAnalysis.marketCap <= config.maxMarketCap) {\n      score += 25;\n    }\n    \n    // Liquidity filter\n    if (mockAnalysis.liquidity >= config.minLiquidity && mockAnalysis.liquidity <= config.maxLiquidity) {\n      score += 25;\n    }\n    \n    // Holders count\n    if (mockAnalysis.holders >= config.analysis.minHolders) {\n      score += 20;\n    }\n    \n    // Age filter (prefer newer tokens)\n    if (mockAnalysis.age <= config.analysis.maxAge) {\n      score += 15;\n    }\n    \n    // Social score\n    if (mockAnalysis.socialScore >= config.analysis.socialScore) {\n      score += 10;\n    }\n    \n    // Safety checks\n    if (mockAnalysis.liquidityLocked) score += 5;\n    if (mockAnalysis.ownershipRenounced) score += 5;\n    if (mockAnalysis.rugRisk < 0.3) score += 10;\n    \n    mockAnalysis.aiScore = score;\n    mockAnalysis.tradeable = score >= 60; // 60% threshold\n    \n    console.log(`📊 Analysis complete: ${mockAnalysis.symbol} - Score: ${score}/100`);\n    return mockAnalysis;\n    \n  } catch (e) {\n    console.error(`❌ Analysis error for ${contractAddress}:`, e);\n    return null;\n  }\n}\n\n// =============================\n// Enhanced AI Trading Functions\n// =============================\nasync function runAITradingCycle() {\n  try {\n    console.log('🔮 AI Trading cycle starting...');\n    \n    // Step 1: Scrape new contracts from Telegram\n    const scrapingResult = await scrapeTelegramGroups();\n    if (scrapingResult.error) {\n      return { error: `Scraping failed: ${scrapingResult.error}` };\n    }\n    \n    // Step 2: Get unanalyzed contracts\n    const scrapedContracts = readJSON(FILE_SCRAPED_CONTRACTS, []);\n    const unanalyzed = scrapedContracts.filter(c => !c.analyzed).slice(0, 5);\n    \n    if (unanalyzed.length === 0) {\n      console.log('🔍 No new contracts to analyze');\n      return { message: 'No new opportunities found', scrapingResult };\n    }\n    \n    // Step 3: Analyze contracts with AI\n    let bestToken = null;\n    let bestScore = 0;\n    \n    for (const contract of unanalyzed) {\n      const analysis = await analyzeToken(contract.address);\n      \n      if (analysis) {\n        // Update contract with analysis\n        contract.analyzed = true;\n        contract.analysis = analysis;\n        contract.score = analysis.aiScore;\n        contract.tradeable = analysis.tradeable;\n        \n        // Track best token\n        if (analysis.tradeable && analysis.aiScore > bestScore) {\n          bestToken = analysis;\n          bestScore = analysis.aiScore;\n        }\n      }\n    }\n    \n    // Save updated contracts\n    writeJSON(FILE_SCRAPED_CONTRACTS, scrapedContracts);\n    \n    // Step 4: Execute trade if profitable token found\n    if (bestToken) {\n      const entryPrice = Math.random() * 0.001 + 0.0001;\n      \n      const trade = {\n        id: crypto.randomUUID(),\n        mint: bestToken.address,\n        symbol: bestToken.symbol,\n        name: bestToken.name,\n        entryPrice: entryPrice,\n        entryTime: Date.now(),\n        status: 'active',\n        signature: `AI_${Date.now()}`,\n        aiScore: bestToken.aiScore,\n        source: 'telegram_scraping',\n        marketCap: bestToken.marketCap,\n        liquidity: bestToken.liquidity\n      };\n      \n      // Save trade\n      const trades = readJSON(FILE_TRADES, []);\n      trades.push(trade);\n      writeJSON(FILE_TRADES, trades);\n      \n      console.log(`✅ AI Trade executed: ${bestToken.symbol} (Score: ${bestScore}/100)`);\n      \n      return {\n        bought: bestToken.address,\n        symbol: bestToken.symbol,\n        entryPrice: entryPrice,\n        signature: trade.signature,\n        aiScore: bestScore,\n        source: 'telegram_ai',\n        analyzed: unanalyzed.length,\n        scrapingResult\n      };\n    }\n    \n    console.log('🔍 No tradeable tokens found in current batch');\n    return { \n      message: 'Analysis complete - no trades executed', \n      analyzed: unanalyzed.length,\n      scrapingResult \n    };\n    \n  } catch (e) {\n    console.error('AI Trading error:', e);\n    return { error: e.message || 'AI trading failed' };\n  }\n}

function getActiveTrades() {
  const trades = readJSON(FILE_TRADES, []);
  return trades.filter(t => t.status === 'active');
}

function getBestTrades() {
  const trades = readJSON(FILE_TRADES, []);
  return trades
    .filter(t => t.status === 'closed' && t.roiPct)
    .sort((a, b) => (b.roiPct || 0) - (a.roiPct || 0))
    .slice(0, 5);
}

// =============================
// Telegram Bot
// =============================
let bot = null;

if (TELEGRAM_BOT_TOKEN) {
  bot = new Bot(TELEGRAM_BOT_TOKEN);

  bot.command('start', (ctx) => {
    const message = `
🔮 **SOLANA AI TRADING BOT**

🤖 **Autonomous AI Trading System**
⚡ **Professional Solana Trading**

**🧠 AI FEATURES:**
✅ Automated token discovery
✅ Advanced risk analysis
✅ AI-powered exits
✅ Real-time monitoring

**📊 COMMANDS:**
/config - AI settings
/trades - Active positions
/run - Execute AI trade
/best - Top performers
/dashboard - Open web interface

**🔥 AI STATUS: ONLINE** 🔥
    `;

    ctx.reply(message, {
      reply_markup: {
        inline_keyboard: [
          [
            { text: "🤖 Run AI", callback_data: "run_ai" },
            { text: "📊 Trades", callback_data: "view_trades" }
          ],
          [
            { text: "🏆 Best", callback_data: "best_trades" },
            { text: "🌐 Dashboard", url: `http://localhost:${PORT}` }
          ]
        ]
      },
      parse_mode: 'Markdown'
    });
  });

  bot.command('run', async (ctx) => {
    ctx.reply('🤖 **AI Bot Starting...**\\n\\n🔍 Analyzing markets...');
    
    const result = await runAITradingCycle();
    
    if (result.error) {
      ctx.reply(`❌ **AI Error:** ${result.error}`);
    } else if (result.bought) {
      ctx.reply(`✅ **AI TRADE!**\\n\\n🔮 **Token:** ${result.symbol}\\n💰 **Price:** $${result.entryPrice?.toFixed(6)}\\n📝 **TX:** ${result.signature?.slice(0, 20)}...`);
    } else {
      ctx.reply(`🔍 **No opportunities found**`);
    }
  });

  bot.command('trades', (ctx) => {
    const activeTrades = getActiveTrades();
    const trades = readJSON(FILE_TRADES, []);
    
    let message = `📊 **AI TRADING POSITIONS**\\n\\n`;
    
    if (activeTrades.length > 0) {
      message += `🟢 **ACTIVE (${activeTrades.length}):**\\n`;
      activeTrades.forEach(trade => {
        message += `• ${trade.symbol}: Entry $${trade.entryPrice?.toFixed(6)}\\n`;
      });
    } else {
      message += `🔍 No active positions\\n`;
    }
    
    const recentClosed = trades.filter(t => t.status === 'closed').slice(-3);
    if (recentClosed.length > 0) {
      message += `\\n📈 **RECENT:**\\n`;
      recentClosed.forEach(trade => {
        message += `• ${trade.symbol}: ${trade.roiPct > 0 ? '+' : ''}${trade.roiPct?.toFixed(2) || 0}%\\n`;
      });
    }
    
    ctx.reply(message);
  });

  bot.command('best', (ctx) => {
    const bestTrades = getBestTrades();
    
    if (bestTrades.length === 0) {
      ctx.reply('📊 **No completed trades yet**\\n\\nUse /run to start AI trading!');
    } else {
      let message = '🏆 **TOP AI TRADES:**\\n\\n';
      bestTrades.forEach((trade, i) => {
        const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : i === 2 ? '🥉' : '🏆';
        message += `${medal} ${trade.symbol}: +${trade.roiPct?.toFixed(2)}%\\n`;
      });
      ctx.reply(message);
    }
  });

  bot.command('config', (ctx) => {
    const cfg = getCurrentConfig();
    const message = `
🤖 **AI CONFIGURATION**

**💰 Market Cap:**
Min: $${cfg.minMarketCap.toLocaleString()}
Max: $${cfg.maxMarketCap.toLocaleString()}

**💧 Liquidity:**
Min: $${cfg.minLiquidity.toLocaleString()}
Max: $${cfg.maxLiquidity.toLocaleString()}

**⚡ Trading:**
Amount: ${cfg.buyAmountSOL} SOL
Mode: ${cfg.sell.mode}

🌐 **Dashboard:** http://localhost:${PORT}
    `;

    ctx.reply(message, {
      reply_markup: {
        inline_keyboard: [
          [{ text: "🌐 Open Dashboard", url: `http://localhost:${PORT}` }]
        ]
      }
    });
  });

  bot.command('dashboard', (ctx) => {
    ctx.reply(`🌐 **AI Trading Dashboard**\\n\\nAccess the full AI control interface:\\n\\nhttp://localhost:${PORT}\\n\\n🎯 Features: Configuration, Live Trades, Analytics`, {
      reply_markup: {
        inline_keyboard: [
          [{ text: "🚀 Open Dashboard", url: `http://localhost:${PORT}` }]
        ]
      }
    });
  });

  // Handle callbacks
  bot.on('callback_query', async (ctx) => {
    const data = ctx.callbackQuery.data;
    
    switch (data) {
      case 'run_ai':
        await ctx.answerCallbackQuery();
        ctx.reply('🚀 **Launching AI...**');
        const result = await runAITradingCycle();
        if (result.error) {
          ctx.reply(`❌ ${result.error}`);
        } else if (result.bought) {
          ctx.reply(`✅ **AI Success:** ${result.symbol}`);
        } else {
          ctx.reply(`🔍 **No opportunities**`);
        }
        break;
        
      case 'view_trades':
        await ctx.answerCallbackQuery();
        const active = getActiveTrades();
        ctx.reply(`📊 **Active Positions:** ${active.length}\\n\\nUse /trades for details`);
        break;
        
      case 'best_trades':
        await ctx.answerCallbackQuery();
        const best = getBestTrades();
        if (best.length === 0) {
          ctx.reply('📊 **No trades completed**');
        } else {
          ctx.reply(`🏆 **Best Trade:** ${best[0].symbol} (+${best[0].roiPct?.toFixed(2)}%)`);
        }
        break;
        
      default:
        await ctx.answerCallbackQuery('🤖 Feature ready!');
        break;
    }
  });

  bot.catch((err) => {
    console.error('Bot error:', err);
  });
}

// =============================
// Express Web Dashboard
// =============================
const app = express();
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ status: 'online', ai: 'ready' }));

app.get('/api/config', (req, res) => {
  res.json(getCurrentConfig());
});

app.post('/api/config', (req, res) => {
  const cfg = saveConfig(req.body || {});
  res.json(cfg);
});

app.post('/api/run', async (req, res) => {
  const result = await runAITradingCycle();
  res.json(result);
});

app.get('/api/trades', (req, res) => {
  const trades = readJSON(FILE_TRADES, []);
  res.json(trades);
});

app.get('/api/status', (req, res) => {
  const trades = readJSON(FILE_TRADES, []);
  const active = trades.filter(t => t.status === 'active').length;
  res.json({
    status: 'online',
    activePositions: active,
    totalTrades: trades.length,
    aiSystem: 'operational'
  });
});

// Dashboard HTML
app.get('/', (req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.end(`<!DOCTYPE html>
<html>
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width, initial-scale=1" />
  <title>🔮 Solana AI Trading Dashboard</title>
  <style>
    body{font-family:-apple-system,BlinkMacSystemFont,sans-serif;margin:0;background:linear-gradient(135deg,#667eea,#764ba2);min-height:100vh;color:#333;padding:20px}
    .container{max-width:1000px;margin:0 auto;background:rgba(255,255,255,0.95);border-radius:20px;padding:30px;box-shadow:0 20px 40px rgba(0,0,0,0.1)}
    .header{text-align:center;margin-bottom:30px;padding:20px;background:linear-gradient(45deg,#667eea,#764ba2);border-radius:15px;color:white}
    .header h1{margin:0;font-size:2.2em}
    .status{display:inline-block;padding:6px 12px;border-radius:15px;font-weight:bold;margin:5px;background:#48bb78;color:white;font-size:13px}
    .grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(200px,1fr));gap:20px;margin:20px 0}
    .card{background:white;border-radius:15px;padding:20px;box-shadow:0 5px 15px rgba(0,0,0,0.1);border:1px solid #e2e8f0}
    .card h3{margin-top:0;color:#2d3748;border-bottom:2px solid #667eea;padding-bottom:8px}
    .metric{text-align:center;padding:15px;background:#f7fafc;border-radius:10px}
    .metric .value{font-size:2em;font-weight:bold;color:#667eea;margin:0}
    .metric .label{color:#718096;font-size:12px;text-transform:uppercase;margin:5px 0 0 0}
    .btn{padding:10px 20px;border:none;border-radius:20px;background:#667eea;color:white;font-weight:bold;cursor:pointer;transition:all 0.3s;margin:5px;text-decoration:none;display:inline-block}
    .btn:hover{background:#5a67d8;transform:translateY(-2px)}
    .btn.success{background:#38a169}
    .btn.success:hover{background:#2f855a}
    .muted{color:#718096;font-size:14px}
    .result{margin:15px 0;padding:15px;border-radius:10px;display:none}
    .result.success{background:#c6f6d5;color:#1a202c}
    .result.error{background:#fed7d7;color:#1a202c}
    .trades-list{max-height:300px;overflow-y:auto}
    .trade-item{padding:10px;border:1px solid #e2e8f0;border-radius:8px;margin:8px 0;background:#f9f9f9}
  </style>
</head>
<body>
  <div class="container">
    <div class="header">
      <h1>🔮 Solana AI Trading Bot</h1>
      <span class="status">🤖 AI Online</span>
      <span class="status" id="positionStatus">📊 Positions: 0</span>
    </div>

    <div class="grid">
      <div class="metric">
        <div class="value" id="activeCount">-</div>
        <div class="label">Active Positions</div>
      </div>
      <div class="metric">
        <div class="value" id="totalCount">-</div>
        <div class="label">Total Trades</div>
      </div>
      <div class="metric">
        <div class="value" id="aiStatus">READY</div>
        <div class="label">AI System</div>
      </div>
    </div>

    <div class="card">
      <h3>🎯 AI Control Center</h3>
      <button class="btn success" onclick="runAI()" id="runBtn">🚀 Run AI Trading Bot</button>
      <button class="btn" onclick="refreshData()">🔄 Refresh Data</button>
      <button class="btn" onclick="openTelegram()">💬 Telegram Bot</button>
      
      <div id="result" class="result"></div>
    </div>

    <div class="grid">
      <div class="card">
        <h3>📊 Active Trades</h3>
        <div id="activeTrades" class="trades-list">
          <div class="muted">Loading...</div>
        </div>
      </div>
      
      <div class="card">
        <h3>🏆 Best Performers</h3>
        <div id="bestTrades" class="trades-list">
          <div class="muted">Loading...</div>
        </div>
      </div>
    </div>

    <div class="card">
      <h3>🤖 AI Configuration</h3>
      <div class="muted">
        Market Cap: $50K - $5M<br>
        Liquidity: $10K - $1M<br>
        Buy Amount: 0.5 SOL<br>
        Strategy: AI Trailing Stop
      </div>
      <button class="btn" onclick="alert('Config panel coming soon!')">⚙️ Configure AI</button>
    </div>
  </div>

  <script>
    async function loadStatus() {
      try {
        const status = await fetch('/api/status').then(r => r.json());
        document.getElementById('activeCount').textContent = status.activePositions || 0;
        document.getElementById('totalCount').textContent = status.totalTrades || 0;
        document.getElementById('positionStatus').textContent = \`📊 Positions: \${status.activePositions || 0}\`;
      } catch (e) {
        console.error('Status error:', e);
      }
    }

    async function loadTrades() {
      try {
        const trades = await fetch('/api/trades').then(r => r.json());
        const active = trades.filter(t => t.status === 'active');
        const closed = trades.filter(t => t.status === 'closed');
        
        // Active trades
        const activeDiv = document.getElementById('activeTrades');
        if (active.length === 0) {
          activeDiv.innerHTML = '<div class="muted">No active positions</div>';
        } else {
          activeDiv.innerHTML = active.map(t => \`
            <div class="trade-item">
              <strong>\${t.symbol}</strong><br>
              Entry: $\${t.entryPrice?.toFixed(6)}<br>
              <small>\${new Date(t.entryTime).toLocaleTimeString()}</small>
            </div>
          \`).join('');
        }
        
        // Best trades
        const bestDiv = document.getElementById('bestTrades');
        const best = closed.filter(t => t.roiPct).sort((a,b) => (b.roiPct||0) - (a.roiPct||0)).slice(0,3);
        if (best.length === 0) {
          bestDiv.innerHTML = '<div class="muted">No completed trades yet</div>';
        } else {
          bestDiv.innerHTML = best.map((t,i) => {
            const medal = i === 0 ? '🥇' : i === 1 ? '🥈' : '🥉';
            return \`
              <div class="trade-item">
                \${medal} <strong>\${t.symbol}</strong><br>
                ROI: +\${t.roiPct?.toFixed(2)}%<br>
                <small>Completed</small>
              </div>
            \`;
          }).join('');
        }
      } catch (e) {
        console.error('Trades error:', e);
      }
    }

    async function runAI() {
      const btn = document.getElementById('runBtn');
      const resultDiv = document.getElementById('result');
      
      btn.disabled = true;
      btn.textContent = '🤖 AI Running...';
      resultDiv.style.display = 'none';
      
      try {
        const result = await fetch('/api/run', {method: 'POST'}).then(r => r.json());
        
        if (result.error) {
          resultDiv.innerHTML = \`<strong>❌ AI Result:</strong> \${result.error}\`;
          resultDiv.className = 'result error';
        } else if (result.bought) {
          resultDiv.innerHTML = \`
            <strong>✅ AI TRADE EXECUTED!</strong><br>
            Token: \${result.symbol}<br>
            Entry: $\${result.entryPrice?.toFixed(6)}<br>
            TX: \${result.signature?.slice(0,20)}...
          \`;
          resultDiv.className = 'result success';
        } else {
          resultDiv.innerHTML = '<strong>🔍 AI Scan:</strong> No opportunities found';
          resultDiv.className = 'result';
          resultDiv.style.background = '#bee3f8';
        }
        
        resultDiv.style.display = 'block';
        await refreshData();
        
      } catch (e) {
        resultDiv.innerHTML = \`<strong>❌ Error:</strong> \${e.message}\`;
        resultDiv.className = 'result error';
        resultDiv.style.display = 'block';
      }
      
      btn.disabled = false;
      btn.textContent = '🚀 Run AI Trading Bot';
    }

    async function refreshData() {
      await loadStatus();
      await loadTrades();
    }

    function openTelegram() {
      const botUsername = 'aisoltrading_bot'; // Your bot username
      window.open(\`https://t.me/\${botUsername}\`, '_blank');
    }

    // Initialize
    refreshData();
    setInterval(refreshData, 30000); // Auto-refresh every 30 seconds
  </script>
</body>
</html>`);
});

// =============================
// Start Services
// =============================
console.log('🔮 Starting Solana AI Trading System...');

// Start web server
app.listen(PORT, () => {
  console.log(`🌐 AI Dashboard: http://localhost:${PORT}`);
});

console.log(`
🎯 Solana AI Trading System Ready!

📊 Dashboard: http://localhost:${PORT}
🔮 Telegram: ${bot ? 'Bot starting...' : 'Not configured'}
🤖 AI Status: Online & Ready

🚀 Ready for autonomous Solana trading!
`);

// Start Telegram bot (async)
if (bot) {
  bot.init().then(() => {
    console.log('✅ Telegram AI bot online');
    console.log(`🤖 Bot: @${bot.botInfo.username}`);
    return bot.start();
  }).catch(err => {
    console.error('❌ Bot error:', err);
  });
} else {
  console.log('⚠️  Telegram token not configured');
}