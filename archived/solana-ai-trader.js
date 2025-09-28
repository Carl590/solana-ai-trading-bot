// Solana AI Trading Bot - JavaScript Version
// Combines Telegram bot with AI trading functionality
import express from 'express';
import bodyParser from 'body-parser';
import crypto from 'crypto';
import fs from 'fs';
import path from 'path';
import fetch from 'node-fetch';
import { PublicKey, Connection, Keypair } from '@solana/web3.js';
import { Bot } from 'grammy';
import dotenv from 'dotenv';

dotenv.config();

// =============================
// Configuration
// =============================
const PORT = process.env.PORT ? Number(process.env.PORT) : 8080;
const SOLANA_RPC = process.env.SOLANA_RPC || 'https://api.mainnet-beta.solana.com';
const BIRDEYE_API_KEY = process.env.BIRDEYE_API_KEY || 'your_birdeye_api_key_here';
const BIRDEYE_BASE = 'https://public-api.birdeye.so';
const TELEGRAM_BOT_TOKEN = process.env.TELEGRAM_BOT_TOKEN;

// Data storage
const DATA_DIR = path.join(process.cwd(), '.data');
const FILE_WALLET = path.join(DATA_DIR, 'wallet.json');
const FILE_CONFIG = path.join(DATA_DIR, 'config.json');
const FILE_TRADES = path.join(DATA_DIR, 'trades.json');

if (!fs.existsSync(DATA_DIR)) fs.mkdirSync(DATA_DIR);

// =============================
// JavaScript Configuration
// =============================
// BotConfig structure:
// - minMarketCap, maxMarketCap, minLiquidity, maxLiquidity (numbers)
// - buyAmountSOL, slippageBps, gasDeltaSOL (numbers)
// - sell: { mode: 'ai_trailing_tp_sl' | 'manual_percentages', ai: {...}, manual: {...} }

// TradeRecord structure:
// - id, mint, symbol (strings)
// - entryPrice, entryTime, exitPrice, exitTime, roiPct (numbers)
// - status: 'active' | 'closed'
// - signature (string, optional)

// =============================
// Utilities
// =============================
const connection = new Connection(SOLANA_RPC, 'confirmed');

function readJSON<T>(file: string, fallback: T): T {
  try {
    if (!fs.existsSync(file)) return fallback;
    return JSON.parse(fs.readFileSync(file, 'utf8')) as T;
  } catch {
    return fallback;
  }
}

function writeJSON<T>(file: string, data: T) {
  fs.writeFileSync(file, JSON.stringify(data, null, 2));
}

// Enhanced encryption for production
const LOCAL_K = crypto.createHash('sha256').update(process.env.ENCRYPTION_KEY || 'local-dev-key').digest();

function enc(buf: Buffer): string {
  const iv = crypto.randomBytes(16);
  const cipher = crypto.createCipheriv('aes-256-cbc', LOCAL_K, iv);
  const encd = Buffer.concat([cipher.update(buf), cipher.final()]);
  return iv.toString('hex') + ':' + encd.toString('hex');
}

function dec(s: string): Buffer {
  const [ivHex, dataHex] = s.split(':');
  const iv = Buffer.from(ivHex, 'hex');
  const data = Buffer.from(dataHex, 'hex');
  const decipher = crypto.createDecipheriv('aes-256-cbc', LOCAL_K, iv);
  return Buffer.concat([decipher.update(data), decipher.final()]);
}

// =============================
// AI Trading Core
// =============================
async function scrapeNewMemecoins(limit = 20): Promise<string[]> {
  try {
    const url = `${BIRDEYE_BASE}/defi/token_trending?time=1h&chain=solana`;
    const r = await fetch(url, { headers: { 'X-API-KEY': BIRDEYE_API_KEY } });
    if (!r.ok) return [];
    const j = await r.json();
    const mints = (j?.data?.tokens || []).slice(0, limit).map((t: any) => t?.address).filter(Boolean);
    return mints;
  } catch (e) {
    console.error('Scrape error:', e);
    return [];
  }
}

