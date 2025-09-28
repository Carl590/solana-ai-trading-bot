async def list_open_positions(user_id:int):
    """
    Get list of open trading positions for user
    Returns list of position dictionaries
    """
    # TODO: read from DB; join with live prices/MC via Birdeye
    # Mock data for now
    return [
        {
            'symbol': 'SOL',
            'pnl_pct': 12.5,
            'pnl_sol': 0.125,
            'mcap': '$45.2B',
            'birdeye': 'https://birdeye.so/token/So11111111111111111111111111111111111111112'
        },
        {
            'symbol': 'BONK',
            'pnl_pct': -2.1,
            'pnl_sol': -0.021,
            'mcap': '$2.1B', 
            'birdeye': 'https://birdeye.so/token/DezXAZ8z7PnrnRJjz3wXBoRgixCa6xjnB7YaB1pPB263'
        }
    ]