import asyncio

# Minimal async key-value store placeholder; replace with SQLite/Postgres
_USERS = {}

async def get_user_settings(user_id:int):
    """Get user settings dictionary"""
    return _USERS.setdefault(user_id, {}).setdefault('settings', {
        'buy_amount': 0.1,
        'liq_min': 10000,
        'liq_max': 999999,
        'mc_min': 50000,
        'mc_max': 5000000,
        'slippage': 1.0,
        'gas_delta': 0.002,
        'sell_mode': 'AI'
    })

async def set_user_setting(user_id:int, key:str, value):
    """Set a specific user setting"""
    settings = await get_user_settings(user_id)
    settings[key] = value

async def get_user_flag(user_id:int, key:str):
    """Get boolean flag for user"""
    return _USERS.setdefault(user_id, {}).get(key, False)

async def set_user_flag(user_id:int, key:str, value:bool):
    """Set boolean flag for user"""
    _USERS.setdefault(user_id, {})[key] = value

async def get_user_data(user_id: int):
    """Get all user data"""
    return _USERS.setdefault(user_id, {})

async def save_wallet(user_id:int, name:str, enc_secret:str):
    """Save encrypted wallet for user"""
    _USERS.setdefault(user_id, {}).setdefault('wallets', []).append({"name":name, "secret":enc_secret})