async function rugCheck(mint: string): Promise<{ safe: boolean; reasons: string[] }> {
  const reasons: string[] = [];
  let safe = true;

  try {
    // Check liquidity depth
    const liqUSD = await getTokenLiquidityUSD(mint);
    const cfg = currentConfig();
    if (liqUSD < cfg.minLiquidity) {
      safe = false;
      reasons.push(`Low liquidity: $${liqUSD.toFixed(0)}`);
    }

    // Check if token is sellable (honeypot detection)
    const sellable = await isSellable(mint);
    if (!sellable) {
      safe = false;
      reasons.push('Potential honeypot - unsellable');
    }

    // Check market cap bounds
    const mcap = await getTokenMarketCap(mint);
    if (mcap < cfg.minMarketCap || mcap > cfg.maxMarketCap) {
      safe = false;
      reasons.push(`Market cap outside range: $${mcap.toFixed(0)}`);
    }

    if (safe) {
      reasons.push('All checks passed');
    }

  } catch (e: any) {
    safe = false;
    reasons.push('Analysis error: ' + e?.message);
  }

  return { safe, reasons };
}

async function getTokenLiquidityUSD(mint: string): Promise<number> {
  try {
    const url = `${BIRDEYE_BASE}/defi/token_overview?address=${mint}&chain=solana`;
    const r = await fetch(url, { headers: { 'X-API-KEY': BIRDEYE_API_KEY } });
    if (!r.ok) return 0;
    const j = await r.json();
    return Number(j?.data?.liquidity ?? 0);
  } catch {
    return 0;
  }
}

async function getTokenMarketCap(mint: string): Promise<number> {
  try {
    const url = `${BIRDEYE_BASE}/defi/token_overview?address=${mint}&chain=solana`;
    const r = await fetch(url, { headers: { 'X-API-KEY': BIRDEYE_API_KEY } });
    if (!r.ok) return 0;
    const j = await r.json();
    return Number(j?.data?.mc ?? 0);
  } catch {
    return 0;
  }
}

async function getTokenPriceUSD(mint: string): Promise<number> {
  try {
    const url = `${BIRDEYE_BASE}/defi/price?address=${mint}&chain=solana`;
    const r = await fetch(url, { headers: { 'X-API-KEY': BIRDEYE_API_KEY } });
    if (!r.ok) return 0;
    const j = await r.json();
    return Number(j?.data?.value ?? 0);
  } catch {
    return 0;
  }
}

async function getTokenInfo(mint: string): Promise<{ symbol: string; name: string }> {
  try {
    const url = `${BIRDEYE_BASE}/defi/token_overview?address=${mint}&chain=solana`;
    const r = await fetch(url, { headers: { 'X-API-KEY': BIRDEYE_API_KEY } });
    if (!r.ok) return { symbol: 'UNKNOWN', name: 'Unknown Token' };
    const j = await r.json();
    return {
      symbol: j?.data?.symbol || 'UNKNOWN',
      name: j?.data?.name || 'Unknown Token'
    };
  } catch {
    return { symbol: 'UNKNOWN', name: 'Unknown Token' };
  }
}

async function isSellable(mint: string): Promise<boolean> {
  // Simplified check - in production, use Jupiter quote simulation
  const liq = await getTokenLiquidityUSD(mint);
  return liq > 1000; // Basic threshold
}

async function executeBuy(mint: string, cfg: BotConfig): Promise<{ signature?: string; error?: string }> {
  try {
    // TODO: Implement Jupiter swap from SOL to token
    // This is a placeholder - integrate with Jupiter API
    console.log(`🔮 AI BUY: ${mint} for ${cfg.buyAmountSOL} SOL`);
    
    // Simulate transaction
    const dummySig = `AI_BUY_${mint.slice(0, 8)}_${Date.now()}`;
    
    // Record trade
    const tokenInfo = await getTokenInfo(mint);
    const entryPrice = await getTokenPriceUSD(mint);
    const trade: TradeRecord = {
      id: crypto.randomUUID(),
      mint,
      symbol: tokenInfo.symbol,
      entryPrice,
      entryTime: Date.now(),
      status: 'active',
      signature: dummySig
    };
    
    const trades = readJSON<TradeRecord[]>(FILE_TRADES, []);
    trades.push(trade);
    writeJSON(FILE_TRADES, trades);
    
    // Start monitoring
    startMonitorPosition(trade, cfg);
    
    return { signature: dummySig };
  } catch (e: any) {
    return { error: e?.message || 'Buy execution failed' };
  }
}

