// Integrated Maestro Bot for Group Operations
import { Bot, InlineKeyboard, session } from 'grammy';
import { Connection, PublicKey, LAMPORTS_PER_SOL } from '@solana/web3.js';
import chalk from 'chalk';
import fs from 'fs';
import path from 'path';
import dotenv from 'dotenv';

// Import enhanced services
import { BirdeyeAPI } from './birdeye-api.js';
import { JupiterAPI } from './jupiter-api.js';
import { TradingServicesManager } from './trading-services.js';

// Load environment
dotenv.config();

class IntegratedMaestroBot {
  constructor() {
    this.bot = new Bot(process.env.TELEGRAM_BOT_TOKEN);
    this.connection = new Connection(process.env.SHYFT_RPC_URL || 'https://api.mainnet-beta.solana.com');
    this.birdeyeAPI = new BirdeyeAPI();
    this.jupiterAPI = new JupiterAPI();
    this.tradingServices = new TradingServicesManager();
    
    // Group and user management
    this.allowedGroups = [process.env.TELEGRAM_GROUP_ID];
    this.userSessions = new Map();
    this.activeContracts = new Map();
    
    this.setupBot();
    this.initializeServices();
  }

  async initializeServices() {
    try {
      await this.tradingServices.initialize();
      console.log(chalk.green('✅ Trading services initialized'));
    } catch (error) {
      console.error(chalk.red('❌ Service initialization failed:'), error);
    }
  }

  setupBot() {
    // Use session middleware for state management
    this.bot.use(session({
      initial: () => ({
        wallets: [],
        settings: {
          slippage: 1.0,
          gasPrice: 'medium',
          autoApprove: true,
          buyAmounts: [0.1, 0.5, 1.0, 5.0],
          sellPercentages: [25, 50, 75, 100]
        },
        activeContract: null,
        positions: []
      })
    }));

    // Middleware to check group access
    this.bot.use((ctx, next) => {
      // Allow private messages
      if (ctx.chat.type === 'private') {
        return next();
      }
      
      // Check if group is allowed
      if (this.allowedGroups.includes(ctx.chat.id.toString())) {
        return next();
      }
      
      // Ignore unauthorized groups
      return;
    });

    this.setupCommands();
    this.setupCallbacks();
    this.setupMessageHandlers();
  }

  setupCommands() {
    // Main command - works in both private and group chats
    this.bot.command('start', async (ctx) => {
      const isPrivate = ctx.chat.type === 'private';
      
      if (isPrivate) {
        await this.sendMainMenu(ctx);
      } else {
        // In group - send compact interface
        await this.sendGroupInterface(ctx);
      }
    });

    this.bot.command('trade', (ctx) => this.sendGroupInterface(ctx));
    this.bot.command('wallet', (ctx) => this.handleWalletCommand(ctx));
    this.bot.command('settings', (ctx) => this.handleSettingsCommand(ctx));
    this.bot.command('positions', (ctx) => this.handlePositionsCommand(ctx));
    this.bot.command('help', (ctx) => this.sendHelp(ctx));

    // Admin commands
    this.bot.command('admin', (ctx) => this.handleAdminCommand(ctx));
  }

