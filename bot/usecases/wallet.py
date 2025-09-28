from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
from ..services.wallets import request_import

async def prompt_wallet_import(user_id:int):
    text = "*Wallet Setup*\n\nSend `name|secret_key` to import."
    kb = InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text='⬅️ Back', callback_data='BACK_MAIN')]])
    return text, kb