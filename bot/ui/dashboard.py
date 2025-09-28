import os
from aiogram import Bot
from .keyboards import main_menu_kb

_DASHBOARD_TEXT = (
"*Solana AI Trading Bot*\n"
"Dashboard (Maestro-style).\n\n"
"Choose an option below."
)

async def ensure_dashboard_message(bot: Bot):
    """Send dashboard message to the configured chat"""
    chat_id_str = os.getenv('TELEGRAM_DASHBOARD_CHAT_ID')
    
    if not chat_id_str:
        print("❌ TELEGRAM_DASHBOARD_CHAT_ID not found in environment variables")
        print("💡 Please add your chat ID to .env file")
        return
        
    try:
        chat_id = int(chat_id_str)
        print(f"📱 Sending dashboard to chat ID: {chat_id}")
        
        message = await bot.send_message(
            chat_id=chat_id, 
            text=_DASHBOARD_TEXT, 
            reply_markup=main_menu_kb(), 
            parse_mode='Markdown'
        )
        
        print(f"✅ Dashboard sent successfully! Message ID: {message.message_id}")
        print(f"🎯 Group: AI Sol Trading Bot (Powered By STB)")
        
    except ValueError:
        print(f"❌ Invalid chat ID format: {chat_id_str}")
        print("💡 Chat ID should be a number like: -1003105051699")
    except Exception as e:
        print(f"❌ Failed to send dashboard: {e}")
        print("💡 Make sure:")
        print("   1. Bot is added to the group")
        print("   2. Bot has permission to send messages")
        print("   3. Chat ID is correct")