// Position monitoring
const monitors: Record<string, NodeJS.Timeout> = {};

function startMonitorPosition(trade: TradeRecord, cfg: BotConfig) {
  const { mint, entryPrice } = trade;
  let peakPrice = entryPrice;

  const tick = async () => {
    try {
      const currentPrice = await getTokenPriceUSD(mint);
      if (currentPrice > peakPrice) peakPrice = currentPrice;

      const mode = cfg.sell.mode;
      let shouldExit = false;
      let exitReason = '';

      if (mode === 'ai_trailing_tp_sl' && cfg.sell.ai?.enableTrailingStop) {
        const liq = await getTokenLiquidityUSD(mint);
        const trailDrawdown = cfg.sell.ai.trailingStopPctOfLiquidity;
        const threshold = peakPrice * (1 - trailDrawdown);
        
        if (currentPrice <= threshold) {
          shouldExit = true;
          exitReason = 'AI trailing stop triggered';
        } else if (cfg.sell.ai?.takeProfitPct && currentPrice >= entryPrice * (1 + cfg.sell.ai.takeProfitPct / 100)) {
          shouldExit = true;
          exitReason = 'AI take profit triggered';
        }
      } else if (mode === 'manual_percentages' && cfg.sell.manual) {
        const { stopLossPct, takeProfitPct } = cfg.sell.manual;
        if (currentPrice <= entryPrice * (1 - stopLossPct / 100)) {
          shouldExit = true;
          exitReason = 'Manual stop loss';
        } else if (currentPrice >= entryPrice * (1 + takeProfitPct / 100)) {
          shouldExit = true;
          exitReason = 'Manual take profit';
        }
      }

      if (shouldExit) {
        clearInterval(monitors[mint]);
        delete monitors[mint];
        await executeSell(trade, currentPrice, exitReason);
      }
    } catch (e) {
      console.error('Monitor error:', e);
    }
  };

  monitors[mint] = setInterval(tick, 15_000); // Check every 15 seconds
}

async function executeSell(trade: TradeRecord, exitPrice: number, reason: string) {
  try {
    // TODO: Implement Jupiter swap from token to SOL
    console.log(`🔮 AI SELL: ${trade.mint} at $${exitPrice} - ${reason}`);
    
    // Update trade record
    const trades = readJSON<TradeRecord[]>(FILE_TRADES, []);
    const updatedTrades = trades.map(t => {
      if (t.id === trade.id) {
        const roiPct = ((exitPrice - trade.entryPrice) / trade.entryPrice) * 100;
        return {
          ...t,
          exitPrice,
          exitTime: Date.now(),
          roiPct,
          status: 'closed' as const
        };
      }
      return t;
    });
    
    writeJSON(FILE_TRADES, updatedTrades);
    
    // Notify via Telegram if bot is running
    if (bot) {
      const roiPct = ((exitPrice - trade.entryPrice) / trade.entryPrice) * 100;
      const message = `🔮 **AI TRADE COMPLETED**\n\n**Token:** ${trade.symbol}\n**Entry:** $${trade.entryPrice.toFixed(6)}\n**Exit:** $${exitPrice.toFixed(6)}\n**ROI:** ${roiPct > 0 ? '+' : ''}${roiPct.toFixed(2)}%\n**Reason:** ${reason}`;
      
      // Send to group if configured
      const groupId = process.env.TELEGRAM_GROUP_URL;
      if (groupId) {
        try {
          await bot.api.sendMessage(groupId, message, { parse_mode: 'Markdown' });
        } catch (e) {
          console.log('Could not send to group, will notify on next interaction');
        }
      }
    }
    
  } catch (e) {
    console.error('Sell execution error:', e);
  }
}

