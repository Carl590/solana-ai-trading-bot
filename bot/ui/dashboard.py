import os
from aiogram import Bot
from aiogram.utils.markdown import escape_md
from .keyboards import main_menu_kb

_DASHBOARD_TEXT = (
"*Solana AI Trading Bot*\n"
"Dashboard (Maestro-style).\n\n"
"Choose an option below."
)

async def ensure_dashboard_message(bot: Bot):
    chat_id = int(os.getenv('TELEGRAM_DASHBOARD_CHAT_ID'))
    # Persist/pin one message; store its ID in a simple file/db if necessary.
    # On startup: try to send a new dashboard if none exists.
    await bot.send_message(chat_id, _DASHBOARD_TEXT, reply_markup=main_menu_kb(), parse_mode='Markdown')