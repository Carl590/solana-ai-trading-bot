from aiogram.types import InlineKeyboardMarkup, InlineKeyboardButton
from .constants import *

def main_menu_kb():
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text='▶️ Run AI Trading Bot', callback_data=MENU_RUN)],
        [InlineKeyboardButton(text='🏆 Best Trades', callback_data=MENU_BEST)],
        [InlineKeyboardButton(text='📊 Trading Monitor', callback_data=MENU_MONITOR)],
        [InlineKeyboardButton(text='👛 Wallet Setup', callback_data=MENU_WALLET)]
    ])

def back_kb():
    return InlineKeyboardMarkup(inline_keyboard=[[InlineKeyboardButton(text='⬅️ Back', callback_data=BACK_MAIN)]])

def run_menu_kb(is_running: bool):
    # Main control button
    if is_running:
        toggle_text = '⏹️ STOP BOT'
        toggle_color = '🔴'
    else:
        toggle_text = '▶️ START BOT'
        toggle_color = '🟢'
    
    return InlineKeyboardMarkup(inline_keyboard=[
        # Main control
        [InlineKeyboardButton(text=f'{toggle_color} {toggle_text}', callback_data=RUN_TOGGLE)],
        
        # Trading Parameters Section
        [InlineKeyboardButton(text='💰 Buy Amount', callback_data=SET_BUY),
         InlineKeyboardButton(text='⚡ Slippage', callback_data=SET_SLIPPAGE)],
        
        [InlineKeyboardButton(text='⛽ Gas Fee', callback_data=SET_GAS_DELTA)],
        
        # Token Filters Section
        [InlineKeyboardButton(text='💧 Min Liquidity', callback_data=SET_MIN_LIQ),
         InlineKeyboardButton(text='💧 Max Liquidity', callback_data=SET_MAX_LIQ)],
        
        [InlineKeyboardButton(text='📈 Min Market Cap', callback_data=SET_MIN_MC),
         InlineKeyboardButton(text='📈 Max Market Cap', callback_data=SET_MAX_MC)],
        
        # Exit Strategy
        [InlineKeyboardButton(text='🧠 AI Exit', callback_data=SET_SELL_AI),
         InlineKeyboardButton(text='👤 Manual Exit', callback_data=SET_SELL_MANUAL)],
        
        # Quick Presets
        [InlineKeyboardButton(text='🚀 Aggressive Mode', callback_data='PRESET_AGGRESSIVE'),
         InlineKeyboardButton(text='🛡️ Safe Mode', callback_data='PRESET_SAFE')],
        
        # Navigation
        [InlineKeyboardButton(text='🔄 Reset to Defaults', callback_data='RESET_DEFAULTS')],
        [InlineKeyboardButton(text='⬅️ Back to Main', callback_data=BACK_MAIN)]
    ])