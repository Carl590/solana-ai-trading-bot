from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
from ..services.store import get_user_settings, set_user_setting, get_user_flag, set_user_flag
from ..services.user_state import set_user_state, SETTING_INPUT
from ..ui.keyboards import back_kb

async def get_run_state(user_id:int)->bool:
    return await get_user_flag(user_id, 'is_running')

async def toggle_run(user_id:int):
    cur = await get_user_flag(user_id, 'is_running')
    await set_user_flag(user_id, 'is_running', not cur)

async def render_run_settings(user_id:int)->str:
    s = await get_user_settings(user_id)
    is_running = await get_run_state(user_id)
    
    # Status indicator
    status = "🟢 *ACTIVE*" if is_running else "🔴 *STOPPED*"
    
    return (
        "🤖 *AI Trading Bot Settings*\n\n"
        f"**Status:** {status}\n\n"
        "📊 *Trading Configuration:*\n"
        f"💰 **Buy Amount:** `{s.get('buy_amount', 0.1)} SOL`\n"
        f"⚡ **Max Slippage:** `{s.get('slippage', 1.0)}%`\n"
        f"⛽ **Gas Fee:** `{s.get('gas_delta', 0.002)} SOL`\n\n"
        "🎯 *Token Filters:*\n"
        f"💧 **Liquidity:** `${s.get('liq_min', 0):,} - ${s.get('liq_max', 999999):,}`\n"
        f"📈 **Market Cap:** `${s.get('mc_min', 0):,} - ${s.get('mc_max', 999999999):,}`\n\n"
        "🎛️ *Exit Strategy:*\n"
        f"🧠 **Sell Mode:** `{s.get('sell_mode', 'AI')}`\n\n"
        "_Configure your bot parameters below_"
    )

async def prompt_setting_enhanced(user_id:int, field:str, callback_query):
    """Enhanced setting prompt with better user guidance"""
    prompts = {
        'SET_BUY': {
            'title': '💰 Buy Amount Configuration',
            'description': 'Enter the amount of SOL to spend per trade',
            'format': 'Example: 0.1 (for 0.1 SOL)',
            'range': 'Range: 0.001 - 10 SOL'
        },
        'SET_SLIPPAGE': {
            'title': '⚡ Slippage Tolerance',
            'description': 'Maximum slippage percentage allowed',
            'format': 'Example: 1.0 (for 1%)',
            'range': 'Range: 0.1% - 50%'
        },
        'SET_GAS_DELTA': {
            'title': '⛽ Gas Fee Delta',
            'description': 'Additional SOL for transaction fees',
            'format': 'Example: 0.002 (for 0.002 SOL)',
            'range': 'Range: 0.001 - 0.01 SOL'
        },
        'SET_MIN_LIQ': {
            'title': '💧 Minimum Liquidity Filter',
            'description': 'Minimum liquidity required in USD',
            'format': 'Example: 10000 (for $10,000)',
            'range': 'Range: $100 - $1,000,000'
        },
        'SET_MAX_LIQ': {
            'title': '💧 Maximum Liquidity Filter',
            'description': 'Maximum liquidity allowed in USD',
            'format': 'Example: 500000 (for $500,000)',
            'range': 'Range: $1,000 - $10,000,000'
        },
        'SET_MIN_MC': {
            'title': '📈 Minimum Market Cap Filter',
            'description': 'Minimum market cap required in USD',
            'format': 'Example: 50000 (for $50,000)',
            'range': 'Range: $1,000 - $10,000,000'
        },
        'SET_MAX_MC': {
            'title': '📈 Maximum Market Cap Filter',
            'description': 'Maximum market cap allowed in USD',
            'format': 'Example: 1000000 (for $1M)',
            'range': 'Range: $10,000 - $100,000,000'
        }
    }
    
    prompt_info = prompts.get(field, {
        'title': f'Setting: {field}',
        'description': 'Enter new value',
        'format': 'Follow the format requirements',
        'range': 'Check valid ranges'
    })
    
    response_text = (
        f"🔧 **{prompt_info['title']}**\\n\\n"
        f"📝 {prompt_info['description']}\\n\\n"
        f"💡 **{prompt_info['format']}**\\n"
        f"📊 **{prompt_info['range']}**\\n\\n"
        "✍️ **Type your new value and send it:**"
    )
    
    # Set user state to capture next message
    await set_user_state(callback_query.from_user.id, SETTING_INPUT, {'field': field})
    
    # Create cancel button
    cancel_kb = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text='❌ Cancel', callback_data='CANCEL_INPUT')]
    ])
    
    await callback_query.message.edit_text(response_text, reply_markup=cancel_kb, parse_mode='Markdown')

