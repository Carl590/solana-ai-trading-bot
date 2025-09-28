from aiogram import Router, F
from aiogram.types import CallbackQuery, Message, InlineKeyboardMarkup, InlineKeyboardButton
from aiogram.filters import CommandStart
from .constants import *
from .keyboards import main_menu_kb, back_kb, run_menu_kb
from ..usecases.best_trades import render_best_trades
from ..usecases.monitor import render_monitor
from ..usecases.wallet import prompt_wallet_import, start_wallet_name_input, start_private_key_input, show_private_key_help, process_wallet_setup_complete
from ..usecases.runbot import get_run_state, render_run_settings, toggle_run, prompt_setting_enhanced, apply_aggressive_preset, apply_safe_preset, reset_to_defaults, validate_and_save_setting
from ..services.user_state import get_user_state, clear_user_state, get_user_state_data, set_user_state, SETTING_INPUT, WALLET_NAME_INPUT, WALLET_KEY_INPUT

router = Router()

def register_handlers(dp):
    dp.include_router(router)

@router.callback_query(F.data == BACK_MAIN)
async def cb_back(c: CallbackQuery):
    await c.message.edit_text("*Solana AI Trading Bot*\nDashboard (Maestro-style).\n\nChoose an option below.", reply_markup=main_menu_kb(), parse_mode='Markdown')

@router.callback_query(F.data == MENU_RUN)
async def cb_run(c: CallbackQuery):
    is_running = await get_run_state(c.from_user.id)
    text = await render_run_settings(c.from_user.id)
    await c.message.edit_text(text, reply_markup=run_menu_kb(is_running), parse_mode='Markdown')

@router.callback_query(F.data == RUN_TOGGLE)
async def cb_toggle(c: CallbackQuery):
    await toggle_run(c.from_user.id)
    await cb_run(c)

@router.callback_query(F.data.in_({SET_BUY, SET_MIN_LIQ, SET_MAX_LIQ, SET_MIN_MC, SET_MAX_MC, SET_SLIPPAGE, SET_GAS_DELTA, SET_SELL_LIMIT, SET_SELL_AI, SET_SELL_MANUAL}))
async def cb_settings(c: CallbackQuery):
    await prompt_setting_enhanced(user_id=c.from_user.id, field=c.data, callback_query=c)

@router.callback_query(F.data == 'PRESET_AGGRESSIVE')
async def cb_preset_aggressive(c: CallbackQuery):
    await apply_aggressive_preset(c.from_user.id)
    await c.answer("🚀 Aggressive mode activated!")
    await cb_run(c)

@router.callback_query(F.data == 'PRESET_SAFE')
async def cb_preset_safe(c: CallbackQuery):
    await apply_safe_preset(c.from_user.id)
    await c.answer("🛡️ Safe mode activated!")
    await cb_run(c)

@router.callback_query(F.data == 'RESET_DEFAULTS')
async def cb_reset_defaults(c: CallbackQuery):
    await reset_to_defaults(c.from_user.id)
    await c.answer("🔄 Settings reset to defaults!")
    await cb_run(c)

@router.callback_query(F.data == MENU_BEST)
async def cb_best(c: CallbackQuery):
    text, kb = await render_best_trades()
    await c.message.edit_text(text, reply_markup=kb, parse_mode='Markdown')

@router.callback_query(F.data == 'REFRESH_BEST')
async def cb_refresh_best(c: CallbackQuery):
    # Show loading message
    await c.answer("🔄 Refreshing best trades data...")
    text, kb = await render_best_trades()
    await c.message.edit_text(text, reply_markup=kb, parse_mode='Markdown')

@router.callback_query(F.data == MENU_MONITOR)
async def cb_monitor(c: CallbackQuery):
    text = await render_monitor(c.from_user.id)
    await c.message.edit_text(text, reply_markup=back_kb(), parse_mode='Markdown')

@router.callback_query(F.data == MENU_WALLET)
async def cb_wallet(c: CallbackQuery):
    text, kb = await prompt_wallet_import(c.from_user.id)
    await c.message.edit_text(text, reply_markup=kb, parse_mode='Markdown')

