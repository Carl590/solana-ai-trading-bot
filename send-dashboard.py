#!/usr/bin/env python3
"""
Quick test to send dashboard message
"""
import asyncio
import os
from dotenv import load_dotenv
from aiogram import Bot

async def send_dashboard():
    load_dotenv()
    
    bot_token = os.getenv('TELEGRAM_BOT_TOKEN')
    chat_id = os.getenv('TELEGRAM_DASHBOARD_CHAT_ID')
    
    if not bot_token:
        print("❌ TELEGRAM_BOT_TOKEN not found")
        return
        
    if not chat_id:
        print("❌ TELEGRAM_DASHBOARD_CHAT_ID not found")
        return
    
    try:
        chat_id = int(chat_id)
        bot = Bot(token=bot_token)
        
        dashboard_text = (
            "*🤖 Solana AI Trading Bot*\n"
            "Dashboard (Maestro-style)\n\n"
            "Choose an option below:"
        )
        
        # Create inline keyboard
        from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
        
        keyboard = InlineKeyboardMarkup(inline_keyboard=[
            [InlineKeyboardButton(text='▶️ Run AI Trading Bot', callback_data='MENU_RUN')],
            [InlineKeyboardButton(text='🏆 Best Trades', callback_data='MENU_BEST')],
            [InlineKeyboardButton(text='📊 Trading Monitor', callback_data='MENU_MONITOR')],
            [InlineKeyboardButton(text='👛 Wallet Setup', callback_data='MENU_WALLET')]
        ])
        
        print(f"📱 Sending dashboard to chat ID: {chat_id}")
        
        message = await bot.send_message(
            chat_id=chat_id,
            text=dashboard_text,
            reply_markup=keyboard,
            parse_mode='Markdown'
        )
        
        print(f"✅ Dashboard sent successfully! Message ID: {message.message_id}")
        print(f"🎯 Check your Telegram group: https://t.me/aisoltradingbot")
        
        # Close bot session
        await bot.session.close()
        
    except Exception as e:
        print(f"❌ Error sending dashboard: {e}")

if __name__ == "__main__":
    asyncio.run(send_dashboard())