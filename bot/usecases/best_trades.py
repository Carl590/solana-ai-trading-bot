from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
from ..services.birdeye import top_roi
from ..ui.keyboards import back_kb

async def render_best_trades():
    items = await top_roi(limit=5)
    lines = ["*Best Trades (Birdeye)*\n"]
    kb_rows = []
    for t in items:
        lines.append(f"• {t['symbol']} — ROI: {t['roi']}% — MC: {t['mcap']}\n")
        kb_rows.append([InlineKeyboardButton(text=f"Open {t['symbol']} on Birdeye", url=t['link'])])
    text = "".join(lines)
    kb = InlineKeyboardMarkup(inline_keyboard=kb_rows + [[InlineKeyboardButton(text='⬅️ Back', callback_data='BACK_MAIN')]])
    return text, kb