@router.callback_query(F.data == 'START_WALLET_SETUP')
async def cb_start_wallet_setup(c: CallbackQuery):
    text = await start_wallet_name_input(c.from_user.id)
    cancel_kb = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text='❌ Cancel Setup', callback_data='MENU_WALLET')]
    ])
    await c.message.edit_text(text, reply_markup=cancel_kb, parse_mode='Markdown')

@router.callback_query(F.data == 'ADD_NEW_WALLET')
async def cb_add_new_wallet(c: CallbackQuery):
    text = await start_wallet_name_input(c.from_user.id)
    cancel_kb = InlineKeyboardMarkup(inline_keyboard=[
        [InlineKeyboardButton(text='❌ Cancel', callback_data='MENU_WALLET')]
    ])
    await c.message.edit_text(text, reply_markup=cancel_kb, parse_mode='Markdown')

@router.callback_query(F.data == 'HELP_PRIVATE_KEY')
async def cb_help_private_key(c: CallbackQuery):
    text, kb = await show_private_key_help()
    await c.message.edit_text(text, reply_markup=kb, parse_mode='Markdown')

@router.callback_query(F.data == 'CANCEL_INPUT')
async def cb_cancel_input(c: CallbackQuery):
    """Cancel setting input and return to settings menu"""
    await clear_user_state(c.from_user.id)
    await cb_run(c)

@router.message()
async def handle_user_input(message: Message):
    """Handle user input for settings configuration and wallet setup"""
    user_state = await get_user_state(message.from_user.id)
    
    if user_state == SETTING_INPUT:
        success, result_text = await validate_and_save_setting(
            message.from_user.id, 
            message.text
        )
        
        # Clear the user state
        await clear_user_state(message.from_user.id)
        
        if success:
            # Show success message and return to settings
            await message.answer(f"✅ {result_text}")
            # Send updated settings menu
            is_running = await get_run_state(message.from_user.id)
            text = await render_run_settings(message.from_user.id)
            await message.answer(text, reply_markup=run_menu_kb(is_running), parse_mode='Markdown')
        else:
            # Show error message and return to settings
            await message.answer(f"❌ {result_text}")
            is_running = await get_run_state(message.from_user.id)
            text = await render_run_settings(message.from_user.id)
            await message.answer(text, reply_markup=run_menu_kb(is_running), parse_mode='Markdown')
    
    elif user_state == WALLET_NAME_INPUT:
        # Process wallet name input
        wallet_name = message.text.strip()
        
        if len(wallet_name) < 1 or len(wallet_name) > 50:
            await message.answer("❌ Wallet name must be between 1 and 50 characters. Please try again:")
            return
        
        # Move to private key input
        text = await start_private_key_input(message.from_user.id, wallet_name)
        cancel_kb = InlineKeyboardMarkup(inline_keyboard=[
            [InlineKeyboardButton(text='❌ Cancel Setup', callback_data='MENU_WALLET')]
        ])
        await message.answer(text, reply_markup=cancel_kb, parse_mode='Markdown')
    
    elif user_state == WALLET_KEY_INPUT:
        # Process private key input
        state_data = await get_user_state_data(message.from_user.id)
        wallet_name = state_data.get('wallet_name')
        
        if not wallet_name:
            await message.answer("❌ Session expired. Please start setup again.")
            await clear_user_state(message.from_user.id)
            text, kb = await prompt_wallet_import(message.from_user.id)
            await message.answer(text, reply_markup=kb, parse_mode='Markdown')
            return
        
        # Process the wallet setup
        success, result_text = await process_wallet_setup_complete(
            message.from_user.id, 
            wallet_name, 
            message.text
        )
        
        # Clear the user state
        await clear_user_state(message.from_user.id)
        
        # Send result and return to wallet menu
        await message.answer(result_text, parse_mode='Markdown')
        text, kb = await prompt_wallet_import(message.from_user.id)
        await message.answer(text, reply_markup=kb, parse_mode='Markdown')
    
    # Delete the user's input message to keep chat clean (especially important for private keys)
    try:
        await message.delete()
    except:
        pass