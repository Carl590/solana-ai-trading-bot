#!/usr/bin/env python3
"""
Solana AI Trading Bot - Python Edition  
Maestro-style dashboard with single-message interface
"""
import sys
import subprocess

def check_dependencies():
    """Check if required dependencies are installed"""
    required_packages = ['aiogram', 'aiohttp', 'python-dotenv']
    missing_packages = []
    
    for package in required_packages:
        try:
            __import__(package.replace('-', '_'))
        except ImportError:
            missing_packages.append(package)
    
    if missing_packages:
        print("❌ Missing required packages:")
        for package in missing_packages:
            print(f"   - {package}")
        print("\n🔧 Install dependencies with:")
        print("   pip install -r requirements.txt")
        print("   or: pip install aiogram aiohttp python-dotenv")
        return False
    
    return True

if __name__ == "__main__":
    print("🤖 Starting Solana AI Trading Bot (Python Edition)...")
    
    if not check_dependencies():
        print("\n⚠️  Please install dependencies first!")
        sys.exit(1)
    
    try:
        from bot.main import main
        main()
    except KeyboardInterrupt:
        print("\n👋 Bot stopped by user")
    except Exception as e:
        print(f"❌ Error starting bot: {e}")
        sys.exit(1)