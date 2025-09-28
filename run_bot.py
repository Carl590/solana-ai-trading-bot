#!/usr/bin/env python3
"""
Main entry point for the Solana AI Trading Bot
"""
import sys
import os

# Add the project root to the Python path
project_root = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, project_root)

# Now import and run the bot
from bot.main import main

if __name__ == "__main__":
    main()