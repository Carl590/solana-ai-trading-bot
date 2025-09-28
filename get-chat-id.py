#!/usr/bin/env python3
"""
Telegram Chat ID Finder
This script helps you find the numeric chat ID for your Telegram group
"""
import os
import requests
from dotenv import load_dotenv

def get_chat_id():
    load_dotenv()
    
    bot_token = os.getenv('TELEGRAM_BOT_TOKEN')
    if not bot_token:
        print("❌ TELEGRAM_BOT_TOKEN not found in .env file")
        return None
    
    print("🔍 Fetching recent updates from Telegram...")
    
    try:
        # Get updates from Telegram API
        url = f"https://api.telegram.org/bot{bot_token}/getUpdates"
        response = requests.get(url)
        data = response.json()
        
        if not data.get('ok'):
            print(f"❌ Telegram API error: {data.get('description', 'Unknown error')}")
            return None
        
        updates = data.get('result', [])
        if not updates:
            print("⚠️  No recent updates found.")
            print("💡 Try sending a message to your bot in the target group first.")
            return None
        
        print("📋 Found chat IDs from recent messages:")
        chat_ids = set()
        
        for update in updates[-10:]:  # Check last 10 updates
            if 'message' in update:
                chat = update['message']['chat']
                chat_id = chat['id']
                chat_title = chat.get('title', chat.get('first_name', 'Unknown'))
                chat_type = chat.get('type', 'unknown')
                
                chat_ids.add((chat_id, chat_title, chat_type))
                
        for chat_id, title, chat_type in chat_ids:
            print(f"  💬 {title} ({chat_type}): {chat_id}")
            
        return list(chat_ids)
        
    except Exception as e:
        print(f"❌ Error: {e}")
        return None

if __name__ == "__main__":
    print("🤖 Telegram Chat ID Finder\n")
    
    chat_ids = get_chat_id()
    
    if chat_ids:
        print(f"\n✅ Found {len(chat_ids)} chat(s)")
        print("\n📋 To use with Python bot:")
        
        for chat_id, title, chat_type in chat_ids:
            if chat_type in ['group', 'supergroup']:
                print(f"   Add to .env: TELEGRAM_DASHBOARD_CHAT_ID={chat_id}  # {title}")
    else:
        print("\n💡 Steps to find your chat ID:")
        print("1. Add your bot to the target group")
        print("2. Send any message in that group") 
        print("3. Run this script again")
        print("4. Copy the chat ID to your .env file")