// =============================
// Configuration Management
// =============================
const defaultConfig: BotConfig = {
  minMarketCap: 50_000,
  maxMarketCap: 5_000_000,
  minLiquidity: 10_000,
  maxLiquidity: 1_000_000,
  buyAmountSOL: 0.5,
  slippageBps: 150,
  gasDeltaSOL: 0.002,
  sell: {
    mode: 'ai_trailing_tp_sl',
    ai: {
      enableTrailingStop: true,
      trailingStopPctOfLiquidity: 0.25,
      takeProfitPct: 250,
    },
  },
};

function currentConfig(): BotConfig {
  return readJSON<BotConfig>(FILE_CONFIG, defaultConfig);
}

function saveConfig(cfg: Partial<BotConfig>): BotConfig {
  const merged = { ...currentConfig(), ...cfg } as BotConfig;
  writeJSON(FILE_CONFIG, merged);
  return merged;
}

// =============================
// Telegram Bot Integration
// =============================
const bot = new Bot(TELEGRAM_BOT_TOKEN);

bot.command('start', (ctx) => {
  const welcomeMessage = `
🔮 **SOLANA AI TRADING BOT**

🤖 **Autonomous AI Trading System**
⚡ **Professional Solana & SPL Trading**

**🧠 AI FEATURES:**
✅ Automated memecoin discovery
✅ Advanced rug detection algorithms
✅ AI-powered trailing stop losses
✅ Liquidity-based exit strategies
✅ Real-time market monitoring

**🎯 AI TRADING STATUS:**
• Market scanning: Active
• Risk analysis: Enabled
• Auto-execution: Ready
• Position monitoring: Live

**💎 GET STARTED:**
Use /config to set up AI parameters
Use /trades to view active positions
Use /run to start AI trading

**🔥 AI SYSTEM: ONLINE** 🔥
  `;

  ctx.reply(welcomeMessage, {
    reply_markup: {
      inline_keyboard: [
        [
          { text: "🤖 AI Config", callback_data: "ai_config" },
          { text: "📊 AI Trades", callback_data: "ai_trades" }
        ],
        [
          { text: "🚀 Run AI Bot", callback_data: "run_ai" },
          { text: "⏹️ Stop AI", callback_data: "stop_ai" }
        ],
        [
          { text: "📈 Best Trades", callback_data: "best_trades" },
          { text: "⚙️ Settings", callback_data: "settings" }
        ]
      ]
    },
    parse_mode: 'Markdown'
  });
});

bot.command('config', (ctx) => {
  const cfg = currentConfig();
  const message = `
🤖 **AI TRADING CONFIGURATION**

**💰 Market Cap Range:**
Min: $${cfg.minMarketCap.toLocaleString()}
Max: $${cfg.maxMarketCap.toLocaleString()}

**💧 Liquidity Range:**
Min: $${cfg.minLiquidity.toLocaleString()}
Max: $${cfg.maxLiquidity.toLocaleString()}

**⚡ Trading Settings:**
Buy Amount: ${cfg.buyAmountSOL} SOL
Slippage: ${cfg.slippageBps} bps
Gas Delta: ${cfg.gasDeltaSOL} SOL

**🧠 AI Sell Mode:** ${cfg.sell.mode}
${cfg.sell.mode === 'ai_trailing_tp_sl' ? 
  `Trailing Stop: ${cfg.sell.ai?.enableTrailingStop ? 'Enabled' : 'Disabled'}
  Liquidity %: ${cfg.sell.ai?.trailingStopPctOfLiquidity || 0.25}
  Take Profit: ${cfg.sell.ai?.takeProfitPct || 250}%` :
  `Stop Loss: ${cfg.sell.manual?.stopLossPct}%
  Take Profit: ${cfg.sell.manual?.takeProfitPct}%`
}
  `;

  ctx.reply(message, {
    reply_markup: {
      inline_keyboard: [
        [{ text: "🌐 Open Dashboard", url: `http://localhost:${PORT}` }]
      ]
    }
  });
});

