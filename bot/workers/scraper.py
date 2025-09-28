import re
from ..services.filters import passes_all_filters
from ..services.trading import autobuy
from ..services.store import get_user_settings

# Regex to match Solana mint addresses (base58, 32-44 characters)
_MINT_RE = re.compile(r"[1-9A-HJ-NP-Za-km-z]{32,44}")

async def on_group_message(text:str, user_wallet, user_id:int):
    """
    Process incoming group message for mint addresses
    Extract potential token mints and process through filters
    """
    # Find all potential mint addresses in the message
    for cand in _MINT_RE.findall(text):
        # Skip common false positives (SOL address, USDC, etc.)
        if cand in ['So11111111111111111111111111111111111111112', 'EPjFWdd5AufqSSqeM2qN1xzybapC8G4wEGGkZwyTDt1v']:
            continue
            
        print(f"🔍 Found potential mint: {cand}")
        
        # Get user settings for filtering
        settings = await get_user_settings(user_id)
        
        # Check if user has trading enabled
        if not settings.get('is_running', False):
            print(f"⏸️ Trading disabled for user {user_id}")
            continue
            
        # Run through all filters
        if await passes_all_filters(cand, settings):
            print(f"✅ Token {cand} passed all filters, executing buy")
            await autobuy(user_wallet, cand, settings.get('buy_amount', 0.1))
        else:
            print(f"❌ Token {cand} failed filters")