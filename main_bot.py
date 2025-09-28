#!/usr/bin/env python3
"""
Solana AI Trading Bot - Maestro Style Dashboard
Professional trading bot with single-message Telegram interface
"""
import asyncio
import logging
import os
import sys
from pathlib import Path

# Add the project root to the Python path
current_dir = Path(__file__).parent.absolute()
sys.path.insert(0, str(current_dir))

from aiogram import Bot, Dispatcher
from dotenv import load_dotenv

# Import bot modules
from bot.ui.dashboard import ensure_dashboard_message
from bot.ui.handlers import register_handlers

async def startup(bot):
    """Startup function called when bot starts"""
    await ensure_dashboard_message(bot)

def main():
    # Load environment variables
    load_dotenv()
    
    # Configure logging
    logging.basicConfig(
        level=logging.INFO,
        format='%(asctime)s - %(name)s - %(levelname)s - %(message)s'
    )
    
    # Initialize bot
    bot_token = os.getenv('TELEGRAM_BOT_TOKEN')
    if not bot_token:
        raise ValueError("TELEGRAM_BOT_TOKEN not found in environment variables")
    
    bot = Bot(token=bot_token)
    dp = Dispatcher()
    
    # Register handlers
    register_handlers(dp)
    
    # Register startup hook
    dp.startup.register(startup)
    
    # Start polling
    logging.info("🤖 Starting Solana AI Trading Bot...")
    asyncio.run(dp.start_polling(bot))

if __name__ == "__main__":
    main()