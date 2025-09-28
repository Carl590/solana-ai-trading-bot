# 🤖 Maestro Solana Trading Bot

A professional Telegram trading bot that replicates the functionality and interface of the popular Maestro Bot, specifically designed for Solana trading with advanced multi-wallet support, real-time token analysis, and comprehensive trading features.

## 📋 Table of Contents

- [Features](#-features)
- [Quick Start](#-quick-start)
- [Configuration](#-configuration)
- [Bot Commands](#-bot-commands)
- [Trading Interface](#-trading-interface)
- [Multi-Wallet Support](#-multi-wallet-support)
- [Security Features](#-security-features)
- [API Integration](#-api-integration)
- [Troubleshooting](#-troubleshooting)

## 🎯 Features

### Core Functionality
- **🤖 Maestro-Style Interface**: Professional Telegram bot interface with inline keyboards and real-time updates
- **💰 Multi-Wallet Trading**: Manage and trade from multiple wallets simultaneously
- **📊 Advanced Token Analysis**: Comprehensive token security scanning and risk assessment
- **⚡ Real-Time Price Monitoring**: Live price updates and portfolio tracking
- **🎯 Limit Orders**: Set buy and sell limit orders with automatic execution
- **📈 Portfolio Management**: Track positions, P&L, and trading statistics
- **🔄 Auto-Approve**: Automatic token approvals for faster trading
- **⚙️ Professional Settings**: Configurable slippage, gas prices, and trading parameters

### Trading Features
- **Quick Buy/Sell**: One-click trading with predefined amounts
- **Multi-Buy/Multi-Sell**: Execute trades across multiple wallets
- **Position Tracking**: Real-time position monitoring and updates
- **Risk Management**: Built-in risk assessment and position sizing
- **Stop Losses**: Automated stop loss execution
- **Take Profits**: Configurable profit-taking strategies

### Security & Analysis
- **🛡️ Token Security Scanning**: Honeypot detection and scam analysis
- **📊 Liquidity Analysis**: Real-time liquidity and market cap monitoring
- **⚠️ Risk Assessment**: Comprehensive risk scoring system
- **🔍 Contract Verification**: Automatic contract analysis and reporting

## 🚀 Quick Start

### 1. Installation

```bash
# Clone the repository
git clone <repository-url>
cd maestro-solana-trading-bot

# Install dependencies
npm install

# Copy environment template
cp env.template .env
```

### 2. Configuration

Edit the `.env` file with your configuration:

```bash
# Required: Telegram Bot Token (provided)
TELEGRAM_BOT_TOKEN=8489141088:AAFDT0hKEpLOq_cBNs3m58qOx7ljyftTJfQ

# Required: Your Solana wallet private key
PRIVATE_KEY=your_wallet_private_key_here

# Required: RPC endpoints
SHYFT_RPC_URL=https://rpc.shyft.to?api_key=your_api_key

# Required: API keys
BIRDEYE_API_KEY=your_birdeye_api_key
```

### 3. Start the Bot

```bash
# Start the Maestro bot
npm start

# Or use the direct launcher
node maestro-launcher.js
```

### 4. Connect to Telegram

1. Open Telegram and search for your bot
2. Send `/start` to initialize
3. Use the provided group link: https://t.me/+jFYIfZ3ecLM5MTcy

## ⚙️ Configuration

### Environment Variables

#### Telegram Configuration
```bash
TELEGRAM_BOT_TOKEN=8489141088:AAFDT0hKEpLOq_cBNs3m58qOx7ljyftTJfQ
TELEGRAM_GROUP_URL=https://t.me/+jFYIfZ3ecLM5MTcy
TELEGRAM_CHAT_ID=your_personal_chat_id
```

#### Trading Services
```bash
# RPC Configuration
SHYFT_RPC_URL=https://rpc.shyft.to?api_key=your_key
HELIUS_RPC_URL=https://mainnet.helius-rpc.com/?api-key=your_key

# API Keys
BIRDEYE_API_KEY=your_birdeye_key

# Trading Services
NOZOMI_URL=http://ewr1.nozomi.temporal.xyz/?c=4516a74a-ad06-4faf-9de4-10cce6e37f6b
ZERO_SLOT_URL=http://ny1.0slot.trade/?api-key=f5815cad762f468882f1b66cf0d905ff
ZERO_SLOT_HEALTH=https://ny1.0slot.trade/health
```

#### Maestro Bot Settings
```bash
MAESTRO_MODE=true
MAESTRO_MULTI_WALLET_LIMIT=10
MAESTRO_AUTO_APPROVE=true
MAESTRO_SLIPPAGE_DEFAULT=1.0
```

## 📱 Bot Commands

### Main Commands

| Command | Description |
|---------|-------------|
| `/start` | Show main menu and welcome message |
| `/help` | Display help and command list |
| `/wallet` | Wallet management interface |
| `/settings` | Configure trading settings |
| `/positions` | View your trading positions |
| `/chains` | Manage supported chains |

### Trading Commands

- **Paste Contract Address**: Paste any Solana token contract to get detailed analysis
- **Quick Buy**: Use predefined buy amounts (0.1, 0.5, 1, 5 SOL)
- **Quick Sell**: Sell by percentage (25%, 50%, 75%, 100%)
- **Multi-Wallet**: Trade from multiple wallets simultaneously

## 🎮 Trading Interface

### Token Report Interface

When you paste a token contract address, you'll receive:

```
📊 Token Report

BONK (BONK)
DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263

💰 Price: $0.00001234 🟢 +15.6%
📈 Market Cap: $156.7M
💧 Liquidity: $2.1M

🛡️ Security: 🟢 LOW RISK

[📍 Track] [🔄 Refresh]
[💳 Multi Buy | 0]
[🔸 Buy 0.1 SOL] [🔹 Buy 0.5 SOL]
[🔸 Buy 1 SOL] [🔹 Buy 5 SOL]
[⚙️ Buy Settings] [⚙️ Sell Settings]
[⇔ Go to Sell]
[🏠 Main Menu]
```

### Multi-Wallet Interface

Select which wallets to use for trading:
- **Multi Buy**: Choose wallets for buying
- **Multi Sell**: Choose wallets for selling  
- **Default Wallet Only**: Quick single wallet selection
- **Manual/Auto Toggle**: Enable wallets for manual or automatic trading

### Settings Interface

Configure your trading preferences:
- **Slippage Tolerance**: 0.5% - 10%
- **Gas Price**: Low, Medium, High, Custom
- **Buy Amounts**: Customizable SOL amounts
- **Sell Percentages**: Customizable sell percentages
- **Auto-Approve**: Enable/disable automatic approvals

## 💳 Multi-Wallet Support

### Wallet Management

#### Import Existing Wallet
```bash
# Support for multiple formats:
# Base58 private key
5K3Vx8...private_key...

# JSON array format
[123, 456, 789, ...]

# Seed phrase (12/24 words)
word1 word2 word3...
```

#### Generate New Wallet
- Automatically generates secure wallet
- Displays public key and private key
- Option to set as default wallet

#### Wallet Features
- **Default Wallet**: Primary wallet for single trades
- **Manual Enabled**: Wallets available for manual trading
- **Auto Trading**: Wallets for automated strategies
- **Balance Tracking**: Real-time SOL and token balances
- **Transaction History**: Complete trade history per wallet

## 🔒 Security Features

### Token Security Analysis
- **Honeypot Detection**: Identifies potentially malicious contracts
- **Scam Detection**: AI-powered scam token identification
- **Liquidity Analysis**: Real-time liquidity pool monitoring
- **Holder Analysis**: Token distribution and whale analysis
- **Contract Verification**: Source code verification status

### Risk Management
- **Position Sizing**: Automatic position size recommendations
- **Daily Loss Limits**: Configurable maximum daily losses
- **Trade Cooldowns**: Minimum time between trades
- **Slippage Protection**: Maximum slippage limits
- **Gas Optimization**: Dynamic gas price optimization

### Security Best Practices
- **Private Key Encryption**: All keys encrypted at rest
- **API Rate Limiting**: Prevents API abuse
- **Transaction Verification**: All transactions verified before execution
- **Backup Systems**: Multiple RPC endpoints and failover

## 🔌 API Integration

### Birdeye API
- **Token Prices**: Real-time price data
- **Token Security**: Security analysis and risk assessment  
- **Token Overview**: Market cap, liquidity, holder data
- **Price History**: Historical price and volume data

### Jupiter API  
- **Best Prices**: Aggregated prices from all DEXs
- **Swap Execution**: Optimized swap routing
- **Token Search**: Comprehensive token database
- **Price Impact**: Accurate price impact calculations

### Trading Services
- **ZeroSlot**: Ultra-fast transaction execution
- **Nozomi**: MEV protection and fast execution
- **NextBlock**: Alternative execution service
- **Automatic Failover**: Switches to backup services

## 📊 Portfolio Management

### Position Tracking
- **Real-Time Updates**: Live position values and P&L
- **Performance Metrics**: Win rate, average profit, total volume
- **Risk Analysis**: Position-level risk assessment
- **Historical Data**: Complete trading history

### Analytics Dashboard
- **Portfolio Overview**: Total portfolio value and allocation
- **Top Gainers/Losers**: Best and worst performing positions
- **Trading Statistics**: Comprehensive trading metrics
- **Profit/Loss Reports**: Detailed P&L analysis

### Limit Orders
- **Buy Limit Orders**: Set target buy prices
- **Sell Limit Orders**: Automated take profit levels
- **Stop Loss Orders**: Risk management stops
- **Order Management**: View, edit, cancel orders

## 🛠️ Advanced Features

### Maestro-Style Interface Elements
- **Interactive Keyboards**: Dynamic inline keyboards
- **Real-Time Updates**: Live message updates without refresh
- **Professional Design**: Clean, professional interface
- **Context-Aware Menus**: Smart menu adaptation
- **Quick Actions**: One-click common operations

### Automation Features
- **Auto-Approve**: Automatic token approvals
- **Auto-Sell**: Configurable auto-sell strategies  
- **Price Alerts**: Customizable price notifications
- **Position Monitoring**: Automatic position updates
- **Risk Alerts**: Automatic risk warnings

### Developer Features
- **API Integration**: Comprehensive API coverage
- **Extensible Architecture**: Easy to add new features
- **Configuration Management**: Centralized configuration
- **Logging System**: Comprehensive logging and monitoring
- **Testing Suite**: Automated testing and validation

## 🎯 Usage Examples

### Basic Trading Flow
1. **Start Bot**: Send `/start` to the bot
2. **Import Wallet**: Use `/wallet` to import your trading wallet
3. **Paste Contract**: Paste a Solana token contract address
4. **Analyze Token**: Review the comprehensive token report
5. **Execute Trade**: Use buy/sell buttons for trading
6. **Monitor Position**: Track your position in real-time

### Multi-Wallet Trading
1. **Add Wallets**: Import multiple wallets via `/wallet`
2. **Configure Selection**: Choose which wallets for manual trading
3. **Multi-Buy**: Select multiple wallets and buy simultaneously  
4. **Portfolio View**: Monitor all positions across wallets
5. **Multi-Sell**: Sell from selected wallets at once

### Advanced Strategies
1. **Limit Orders**: Set buy/sell limits for automated execution
2. **Stop Losses**: Configure stop losses for risk management
3. **Take Profits**: Set multiple take profit levels
4. **Portfolio Rebalancing**: Use multi-sell for rebalancing

## 🔧 Troubleshooting

### Common Issues

#### Bot Not Responding
- **Check Token**: Verify Telegram bot token is correct
- **Check Permissions**: Ensure bot has proper permissions in group
- **Restart Bot**: Try restarting the bot service

#### Trading Errors
- **Insufficient Balance**: Check wallet SOL balance
- **Slippage Too Low**: Increase slippage for volatile tokens
- **RPC Issues**: Check RPC endpoint connectivity
- **Private Key**: Verify private key format and validity

#### Connection Issues
- **API Keys**: Verify all API keys are valid and active
- **Network Issues**: Check internet connection stability
- **Rate Limits**: Ensure you're not hitting API rate limits

### Configuration Validation

```bash
# Validate configuration
npm run validate

# Test all services
npm run test

# Monitor endpoints
npm run monitor
```

### Debug Commands

```bash
# Start with debugging
DEBUG=true npm start

# Check logs
tail -f logs/maestro-bot.log

# Test individual components
node maestro-launcher.js test
```

## 📞 Support

### Getting Help
1. **Check Documentation**: Review this comprehensive guide
2. **Run Tests**: Use `npm run test` to diagnose issues
3. **Validate Config**: Use `npm run validate` to check configuration
4. **Check Logs**: Review log files for error details

### Group Integration
- **Telegram Group**: https://t.me/+jFYIfZ3ecLM5MTcy
- **Bot Token**: 8489141088:AAFDT0hKEpLOq_cBNs3m58qOx7ljyftTJfQ
- **Group Features**: Works in both private messages and groups

### Best Practices
- **Start Small**: Begin with small amounts to test functionality
- **Use Test Mode**: Enable paper trading for testing strategies
- **Regular Backups**: Keep backups of wallet private keys
- **Monitor Performance**: Regularly check bot performance metrics

---

## 📜 License

This project is licensed under the MIT License - see the LICENSE file for details.

## ⚠️ Disclaimer

This software is for educational and research purposes. Trading cryptocurrencies involves significant risk. Always:
- Do your own research (DYOR)
- Never invest more than you can afford to lose
- Use proper risk management
- Keep your private keys secure
- Test thoroughly before live trading

---

**🎉 Enjoy professional-grade Solana trading with your Maestro-style bot!**