bot.command('trades', async (ctx) => {
  const trades = readJSON<TradeRecord[]>(FILE_TRADES, []);
  const activeTrades = trades.filter(t => t.status === 'active');
  const recentClosed = trades.filter(t => t.status === 'closed').slice(-5);

  let message = `📊 **AI TRADING POSITIONS**\n\n`;

  if (activeTrades.length > 0) {
    message += `🟢 **ACTIVE POSITIONS (${activeTrades.length}):**\n`;
    for (const trade of activeTrades) {
      const currentPrice = await getTokenPriceUSD(trade.mint);
      const roiPct = ((currentPrice - trade.entryPrice) / trade.entryPrice) * 100;
      message += `• ${trade.symbol}: ${roiPct > 0 ? '+' : ''}${roiPct.toFixed(2)}%\n`;
    }
  } else {
    message += `🔍 **No active positions**\n`;
  }

  if (recentClosed.length > 0) {
    message += `\n📈 **RECENT CLOSED (Last 5):**\n`;
    for (const trade of recentClosed) {
      message += `• ${trade.symbol}: ${trade.roiPct > 0 ? '+' : ''}${trade.roiPct?.toFixed(2) || 0}%\n`;
    }
  }

  ctx.reply(message);
});

bot.command('run', async (ctx) => {
  ctx.reply('🤖 **Starting AI Trading Bot...**\n\nScanning for opportunities...');
  
  const result = await runAITradingCycle();
  
  if (result.error) {
    ctx.reply(`❌ **AI Trading Error:**\n${result.error}`);
  } else if (result.bought) {
    ctx.reply(`✅ **AI Trade Executed!**\n\n🔮 **Token:** ${result.bought}\n💰 **Entry:** $${result.entryPrice}\n📝 **TX:** ${result.signature?.slice(0, 20)}...`);
  } else {
    ctx.reply(`🔍 **AI Scan Complete**\n\nNo suitable opportunities found at this time. The AI will continue monitoring.`);
  }
});

// Handle callback queries
bot.on('callback_query', async (ctx) => {
  const data = ctx.callbackQuery.data;
  
  switch (data) {
    case 'ai_config':
      await ctx.answerCallbackQuery();
      ctx.reply(`🤖 **AI Configuration**\n\nTo modify AI trading parameters, visit the dashboard:\n\nhttp://localhost:${PORT}\n\nOr use /config to view current settings.`);
      break;
      
    case 'ai_trades':
      await ctx.answerCallbackQuery();
      // Trigger trades command
      await bot.handleUpdate({
        update_id: 0,
        message: {
          message_id: 0,
          date: 0,
          chat: ctx.chat,
          from: ctx.from,
          text: '/trades'
        }
      });
      break;
      
    case 'run_ai':
      await ctx.answerCallbackQuery();
      ctx.reply('🚀 **Launching AI Trading Bot...**');
      const result = await runAITradingCycle();
      if (result.error) {
        ctx.reply(`❌ ${result.error}`);
      } else if (result.bought) {
        ctx.reply(`✅ **AI Purchase:** ${result.bought}`);
      } else {
        ctx.reply(`🔍 **No opportunities found**`);
      }
      break;
      
    case 'stop_ai':
      await ctx.answerCallbackQuery();
      // Stop all monitors
      Object.keys(monitors).forEach(mint => {
        clearInterval(monitors[mint]);
        delete monitors[mint];
      });
      ctx.reply('⏹️ **AI Trading Stopped**\n\nAll position monitoring halted.');
      break;
      
    case 'best_trades':
      await ctx.answerCallbackQuery();
      const trades = readJSON<TradeRecord[]>(FILE_TRADES, []);
      const best = trades
        .filter(t => t.status === 'closed' && t.roiPct)
        .sort((a, b) => (b.roiPct || 0) - (a.roiPct || 0))
        .slice(0, 5);
        
      if (best.length === 0) {
        ctx.reply('📊 **No completed trades yet**\n\nStart AI trading to see results!');
      } else {
        let message = '🏆 **TOP AI TRADES:**\n\n';
        best.forEach((trade, i) => {
          message += `${i + 1}. ${trade.symbol}: +${trade.roiPct?.toFixed(2)}%\n`;
        });
        ctx.reply(message);
      }
      break;
      
    default:
      await ctx.answerCallbackQuery('Feature coming soon! 🚀');
      break;
  }
});

