from aiogram import Router, F
from aiogram.types import CallbackQuery
from .constants import *
from .keyboards import main_menu_kb, back_kb, run_menu_kb
from ..usecases.best_trades import render_best_trades
from ..usecases.monitor import render_monitor
from ..usecases.wallet import prompt_wallet_import
from ..usecases.runbot import get_run_state, render_run_settings, toggle_run, prompt_setting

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
    await prompt_setting(user_id=c.from_user.id, field=c.data, message=c.message)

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