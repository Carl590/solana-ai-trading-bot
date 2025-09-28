from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
from ..services.birdeye import top_roi_wallets
from ..ui.keyboards import back_kb

async def render_best_trades():
    """Render the best trades section with highest single trade ROI"""
    trades = await top_roi_wallets(limit=5)
    
    lines = [
        "*🏆 Best Trades (24h)*\n",
        "_Top 5 wallets with highest PnL from last 24 hours_\n\n"
    ]
    
    kb_rows = []
    
    if not trades:
        lines.append("⚠️ No trader data available at the moment.\n")
        lines.append("Please try again later.\n")
    else:
        for i, trade in enumerate(trades, 1):
            # Extract trade information from real Birdeye API data
            wallet_address = trade.get('wallet', '')
            initial_value = trade.get('initial_value', 0)
            final_value = trade.get('final_value', 0)
            pnl = trade.get('pnl', 0)
            trade_count = trade.get('trade_count', 0)
            
            # Truncate wallet address for display (show first 6 and last 4 chars)
            if len(wallet_address) > 10:
                display_wallet = f"{wallet_address[:6]}...{wallet_address[-4:]}"
            else:
                display_wallet = wallet_address
            
            # ROI color indicator based on PnL performance
            if pnl > 100000:
                roi_indicator = "🚀"  # Rocket for massive profits (>$100k)
            elif pnl > 50000:
                roi_indicator = "🔥"  # Fire for high profits (>$50k)
            elif pnl > 10000:
                roi_indicator = "🟢"  # Green for good profits (>$10k)
            else:
                roi_indicator = "🔶"  # Orange for moderate profits
            
            lines.append(f"{i}. {roi_indicator} **Wallet:** `{display_wallet}`\n")
            lines.append(f"   💰 **${initial_value:,.0f} → ${final_value:,.0f}**\n")
            lines.append(f"   📈 **PnL:** ${pnl:,.0f} | **Trades:** {trade_count}\n")
            lines.append(f"   ⏰ **Last 24h Performance**\n\n")
    
    # Add refresh and back buttons
    kb_rows.extend([
        [InlineKeyboardButton(text='🔄 Refresh Data', callback_data='REFRESH_BEST')],
        [InlineKeyboardButton(text='⬅️ Back to Main Menu', callback_data='BACK_MAIN')]
    ])
    
    text = "".join(lines)
    kb = InlineKeyboardMarkup(inline_keyboard=kb_rows)
    
    return text, kb