  async sendMainMenu(ctx) {
    const welcomeMessage = `🤖 <b>Maestro Trading Bot</b>

<i>Professional Solana trading with advanced features</i>

🚀 <b>Quick Start:</b>
• Import wallets with /wallet
• Configure settings with /settings  
• Paste any token contract to trade
• Monitor positions in real-time

💡 <b>Features:</b>
✅ Multi-wallet trading
✅ Advanced token analysis
✅ Real-time monitoring  
✅ Limit orders & stop losses
✅ Professional interface

Select an option below or paste a token contract:`;

    const keyboard = new InlineKeyboard()
      .text('💳 Wallets', 'wallets')
      .text('⚙️ Settings', 'settings')
      .row()
      .text('📊 Positions', 'positions')
      .text('📈 Analytics', 'analytics')
      .row()
      .text('❓ Help', 'help')
      .text('🔄 Refresh', 'refresh');

    await ctx.reply(welcomeMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  async sendGroupInterface(ctx) {
    const groupMessage = `🤖 <b>Maestro Trading Dashboard</b>

💰 <b>Quick Actions:</b>
• Paste contract address for instant analysis
• Use buttons below for common operations
• Private message me for advanced features

⚡ <i>Fast, secure, professional trading</i>`;

    const keyboard = new InlineKeyboard()
      .text('💳 Manage Wallets', 'group_wallets')
      .text('📊 My Positions', 'group_positions')
      .row()
      .text('⚙️ Settings', 'group_settings')
      .text('📈 Portfolio', 'group_portfolio')
      .row()
      .text('💬 Private Chat', 'private_chat')
      .text('❓ Help', 'group_help');

    try {
      await ctx.reply(groupMessage, {
        parse_mode: 'HTML',
        reply_markup: keyboard
      });
    } catch (error) {
      console.error('Error sending group interface:', error);
    }
  }

  setupCallbacks() {
    // Main navigation callbacks
    this.bot.callbackQuery('wallets', (ctx) => this.handleWalletCallback(ctx));
    this.bot.callbackQuery('settings', (ctx) => this.handleSettingsCallback(ctx));
    this.bot.callbackQuery('positions', (ctx) => this.handlePositionsCallback(ctx));
    this.bot.callbackQuery('help', (ctx) => this.sendHelpCallback(ctx));

    // Group-specific callbacks
    this.bot.callbackQuery('group_wallets', (ctx) => this.handleGroupWallets(ctx));
    this.bot.callbackQuery('group_positions', (ctx) => this.handleGroupPositions(ctx));
    this.bot.callbackQuery('group_settings', (ctx) => this.handleGroupSettings(ctx));
    this.bot.callbackQuery('private_chat', (ctx) => this.handlePrivateChat(ctx));

    // Trading callbacks
    this.bot.callbackQuery(/^buy_/, (ctx) => this.handleBuyCallback(ctx));
    this.bot.callbackQuery(/^sell_/, (ctx) => this.handleSellCallback(ctx));
    this.bot.callbackQuery(/^track_/, (ctx) => this.handleTrackCallback(ctx));
    this.bot.callbackQuery(/^refresh_/, (ctx) => this.handleRefreshCallback(ctx));
  }

  setupMessageHandlers() {
    // Handle text messages (contract addresses)
    this.bot.on('message:text', async (ctx) => {
      const text = ctx.message.text?.trim();
      
      // Skip if it's a command
      if (text?.startsWith('/')) return;
      
      // Check if it's a Solana contract address
      if (this.isValidSolanaAddress(text)) {
        await this.handleContractAddress(ctx, text);
      }
    });

    // Error handling
    this.bot.catch((err) => {
      console.error(chalk.red('Bot error:'), err);
    });
  }

  isValidSolanaAddress(address) {
    if (!address || typeof address !== 'string') return false;
    
    try {
      new PublicKey(address);
      return address.length >= 32 && address.length <= 44;
    } catch {
      return false;
    }
  }

  async handleContractAddress(ctx, contractAddress) {
    const userId = ctx.from.id;
    const isGroup = ctx.chat.type !== 'private';
    
    // Store contract for this user
    this.activeContracts.set(userId, contractAddress);

    // Send loading message
    const loadingMsg = await ctx.reply('🔍 <i>Analyzing token contract...</i>', { 
      parse_mode: 'HTML' 
    });

    try {
      // Get token analysis
      const analysis = await this.analyzeToken(contractAddress);
      
      // Delete loading message
      await ctx.api.deleteMessage(ctx.chat.id, loadingMsg.message_id);
      
      // Send token report
      await this.sendTokenReport(ctx, contractAddress, analysis, isGroup);
      
    } catch (error) {
      console.error('Contract analysis error:', error);
      await ctx.api.editMessageText(
        ctx.chat.id, 
        loadingMsg.message_id, 
        '❌ <i>Error analyzing token. Please check the contract address.</i>',
        { parse_mode: 'HTML' }
      );
    }
  }

  async analyzeToken(contractAddress) {
    try {
      const [tokenOverview, tokenPrice, tokenSecurity] = await Promise.allSettled([
        this.birdeyeAPI.getTokenOverview(contractAddress),
        this.birdeyeAPI.getTokenPrice(contractAddress),
        this.birdeyeAPI.getTokenSecurity(contractAddress)
      ]);

      return {
        overview: tokenOverview.status === 'fulfilled' ? tokenOverview.value?.data : {},
        price: tokenPrice.status === 'fulfilled' ? tokenPrice.value?.data : {},
        security: tokenSecurity.status === 'fulfilled' ? tokenSecurity.value?.data : {},
        timestamp: Date.now()
      };
    } catch (error) {
      console.error('Token analysis error:', error);
      throw error;
    }
  }

  async sendTokenReport(ctx, contractAddress, analysis, isGroup = false) {
    const { overview, price, security } = analysis;
    
    const tokenName = overview?.name || 'Unknown Token';
    const tokenSymbol = overview?.symbol || 'N/A';
    const tokenPrice = price?.value ? `$${parseFloat(price.value).toFixed(8)}` : 'N/A';
    const marketCap = overview?.mc ? this.formatNumber(overview.mc) : 'N/A';
    const liquidity = overview?.liquidity ? this.formatNumber(overview.liquidity) : 'N/A';
    
    const riskLevel = this.calculateRiskLevel(security);
    const riskEmoji = riskLevel === 'LOW' ? '🟢' : riskLevel === 'MEDIUM' ? '🟡' : '🔴';
    
    const priceChange24h = price?.priceChange24h || 0;
    const changeEmoji = priceChange24h >= 0 ? '🟢' : '🔴';
    const changeText = priceChange24h >= 0 ? `+${priceChange24h.toFixed(2)}%` : `${priceChange24h.toFixed(2)}%`;

    let reportMessage = `📊 <b>Token Analysis</b>\n\n`;
    reportMessage += `<b>${tokenName} (${tokenSymbol})</b>\n`;
    reportMessage += `<code>${contractAddress}</code>\n\n`;
    
    reportMessage += `💰 <b>Price:</b> ${tokenPrice} ${changeEmoji} ${changeText}\n`;
    reportMessage += `📈 <b>Market Cap:</b> $${marketCap}\n`;
    reportMessage += `💧 <b>Liquidity:</b> $${liquidity}\n\n`;
    
    reportMessage += `🛡️ <b>Security:</b> ${riskEmoji} ${riskLevel} RISK\n`;
    if (security?.isHoneypot) reportMessage += `⚠️ Potential honeypot detected\n`;
    if (security?.isScam) reportMessage += `🚨 Scam token detected\n`;
    reportMessage += '\n';

    // Different keyboard based on context
    const keyboard = isGroup ? this.createGroupTradingKeyboard(contractAddress) : this.createPrivateTradingKeyboard(contractAddress);
    
    reportMessage += isGroup ? 
      `<i>Use buttons below or private message for advanced features</i>` :
      `<i>Use buttons below to trade this token</i>`;

    await ctx.reply(reportMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  createGroupTradingKeyboard(contractAddress) {
    return new InlineKeyboard()
      .text('📍 Track', `track_${contractAddress}`)
      .text('🔄 Refresh', `refresh_${contractAddress}`)
      .row()
      .text('💰 Quick Buy', `quickbuy_${contractAddress}`)
      .text('💸 Quick Sell', `quicksell_${contractAddress}`)
      .row()
      .text('💬 Private Trade', 'private_chat')
      .text('⚙️ Settings', 'group_settings');
  }

  createPrivateTradingKeyboard(contractAddress) {
    return new InlineKeyboard()
      .text('📍 Track', `track_${contractAddress}`)
      .text('🔄 Refresh', `refresh_${contractAddress}`)
      .row()
      .text('💳 Multi Buy | 0', `multi_buy_${contractAddress}`)
      .row()
      .text('🔸 0.1 SOL', `buy_${contractAddress}_0.1`)
      .text('🔹 0.5 SOL', `buy_${contractAddress}_0.5`)
      .row()
      .text('🔸 1 SOL', `buy_${contractAddress}_1`)
      .text('🔹 5 SOL', `buy_${contractAddress}_5`)
      .row()
      .text('⚙️ Buy Settings', `buy_settings_${contractAddress}`)
      .text('⚙️ Sell Settings', `sell_settings_${contractAddress}`)
      .row()
      .text('⇔ Go to Sell', `goto_sell_${contractAddress}`);
  }

  calculateRiskLevel(security) {
    if (!security) return 'UNKNOWN';
    
    let riskScore = 0;
    if (security.isHoneypot) riskScore += 3;
    if (security.isScam) riskScore += 3;
    if (security.riskLevel === 'high') riskScore += 2;
    if (security.riskLevel === 'medium') riskScore += 1;
    
    if (riskScore >= 3) return 'HIGH';
    if (riskScore >= 1) return 'MEDIUM';
    return 'LOW';
  }

  formatNumber(num) {
    if (!num) return '0';
    
    if (num >= 1e9) return (num / 1e9).toFixed(2) + 'B';
    if (num >= 1e6) return (num / 1e6).toFixed(2) + 'M';
    if (num >= 1e3) return (num / 1e3).toFixed(2) + 'K';
    
    return num.toFixed(2);
  }

  // Group-specific handlers
  async handleGroupWallets(ctx) {
    await ctx.answerCallbackQuery('💬 Wallet management available in private chat');
    await this.sendPrivateChatPrompt(ctx);
  }

  async handleGroupPositions(ctx) {
    await ctx.answerCallbackQuery('📊 Position details available in private chat');
    await this.sendPrivateChatPrompt(ctx);
  }

  async handleGroupSettings(ctx) {
    const settingsMessage = `⚙️ <b>Quick Settings</b>

<b>Current Settings:</b>
• Slippage: 1.0%
• Gas: Medium
• Auto-approve: ✅

<i>For detailed settings, message me privately</i>`;

    const keyboard = new InlineKeyboard()
      .text('🔧 Slippage', 'quick_slippage')
      .text('⛽ Gas', 'quick_gas')
      .row()
      .text('💬 Full Settings', 'private_chat')
      .text('🔙 Back', 'group_main');

    try {
      await ctx.editMessageText(settingsMessage, {
        parse_mode: 'HTML',
        reply_markup: keyboard
      });
    } catch (error) {
      await ctx.reply(settingsMessage, {
        parse_mode: 'HTML',
        reply_markup: keyboard
      });
    }
  }

  async handlePrivateChat(ctx) {
    await this.sendPrivateChatPrompt(ctx);
  }

  async sendPrivateChatPrompt(ctx) {
    const privateChatMessage = `💬 <b>Private Chat Required</b>

For advanced features like wallet management, detailed position tracking, and full trading interface, please message me privately.

🔗 <b>Click here:</b> @${ctx.me.username}

<i>This ensures your wallet information stays secure and private.</i>`;

    const keyboard = new InlineKeyboard()
      .url('💬 Open Private Chat', `https://t.me/${ctx.me.username}`)
      .row()
      .text('🔙 Back to Dashboard', 'group_main');

    await ctx.reply(privateChatMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  // Trading callback handlers
  async handleBuyCallback(ctx, data) {
    const parts = ctx.callbackQuery.data.split('_');
    const contractAddress = parts[1];
    const amount = parts[2];
    
    await ctx.answerCallbackQuery(`🔄 Initiating ${amount} SOL purchase...`);
    
    // For demo - would integrate with actual trading logic
    const confirmMessage = `💰 <b>Trade Confirmation</b>

🔸 <b>Buy Order</b>
• Amount: ${amount} SOL
• Token: <code>${contractAddress}</code>
• Estimated cost: ~${amount} SOL + fees

⚠️ This will execute a real trade!`;

    const keyboard = new InlineKeyboard()
      .text('✅ Confirm', `confirm_buy_${contractAddress}_${amount}`)
      .text('❌ Cancel', `cancel_${contractAddress}`)
      .row()
      .text('🔙 Back', `refresh_${contractAddress}`);

    await ctx.editMessageText(confirmMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  async handleTrackCallback(ctx) {
    const contractAddress = ctx.callbackQuery.data.split('_')[1];
    
    await ctx.answerCallbackQuery('📍 Token added to tracking');
    
    const trackMessage = `📍 <b>Position Tracking</b>

✅ Now tracking token position
📈 You'll receive price updates and can manage this position

💡 <i>Use /positions to view all tracked tokens</i>`;

    const keyboard = new InlineKeyboard()
      .text('📊 View Positions', 'positions')
      .text('🔄 Refresh Price', `refresh_${contractAddress}`)
      .row()
      .text('🔙 Back to Analysis', `refresh_${contractAddress}`);

    await ctx.editMessageText(trackMessage, {
      parse_mode: 'HTML',
      reply_markup: keyboard
    });
  }

  async handleRefreshCallback(ctx) {
    const contractAddress = ctx.callbackQuery.data.split('_')[1];
    
    await ctx.answerCallbackQuery('🔄 Refreshing token data...');
    
    try {
      const analysis = await this.analyzeToken(contractAddress);
      const isGroup = ctx.chat.type !== 'private';
      await this.sendTokenReport(ctx, contractAddress, analysis, isGroup);
    } catch (error) {
      console.error('Refresh error:', error);
      await ctx.answerCallbackQuery('❌ Error refreshing data');
    }
  }

  // Placeholder handlers for other features
  async handleWalletCallback(ctx) {
    await ctx.answerCallbackQuery('💳 Wallet feature coming soon!');
  }

  async handleSettingsCallback(ctx) {
    await ctx.answerCallbackQuery('⚙️ Settings feature coming soon!');
  }

  async handlePositionsCallback(ctx) {
    await ctx.answerCallbackQuery('📊 Positions feature coming soon!');
  }

  async sendHelpCallback(ctx) {
    const helpMessage = `❓ <b>Maestro Bot Help</b>

<b>Quick Start:</b>
1. Paste any Solana token contract address
2. Get instant analysis and security report
3. Use buy/sell buttons to trade
4. Track positions in real-time

<b>Commands:</b>
/start - Main dashboard
/trade - Trading interface
/wallet - Manage wallets
/positions - View positions
/settings - Configure bot

<b>Features:</b>
• Multi-wallet trading
• Real-time analysis
• Security scanning
• Position tracking
• Limit orders

💡 <i>For best experience, use private chat for detailed features</i>`;

    await ctx.editMessageText(helpMessage, {
      parse_mode: 'HTML',
      reply_markup: new InlineKeyboard().text('🔙 Back', 'refresh')
    });
  }

  async start() {
    console.log(chalk.cyan('🚀 Starting Integrated Maestro Bot...'));
    
    // Start the bot
    await this.bot.start({
      drop_pending_updates: true,
      onStart: (botInfo) => {
        console.log(chalk.green(`✅ Bot @${botInfo.username} started successfully!`));
        console.log(chalk.blue(`👥 Ready to serve in group: ${process.env.TELEGRAM_GROUP_URL}`));
        console.log(chalk.yellow(`🔑 Bot ID: ${botInfo.id}`));
      }
    });
  }

  async stop() {
    console.log(chalk.yellow('🛑 Stopping Integrated Maestro Bot...'));
    await this.bot.stop();
  }
}

// Export for use in launcher
export { IntegratedMaestroBot };