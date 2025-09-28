# User state management for setting input
_USER_STATES = {}

async def set_user_state(user_id: int, state: str, data: dict = None):
    """Set user state for input handling"""
    _USER_STATES[user_id] = {
        'state': state,
        'data': data or {}
    }

async def get_user_state(user_id: int):
    """Get current user state"""
    return _USER_STATES.get(user_id, {}).get('state')

async def get_user_state_data(user_id: int):
    """Get user state data"""
    return _USER_STATES.get(user_id, {}).get('data', {})

async def clear_user_state(user_id: int):
    """Clear user state"""
    if user_id in _USER_STATES:
        del _USER_STATES[user_id]

# State constants
SETTING_INPUT = 'SETTING_INPUT'
WALLET_NAME_INPUT = 'WALLET_NAME_INPUT'
WALLET_KEY_INPUT = 'WALLET_KEY_INPUT'