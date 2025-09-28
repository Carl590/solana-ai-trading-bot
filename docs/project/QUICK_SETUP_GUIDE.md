# 🚀 Quick Setup Guide for Telegram Group Bot

## ⚡ Get Your Maestro Bot Running in 5 Minutes

Your bot is pre-configured with:
- **Bot Token**: `8489141088:AAFDT0hKEpLOq_cBNs3m58qOx7ljyftTJfQ`
- **Group Link**: `https://t.me/+jFYIfZ3ecLM5MTcy`

### 📋 Step 1: Install Dependencies

```bash
# Navigate to the project folder
cd "/Users/carlsorensen/Documents/Trading Bots/solana-copy-sniper-mev-trading-bot-master"

# Install dependencies
npm install
```

### 📋 Step 2: Quick Setup Environment

```bash
# Copy environment template (already includes your bot token)
npm run setup

# The .env file will be created with your bot token already configured
```

### 📋 Step 3: Configure Required Settings

Edit the `.env` file and add:

```bash
# Your Solana wallet private key (REQUIRED for trading)
PRIVATE_KEY=your_wallet_private_key_here

# RPC endpoint (REQUIRED - get free key from Shyft)
SHYFT_RPC_URL=https://rpc.shyft.to?api_key=YOUR_API_KEY

# Birdeye API (REQUIRED for token analysis)
BIRDEYE_API_KEY=your_birdeye_api_key_here
```

### 📋 Step 4: Test Your Bot

```bash
# Test if bot is working
npm run test-bot
```

### 📋 Step 5: Start the Group Bot

```bash
# Start the bot for your group
npm run group
```

### 📋 Step 6: Activate in Telegram

1. **Go to your Telegram group**: https://t.me/+jFYIfZ3ecLM5MTcy
2. **Send**: `/start`
3. **Test by pasting any Solana token contract** (e.g., `DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263`)

## 🎯 What You'll See in the Group

### Main Dashboard (`/start` command):
```
🤖 Maestro Trading Dashboard

💰 Quick Actions:
• Paste contract address for instant analysis
• Use buttons below for common operations  
• Private message me for advanced features

⚡ Fast, secure, professional trading

[💳 Manage Wallets] [📊 My Positions]
[⚙️ Settings] [📈 Portfolio]
[💬 Private Chat] [❓ Help]
```

### Token Analysis (paste any contract):
```
📊 Token Analysis

BONK (BONK)
DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263

💰 Price: $0.00001234 🟢 +15.6%
📈 Market Cap: $156.7M  
💧 Liquidity: $2.1M

🛡️ Security: 🟢 LOW RISK

[📍 Track] [🔄 Refresh]
[💰 Quick Buy] [💸 Quick Sell]
[💬 Private Trade] [⚙️ Settings]
```

## 🔧 Troubleshooting

### Bot Not Responding?

1. **Check if bot is added to group**:
   - The bot must be added to your Telegram group
   - Bot username will be shown when you start it

2. **Verify bot token**:
   ```bash
   npm run validate
   ```

3. **Test bot permissions**:
   ```bash
   npm run test-bot
   ```

### Missing API Keys?

Get free API keys:
- **Shyft RPC**: https://shyft.to (free tier available)
- **Birdeye API**: https://birdeye.so (sign up for API access)

### Environment Issues?

```bash
# Check your .env file exists
ls -la .env

# Verify configuration
npm run validate
```

## 🎮 Using the Bot

### In Group Chat:
- **Paste token contracts** → Get instant analysis
- **Use `/start`** → Show main dashboard  
- **Use `/trade`** → Quick trading interface
- **Button navigation** → Interactive menus

### Private Chat (for advanced features):
- **Wallet management** → Import/generate wallets
- **Position tracking** → Detailed P&L analysis
- **Advanced trading** → Multi-wallet operations
- **Settings** → Configure slippage, gas, etc.

### Quick Commands:
- `/start` - Main dashboard
- `/trade` - Trading interface  
- `/wallet` - Wallet management
- `/positions` - View positions
- `/settings` - Bot configuration
- `/help` - Show help

## 🚀 Ready to Trade!

Once your bot is running:

1. **Paste a token contract** in the group
2. **Get instant analysis** with security report
3. **Use buy/sell buttons** for quick trades
4. **Track positions** in real-time
5. **Message bot privately** for advanced features

Your Maestro-style trading bot is now ready to provide professional trading services in your Telegram group! 🎉

---

## 📞 Need Help?

Run these diagnostic commands:

```bash
# Test everything
npm run test-bot

# Validate configuration  
npm run validate

# Check bot status
npm run group validate
```

If issues persist, check the console output for specific error messages and ensure all required environment variables are properly configured.