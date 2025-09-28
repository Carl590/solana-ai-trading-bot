from ..services.positions import list_open_positions

async def render_monitor(user_id:int)->str:
    pos = await list_open_positions(user_id)
    if not pos:
        return "*Trading Monitor*\n\nNo open positions."
    lines=["*Trading Monitor*\n\n"]
    for p in pos:
        lines.append(f"• {p['symbol']} | PnL: {p['pnl_pct']}% ({p['pnl_sol']} SOL) | MC: {p['mcap']}\n[Birdeye]({p['birdeye']})\n")
    return "".join(lines)