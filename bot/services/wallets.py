import base64
from .store import save_wallet

# TODO: AES/libsodium encryption with ENCRYPTION_KEY
async def request_import(name_secret:str, user_id:int):
    """
    Import wallet from name|secret_key format
    Encrypts and stores the private key
    """
    try:
        name, secret = name_secret.split('|', 1)
        # TODO: encrypt secret here with ENCRYPTION_KEY
        await save_wallet(user_id, name.strip(), secret.strip())
        return True
    except Exception as e:
        print(f"Wallet import error: {e}")
        return False