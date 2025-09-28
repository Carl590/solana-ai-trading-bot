from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
from ..services.wallets import get_user_wallets, validate_solana_key, save_wallet_secure
from ..services.user_state import set_user_state, SETTING_INPUT

async def prompt_wallet_import(user_id: int):
    """Main wallet setup interface"""
    wallets = await get_user_wallets(user_id)
    
    if wallets:
        # Show existing wallets
        text = (
            "👛 **Wallet Setup**\n\n"
            "📋 **Your Wallets:**\n"
        )
        
        for i, wallet in enumerate(wallets, 1):
            text += f"{i}. 💳 **{wallet['name']}**\n"
            text += f"   📍 `{wallet['address'][:6]}...{wallet['address'][-4:]}`\n\n"
        
        text += "_Click below to add a new wallet or manage existing ones_"
        
        kb = InlineKeyboardMarkup(inline_keyboard=[
            [InlineKeyboardButton(text='➕ Add New Wallet', callback_data='ADD_NEW_WALLET')],
            [InlineKeyboardButton(text='🗑️ Remove Wallet', callback_data='REMOVE_WALLET')],
            [InlineKeyboardButton(text='⬅️ Back to Main', callback_data='BACK_MAIN')]
        ])
    else:
        # First time setup
        text = (
            "👛 **Welcome to Wallet Setup!**\n\n"
            "🚀 Let's get your Solana wallet connected for AI trading.\n\n"
            "✅ **What you'll need:**\n"
            "• A custom name for your wallet\n"
            "• Your Solana private key (secret key)\n\n"
            "🔒 **Security:** Your private key is encrypted and stored securely.\n\n"
            "Ready to start?"
        )
        
        kb = InlineKeyboardMarkup(inline_keyboard=[
            [InlineKeyboardButton(text='🚀 Start Wallet Setup', callback_data='START_WALLET_SETUP')],
            [InlineKeyboardButton(text='❓ How to Find Private Key', callback_data='HELP_PRIVATE_KEY')],
            [InlineKeyboardButton(text='⬅️ Back to Main', callback_data='BACK_MAIN')]
        ])
    
    return text, kb

async def start_wallet_name_input(user_id: int):
    """Start the wallet name input process"""
    text = (
        "📝 **Step 1: Choose Wallet Name**\n\n"
        "Give your wallet a memorable name (e.g., 'Main Wallet', 'Trading Wallet')\n\n"
        "💡 **Examples:**\n"
        "• Main Wallet\n"
        "• Trading Account\n"
        "• Hot Wallet\n\n"
        "✍️ **Type your wallet name and send it:**"
    )
    
    # Set user state to capture wallet name
    await set_user_state(user_id, 'WALLET_NAME_INPUT', {})
    
    return text

async def start_private_key_input(user_id: int, wallet_name: str):
    """Start the private key input process"""
    text = (
        f"🔐 **Step 2: Enter Private Key**\n\n"
        f"📛 **Wallet Name:** `{wallet_name}`\n\n"
        "🔑 **Enter your Solana private key:**\n"
        "• Base58 format (starts with letters/numbers)\n"
        "• Usually 87-88 characters long\n\n"
        "⚠️ **Important:**\n"
        "• Your key will be encrypted immediately\n"
        "• Never share your private key with anyone\n"
        "• This message will be deleted after processing\n\n"
        "✍️ **Paste your private key and send it:**"
    )
    
    # Set user state to capture private key
    await set_user_state(user_id, 'WALLET_KEY_INPUT', {'wallet_name': wallet_name})
    
    return text

async def show_private_key_help():
    """Show help for finding private key"""
    text = (
        "❓ **How to Find Your Solana Private Key**\n\n"
        "📱 **Phantom Wallet:**\n"
        "1. Open Phantom app/extension\n"
        "2. Go to Settings → Security & Privacy\n"
        "3. Tap 'Export Private Key'\n"
        "4. Enter password and copy key\n\n"
        "💻 **Solflare Wallet:**\n"
        "1. Open wallet settings\n"
        "2. Select 'Export Private Key'\n"
        "3. Confirm with password\n"
        "4. Copy the private key\n\n"
        "🔒 **Security Tips:**\n"
        "• Only use wallets you trust\n"
        "• Never share private keys\n"
        "• Consider using a separate trading wallet\n\n"
        "Ready to continue?"
    )
    
    kb = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text='🚀 Start Setup', callback_data='START_WALLET_SETUP')],
        [InlineKeyboardButton(text='⬅️ Back', callback_data='MENU_WALLET')]
    ])
    
    return text, kb

async def process_wallet_setup_complete(user_id: int, wallet_name: str, private_key: str):
    """Complete the wallet setup process"""
    try:
        # Validate the private key
        is_valid, address_or_error = await validate_solana_key(private_key)
        
        if not is_valid:
            return False, f"❌ Invalid private key: {address_or_error}"
        
        # Save the wallet securely
        success = await save_wallet_secure(user_id, wallet_name, private_key, address_or_error)
        
        if success:
            return True, (
                f"✅ **Wallet Added Successfully!**\n\n"
                f"📛 **Name:** `{wallet_name}`\n"
                f"📍 **Address:** `{address_or_error[:6]}...{address_or_error[-4:]}`\n\n"
                f"🚀 **Ready for AI Trading!**\n"
                f"Your wallet is now connected and ready to use with the trading bot."
            )
        else:
            return False, "❌ Failed to save wallet. Please try again."
            
    except Exception as e:
        return False, f"❌ Setup failed: {str(e)}"