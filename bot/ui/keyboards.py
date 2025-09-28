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
    toggle = '⏹ Stop' if is_running else '▶️ Start'
    return InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text=toggle, callback_data=RUN_TOGGLE)],
        [InlineKeyboardButton(text='Buy Amount (SOL)', callback_data=SET_BUY)],
        [InlineKeyboardButton(text='Min/Max Liquidity', callback_data=SET_MIN_LIQ), InlineKeyboardButton(text=' ', callback_data='IGNORE')],
        [InlineKeyboardButton(text='Min/Max MCap', callback_data=SET_MIN_MC), InlineKeyboardButton(text=' ', callback_data='IGNORE')],
        [InlineKeyboardButton(text='Max Slippage', callback_data=SET_SLIPPAGE)],
        [InlineKeyboardButton(text='Gas Delta (SOL)', callback_data=SET_GAS_DELTA)],
        [InlineKeyboardButton(text='Sell Limit: AI', callback_data=SET_SELL_AI), InlineKeyboardButton(text='Manual', callback_data=SET_SELL_MANUAL)],
        [InlineKeyboardButton(text='⬅️ Back', callback_data=BACK_MAIN)]
    ])