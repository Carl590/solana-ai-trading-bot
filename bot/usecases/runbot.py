from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
from ..services.store import get_user_settings, set_user_setting, get_user_flag, set_user_flag
from ..ui.keyboards import back_kb

async def get_run_state(user_id:int)->bool:
    return await get_user_flag(user_id, 'is_running')

async def toggle_run(user_id:int):
    cur = await get_user_flag(user_id, 'is_running')
    await set_user_flag(user_id, 'is_running', not cur)

async def render_run_settings(user_id:int)->str:
    s = await get_user_settings(user_id)
    return (
        "*Run AI Trading Bot*\n\n"+
        f"Buy Amount (SOL): `{s.get('buy_amount', 0.1)}`\n"+
        f"Liquidity Min/Max: `{s.get('liq_min', 0)} / {s.get('liq_max', 999999)}`\n"+
        f"MCap Min/Max: `{s.get('mc_min', 0)} / {s.get('mc_max', 999999999)}`\n"+
        f"Max Slippage: `{s.get('slippage', 1.0)}%`\n"+
        f"Gas Delta (SOL): `{s.get('gas_delta', 0.002)}`\n"+
        f"Sell Limit: `{s.get('sell_mode', 'AI')}`\n"
    )

async def prompt_setting(user_id:int, field:str, message):
    await message.answer(f"Send new value for: {field}")
    # NOTE: add a message handler to capture next user text -> validate -> set_user_setting(user_id, field, value)