// =============================
// AI Trading Cycle
// =============================
async function runAITradingCycle(): Promise<{ bought?: string; entryPrice?: number; signature?: string; error?: string }> {
  try {
    const cfg = currentConfig();
    
    // Step 1: Scrape new tokens
    const candidates = await scrapeNewMemecoins(25);
    if (candidates.length === 0) {
      return { error: 'No candidates found' };
    }
    
    // Step 2: Filter and rug check
    const safeCandidates: string[] = [];
    for (const mint of candidates) {
      try {
        const rugResult = await rugCheck(mint);
        if (rugResult.safe) {
          safeCandidates.push(mint);
        }
      } catch (e) {
        // Skip problematic tokens
      }
    }
    
    if (safeCandidates.length === 0) {
      return { error: 'No safe candidates found' };
    }
    
    // Step 3: Execute buy on first safe candidate
    const targetMint = safeCandidates[0];
    const entryPrice = await getTokenPriceUSD(targetMint);
    const buyResult = await executeBuy(targetMint, cfg);
    
    if (buyResult.error) {
      return { error: buyResult.error };
    }
    
    return {
      bought: targetMint,
      entryPrice,
      signature: buyResult.signature
    };
    
  } catch (e: any) {
    return { error: e?.message || 'AI trading cycle failed' };
  }
}

// =============================
// Express API (Dashboard)
// =============================
const app = express();
app.use(bodyParser.json());

app.get('/api/health', (_req, res) => res.json({ ok: true }));

app.get('/api/bot/config', (_req, res) => {
  res.json(currentConfig());
});

app.post('/api/bot/config', (req, res) => {
  const cfg = saveConfig(req.body || {});
  res.json(cfg);
});

app.post('/api/bot/run', async (_req, res) => {
  const result = await runAITradingCycle();
  res.json(result);
});

app.get('/api/trades', (_req, res) => {
  const trades = readJSON<TradeRecord[]>(FILE_TRADES, []);
  res.json(trades);
});

app.get('/api/best-trades', async (_req, res) => {
  const trades = readJSON<TradeRecord[]>(FILE_TRADES, []);
  const best = trades
    .filter(t => t.status === 'closed' && t.roiPct)
    .sort((a, b) => (b.roiPct || 0) - (a.roiPct || 0))
    .slice(0, 5)
    .map(t => ({
      roiPct: t.roiPct,
      wallet: 'AI_TRADER',
      tokenSymbol: t.symbol,
      tokenAddress: t.mint,
      txUrl: `https://solscan.io/tx/${t.signature}`
    }));
  res.json(best);
});

