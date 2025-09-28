# Best AI Trades Feature

## Overview
The "Best AI Trades" section shows the top 5 performing Solana tokens in the last 24 hours based on Return of Investment (ROI) using real-time data from the Birdeye API.

## Features

### 📊 Real-time Market Data
- **Source:** Birdeye API (professional market data provider)
- **Update Frequency:** Every 60 seconds automatically
- **Data Points:** Top 5 tokens by 24h price change percentage

### 🏆 Display Information
For each top performing token:
1. **Rank** (🥇🥈🥉4️⃣5️⃣)
2. **Symbol & Name** (e.g., BONK, dogwifhat)
3. **24h ROI** (percentage change)
4. **Current Price** (in USD)
5. **Market Cap** (formatted in K/M)
6. **24h Volume** (in millions USD)

### ⚡ Auto-refresh System
- **Automatic Updates:** Every 60 seconds
- **Manual Refresh:** Click "🔄 Refresh Now" button
- **Smart Cleanup:** Intervals cleared when leaving the section
- **Real-time Timestamps:** Shows last update time

### 🔄 Navigation
- **🔄 Refresh Now** - Instant manual refresh
- **⬅️ Back to Dashboard** - Return to main menu

## API Configuration

### Required Environment Variable
```bash
BIRDEYE_API_KEY=your_birdeye_api_key_here
```

### API Endpoint Used
```
GET https://public-api.birdeye.so/defi/v3/token/list
Parameters:
- sort_by: priceChange24hPercent
- sort_type: desc
- limit: 5
```

## Fallback System
If Birdeye API is unavailable:
- **Mock Data:** Shows sample high-performing tokens
- **Graceful Degradation:** Feature continues to work
- **Error Handling:** User-friendly error messages

## Benefits

### For Traders
- **Market Intelligence:** See what's performing best
- **Timing Insights:** Real-time price movements
- **Research Tool:** Discover trending tokens

### Technical Advantages
- **Professional Data:** Birdeye is a trusted market data provider
- **Low Latency:** Fast API responses
- **Comprehensive:** Full market coverage
- **Reliable:** Built-in fallback systems

## Usage Instructions

1. **Start Bot:** Send `/start` to the bot
2. **Access Feature:** Click "🏆 Best AI Trades" from dashboard
3. **View Data:** See top 5 performers with detailed metrics
4. **Auto-Updates:** Data refreshes every 60 seconds automatically
5. **Manual Refresh:** Use "🔄 Refresh Now" for instant updates
6. **Return:** Use "⬅️ Back to Dashboard" to return to main menu

## Example Display
```
🏆 Best AI Trades (24h ROI)

🥇 BONK (Bonk)
├ 24h ROI: +127.5%
├ Price: $0.00004500
├ MCap: $2.9M
└ Vol: $145.0M

🥈 WIF (dogwifhat)
├ 24h ROI: +89.2%
├ Price: $2.45000000
├ MCap: $1.9M
└ Vol: $98.0M

🔄 Last Update: 14:25:30
📊 Source: Birdeye API
⏰ Auto-refresh: Every 60 seconds
```

## Technical Implementation
- **Memory Efficient:** Cleans up intervals automatically
- **User Isolation:** Each chat has independent refresh intervals
- **Error Resilient:** Graceful error handling and recovery
- **Performance Optimized:** Efficient API usage and caching