async def apply_aggressive_preset(user_id: int):
    """Apply aggressive trading settings for higher risk/reward"""
    settings = {
        'buy_amount': 0.2,          # Higher buy amount
        'slippage': 3.0,            # Higher slippage tolerance
        'gas_delta': 0.005,         # Higher gas for faster execution
        'liq_min': 5000,            # Lower liquidity requirement
        'liq_max': 2000000,         # Higher max liquidity
        'mc_min': 10000,            # Lower market cap requirement
        'mc_max': 50000000,         # Higher max market cap
        'sell_mode': 'AI'           # AI-powered exits
    }
    
    for key, value in settings.items():
        await set_user_setting(user_id, key, value)

async def apply_safe_preset(user_id: int):
    """Apply conservative trading settings for lower risk"""
    settings = {
        'buy_amount': 0.05,         # Lower buy amount
        'slippage': 1.0,            # Lower slippage tolerance
        'gas_delta': 0.002,         # Standard gas fee
        'liq_min': 50000,           # Higher liquidity requirement
        'liq_max': 1000000,         # Conservative max liquidity
        'mc_min': 100000,           # Higher market cap requirement
        'mc_max': 10000000,         # Lower max market cap
        'sell_mode': 'Manual'       # Manual control
    }
    
    for key, value in settings.items():
        await set_user_setting(user_id, key, value)

async def reset_to_defaults(user_id: int):
    """Reset all settings to default values"""
    settings = {
        'buy_amount': 0.1,
        'slippage': 1.0,
        'gas_delta': 0.002,
        'liq_min': 0,
        'liq_max': 999999,
        'mc_min': 0,
        'mc_max': 999999999,
        'sell_mode': 'AI'
    }
    
    for key, value in settings.items():
        await set_user_setting(user_id, key, value)

async def validate_and_save_setting(user_id: int, input_text: str) -> tuple[bool, str]:
    """Validate and save user input for settings"""
    from ..services.user_state import get_user_state_data
    
    state_data = await get_user_state_data(user_id)
    field = state_data.get('field')
    
    if not field:
        return False, "Invalid setting field"
    
    try:
        # Validate and convert input based on field type
        if field == 'SET_BUY':
            value = float(input_text)
            if not (0.001 <= value <= 10):
                return False, "Buy amount must be between 0.001 and 10 SOL"
            await set_user_setting(user_id, 'buy_amount', value)
            return True, f"Buy amount set to {value} SOL"
            
        elif field == 'SET_SLIPPAGE':
            value = float(input_text)
            if not (0.1 <= value <= 50):
                return False, "Slippage must be between 0.1% and 50%"
            await set_user_setting(user_id, 'slippage', value)
            return True, f"Max slippage set to {value}%"
            
        elif field == 'SET_GAS_DELTA':
            value = float(input_text)
            if not (0.001 <= value <= 0.01):
                return False, "Gas delta must be between 0.001 and 0.01 SOL"
            await set_user_setting(user_id, 'gas_delta', value)
            return True, f"Gas delta set to {value} SOL"
            
        elif field == 'SET_MIN_LIQ':
            value = int(float(input_text))
            if not (100 <= value <= 1000000):
                return False, "Min liquidity must be between $100 and $1,000,000"
            await set_user_setting(user_id, 'liq_min', value)
            return True, f"Min liquidity set to ${value:,}"
            
        elif field == 'SET_MAX_LIQ':
            value = int(float(input_text))
            if not (1000 <= value <= 10000000):
                return False, "Max liquidity must be between $1,000 and $10,000,000"
            await set_user_setting(user_id, 'liq_max', value)
            return True, f"Max liquidity set to ${value:,}"
            
        elif field == 'SET_MIN_MC':
            value = int(float(input_text))
            if not (1000 <= value <= 10000000):
                return False, "Min market cap must be between $1,000 and $10,000,000"
            await set_user_setting(user_id, 'mc_min', value)
            return True, f"Min market cap set to ${value:,}"
            
        elif field == 'SET_MAX_MC':
            value = int(float(input_text))
            if not (10000 <= value <= 100000000):
                return False, "Max market cap must be between $10,000 and $100,000,000"
            await set_user_setting(user_id, 'mc_max', value)
            return True, f"Max market cap set to ${value:,}"
            
        elif field == 'SET_SELL_AI':
            await set_user_setting(user_id, 'sell_mode', 'AI')
            return True, "Sell mode set to AI"
            
        elif field == 'SET_SELL_MANUAL':
            await set_user_setting(user_id, 'sell_mode', 'Manual')
            return True, "Sell mode set to Manual"
            
        else:
            return False, "Unknown setting field"
            
    except ValueError:
        return False, f"Invalid input format. Please enter a valid number."
    except Exception as e:
        return False, f"Error saving setting: {str(e)}"

# Legacy function for backward compatibility
async def prompt_setting(user_id:int, field:str, message):
    await message.answer(f"Send new value for: {field}")
    # NOTE: add a message handler to capture next user text -> validate -> set_user_setting(user_id, field, value)