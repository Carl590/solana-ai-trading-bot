from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
from ..services.birdeye import top_roi
from ..ui.keyboards import back_kb

async def render_best_trades():
    """Render the best trades section with detailed ROI data"""
    items = await top_roi(limit=5)
    
    lines = [
        "*🏆 Best Trades (24h ROI)*\n",
        "_Top performing tokens based on 24h returns_\n\n"
    ]
    
    kb_rows = []
    
    if not items:
        lines.append("⚠️ No trading data available at the moment.\n")
        lines.append("Please try again later.\n")
    else:
        for i, token in enumerate(items, 1):
            # Format the token information
            symbol = token.get('symbol', 'Unknown')
            roi = token.get('roi', 0)
            address = token.get('address', '')
            mcap = token.get('mcap', 'N/A')
            volume = token.get('volume', 'N/A')
            
            # Truncate address for display (show first 8 and last 4 chars)
            if len(address) > 12:
                display_address = f"{address[:8]}...{address[-4:]}"
            else:
                display_address = address
            
            # ROI color indicator
            roi_indicator = "🟢" if roi > 0 else "🔴" if roi < 0 else "🟡"
            
            lines.append(f"{i}. {roi_indicator} *{symbol}* — ROI: *+{roi}%*\n")
            lines.append(f"   📍 `{display_address}`\n")
            lines.append(f"   💰 MC: {mcap} | Vol: {volume}\n\n")
            
            # Add button for each token
            kb_rows.append([InlineKeyboardButton(
                text=f"📊 View {symbol} on Birdeye", 
                url=token['link']
            )])
    
    # Add refresh and back buttons
    kb_rows.extend([
        [InlineKeyboardButton(text='🔄 Refresh Data', callback_data='REFRESH_BEST')],
        [InlineKeyboardButton(text='⬅️ Back to Main Menu', callback_data='BACK_MAIN')]
    ])
    
    text = "".join(lines)
    kb = InlineKeyboardMarkup(inline_keyboard=kb_rows)
    
    return text, kb