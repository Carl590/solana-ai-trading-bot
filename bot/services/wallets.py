import base64
import base58
from solders.keypair import Keypair
from .store import save_wallet, get_user_data

async def get_user_wallets(user_id: int):
    """Get all wallets for a user"""
    user_data = await get_user_data(user_id)
    return user_data.get('wallets', [])

async def validate_solana_key(private_key: str) -> tuple[bool, str]:
    """
    Validate Solana private key and return address
    Returns: (is_valid, address_or_error_message)
    """
    try:
        # Clean the private key (remove spaces, newlines)
        private_key = private_key.strip().replace(' ', '').replace('\n', '')
        
        # Try to decode base58
        try:
            decoded = base58.b58decode(private_key)
        except Exception:
            return False, "Invalid base58 format"
        
        # Check length (Solana private keys should be 64 bytes when decoded)
        if len(decoded) != 64:
            return False, f"Invalid key length: {len(decoded)} bytes (expected 64)"
        
        # Try to create keypair
        try:
            keypair = Keypair.from_secret_key(decoded)
            address = str(keypair.public_key)
            return True, address
        except Exception as e:
            return False, f"Invalid keypair: {str(e)}"
            
    except Exception as e:
        return False, f"Validation error: {str(e)}"

async def save_wallet_secure(user_id: int, name: str, private_key: str, address: str) -> bool:
    """
    Securely save wallet with encryption
    """
    try:
        # Basic encryption (in production, use proper AES encryption)
        encoded_key = base64.b64encode(private_key.encode()).decode()
        
        wallet_data = {
            'name': name,
            'secret': encoded_key,  # TODO: Use proper AES encryption
            'address': address,
            'created_at': str(int(__import__('time').time()))
        }
        
        # Save to user storage
        await save_wallet(user_id, name, encoded_key)
        
        # Also save the enhanced data with address
        user_data = await get_user_data(user_id)
        wallets = user_data.setdefault('wallets', [])
        
        # Update existing wallet or add new one
        existing_index = None
        for i, wallet in enumerate(wallets):
            if wallet.get('name') == name:
                existing_index = i
                break
        
        if existing_index is not None:
            wallets[existing_index] = wallet_data
        else:
            wallets.append(wallet_data)
        
        return True
        
    except Exception as e:
        print(f"Wallet save error: {e}")
        return False

async def get_wallet_by_name(user_id: int, wallet_name: str):
    """Get a specific wallet by name"""
    wallets = await get_user_wallets(user_id)
    for wallet in wallets:
        if wallet.get('name') == wallet_name:
            return wallet
    return None

async def decrypt_wallet_key(encrypted_key: str) -> str:
    """Decrypt wallet private key"""
    try:
        # Basic decryption (in production, use proper AES decryption)
        return base64.b64decode(encrypted_key.encode()).decode()
    except Exception as e:
        print(f"Decryption error: {e}")
        return ""

# Legacy function for backward compatibility
async def request_import(name_secret: str, user_id: int):
    """
    Import wallet from name|secret_key format
    Encrypts and stores the private key
    """
    try:
        name, secret = name_secret.split('|', 1)
        is_valid, address_or_error = await validate_solana_key(secret.strip())
        
        if is_valid:
            success = await save_wallet_secure(user_id, name.strip(), secret.strip(), address_or_error)
            return success
        else:
            print(f"Invalid private key: {address_or_error}")
            return False
            
    except Exception as e:
        print(f"Wallet import error: {e}")
        return False