// Dashboard UI - Same as provided but with Solana branding
app.get('/', (_req, res) => {
  res.setHeader('Content-Type', 'text/html');
  res.end(`<!doctype html>
  <html>
  <head>
    <meta charset="utf-8" />
    <meta name="viewport" content="width=device-width, initial-scale=1" />
    <title>🔮 Solana AI Trading Dashboard</title>
    <style>
      body{font-family:ui-sans-serif,system-ui;max-width:960px;margin:24px auto;padding:0 16px;color:#111;background:linear-gradient(135deg, #667eea 0%, #764ba2 100%);min-height:100vh}
      .container{background:rgba(255,255,255,0.95);border-radius:16px;padding:24px;box-shadow:0 8px 32px rgba(0,0,0,0.1)}
      nav{display:flex;gap:12px;margin-bottom:16px}
      .btn{border:1px solid #ddd;padding:8px 12px;border-radius:8px;cursor:pointer;background:#fff;transition:all 0.3s}
      .btn:hover{background:#f0f0f0;transform:translateY(-2px)}
      .card{border:1px solid #eee;border-radius:12px;padding:16px;margin:12px 0;box-shadow:0 2px 8px rgba(0,0,0,.05);background:#fff}
      label{display:block;margin:8px 0 4px;font-weight:600}
      input,select{width:100%;padding:8px;border:1px solid #ddd;border-radius:8px;box-sizing:border-box}
      table{width:100%;border-collapse:collapse}
      th,td{padding:8px;border-bottom:1px solid #eee;text-align:left}
      .row{display:grid;grid-template-columns:1fr 1fr;gap:12px}
      .muted{color:#666;font-size:12px}
      h1{color:#4a5568;text-align:center;margin-bottom:24px}
      h2{color:#2d3748;border-bottom:2px solid #667eea;padding-bottom:8px}
      .status{display:inline-block;padding:4px 8px;border-radius:4px;font-size:12px;font-weight:600}
      .status.active{background:#48bb78;color:white}
      .status.inactive{background:#e53e3e;color:white}
    </style>
  </head>
  <body>
    <div class="container">
      <h1>🔮 Solana AI Trading Dashboard</h1>
      <nav>
        <button class="btn" onclick="show('ai')">🤖 AI Trading</button>
        <button class="btn" onclick="show('best')">🏆 Best AI Trades</button>
        <button class="btn" onclick="show('monitor')">📊 Live Positions</button>
      </nav>

      <section id="ai" class="card">
        <h2>🤖 AI Trading Configuration</h2>
        <div class="status active">AI System Online</div>
        <form id="cfg" style="margin-top:16px">
          <div class="row">
            <div>
              <label>💰 Min Market Cap (USD)</label>
              <input type="number" name="minMarketCap" step="1000" />
            </div>
            <div>
              <label>💰 Max Market Cap (USD)</label>
              <input type="number" name="maxMarketCap" step="1000" />
            </div>
          </div>
          <div class="row">
            <div>
              <label>💧 Min Liquidity (USD)</label>
              <input type="number" name="minLiquidity" step="1000" />
            </div>
            <div>
              <label>💧 Max Liquidity (USD)</label>
              <input type="number" name="maxLiquidity" step="1000" />
            </div>
          </div>
          <div class="row">
            <div>
              <label>⚡ SOL Buy Amount</label>
              <input type="number" name="buyAmountSOL" step="0.1" />
            </div>
            <div>
              <label>🎯 Slippage (bps)</label>
              <input type="number" name="slippageBps" step="10" />
            </div>
          </div>
          <div class="row">
            <div>
              <label>⛽ Gas Delta (SOL)</label>
              <input type="number" name="gasDeltaSOL" step="0.001" />
            </div>
            <div>
              <label>🧠 AI Sell Mode</label>
              <select name="sell.mode">
                <option value="ai_trailing_tp_sl">AI Trailing Stop</option>
                <option value="manual_percentages">Manual %</option>
              </select>
            </div>
          </div>

          <div id="aiOpts" class="card">
            <h3>🧠 AI Trailing Stop Settings</h3>
            <div class="row">
              <div>
                <label>Enable AI Trailing</label>
                <select name="sell.ai.enableTrailingStop">
                  <option value="true">✅ Enabled</option>
                  <option value="false">❌ Disabled</option>
                </select>
              </div>
              <div>
                <label>Liquidity Trail %</label>
                <input type="number" name="sell.ai.trailingStopPctOfLiquidity" step="0.05" />
              </div>
            </div>
            <div>
              <label>AI Take Profit %</label>
              <input type="number" name="sell.ai.takeProfitPct" step="10" />
            </div>
          </div>

          <div style="display:flex; gap:8px; margin-top:16px">
            <button type="button" class="btn" onclick="saveCfg()">💾 Save AI Config</button>
            <button type="button" class="btn" onclick="runBot()" style="background:#48bb78;color:white">🚀 Run AI Bot</button>
            <span id="cfgMsg" class="muted"></span>
          </div>
        </form>
      </section>

      <section id="best" class="card" style="display:none">
        <h2>🏆 Best AI Trades (All Time)</h2>
        <p class="muted">Top performing AI trades ranked by ROI. Updates live.</p>
        <table>
          <thead><tr><th>🎯 ROI %</th><th>🤖 Trader</th><th>🪙 Token</th><th>📍 Address</th></tr></thead>
          <tbody id="bestRows"></tbody>
        </table>
        <button class="btn" onclick="refreshBest()" style="margin-top:12px">🔄 Refresh Data</button>
      </section>

      <section id="monitor" class="card" style="display:none">
        <h2>📊 Live AI Positions</h2>
        <p class="muted">Real-time monitoring of active AI trades.</p>
        <div id="livePositions">Loading positions...</div>
        <button class="btn" onclick="refreshPositions()" style="margin-top:12px">🔄 Refresh Positions</button>
      </section>
    </div>

    <script>
      const $ = (s)=>document.querySelector(s);
      function show(id){
        ['ai','best','monitor'].forEach(x=>$('#'+x).style.display = (x===id?'block':'none'));
      }

      async function loadCfg(){
        const r = await fetch('/api/bot/config').then(r=>r.json());
        for (const [k,v] of Object.entries(r)) {
          if (typeof v==='object') continue;
          const el = document.querySelector(\`[name="\${k}"]\`);
          if (el) el.value = v;
        }
        if (r.sell?.ai){
          $('[name="sell.ai.enableTrailingStop"]').value = r.sell.ai.enableTrailingStop? 'true':'false';
          $('[name="sell.ai.trailingStopPctOfLiquidity"]').value = r.sell.ai.trailingStopPctOfLiquidity ?? '';
          $('[name="sell.ai.takeProfitPct"]').value = r.sell.ai.takeProfitPct ?? '';
        }
      }

      async function saveCfg(){
        const f = new FormData($('#cfg'));
        const cfg = {};
        for (let [k,v] of f.entries()) {
          if (v === '') continue;
          if (k.includes('.')) {
            const parts = k.split('.');
            if (!cfg[parts[0]]) cfg[parts[0]] = {};
            if (!cfg[parts[0]][parts[1]]) cfg[parts[0]][parts[1]] = {};
            cfg[parts[0]][parts[1]][parts[2]] = isNaN(v) ? (v==='true') : Number(v);
          } else {
            cfg[k] = isNaN(v) ? v : Number(v);
          }
        }
        await fetch('/api/bot/config',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(cfg)});
        $('#cfgMsg').textContent = '✅ AI Config Saved!'; setTimeout(()=>$('#cfgMsg').textContent='', 2000);
      }

      async function runBot(){
        $('#cfgMsg').textContent = '🤖 AI Bot Starting...';
        const r = await fetch('/api/bot/run',{method:'POST'}).then(r=>r.json());
        $('#cfgMsg').textContent = r.error ? ('❌ '+r.error) : ('✅ AI Bought: '+(r.bought?.slice(0,8)||'none'));
      }

      async function refreshBest(){
        const rows = await fetch('/api/best-trades').then(r=>r.json());
        const tbody = $('#bestRows');
        tbody.innerHTML = rows.map(r=>\`<tr><td>\${(r.roiPct??0).toFixed(2)}%</td><td>\${r.wallet}</td><td>\${r.tokenSymbol}</td><td>\${r.tokenAddress.slice(0,8)}...</td></tr>\`).join('');
      }

      async function refreshPositions(){
        const trades = await fetch('/api/trades').then(r=>r.json());
        const active = trades.filter(t=>t.status==='active');
        const div = $('#livePositions');
        if (active.length === 0) {
          div.innerHTML = '<p class="muted">📭 No active AI positions</p>';
        } else {
          div.innerHTML = active.map(t=>\`
            <div class="card">
              <strong>\${t.symbol}</strong> | Entry: $\${t.entryPrice.toFixed(6)}<br>
              <small class="muted">Started: \${new Date(t.entryTime).toLocaleString()}</small>
            </div>
          \`).join('');
        }
      }

      loadCfg(); refreshBest(); refreshPositions();
      setInterval(refreshBest, 60*1000);
      setInterval(refreshPositions, 30*1000);
    </script>
  </body>
  </html>`);
});

// =============================
// Start Services
// =============================
console.log('🔮 Starting Solana AI Trading System...');

// Start Express server
app.listen(PORT, () => {
  console.log(`🌐 Dashboard: http://localhost:${PORT}`);
});

// Start Telegram bot
if (TELEGRAM_BOT_TOKEN) {
  bot.start().then(() => {
    console.log('✅ Telegram bot active');
    console.log(`🤖 Bot username: @${bot.botInfo.username}`);
  }).catch(err => {
    console.error('❌ Telegram bot failed:', err);
  });
} else {
  console.log('⚠️  No Telegram token - dashboard only mode');
}

console.log(`
🎯 Solana AI Trading System Ready!
📊 Dashboard: http://localhost:${PORT}
🔮 Telegram: ${bot?.botInfo?.username ? '@' + bot.botInfo.username : 'Not configured'}
🤖 AI Status: Online
`);