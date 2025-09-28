from .trading import simulate_buy_sell

# TODO: on-chain reads for authorities/holders/liquidity
async def check_liquidity_locked(token_mint:str)->bool: 
    """Check if liquidity is locked"""
    # TODO: implement on-chain check
    return True

async def check_authorities_null(token_mint:str)->bool: 
    """Check if mint/freeze authorities are null"""
    # TODO: implement on-chain check
    return True

async def check_top10_sane(token_mint:str)->bool: 
    """Check if top 10 holders don't hold too much"""
    # TODO: implement holder analysis
    return True

async def within_thresholds(token_mint:str, liq_min, liq_max, mc_min, mc_max)->bool: 
    """Check if token meets liquidity and market cap thresholds"""
    # TODO: implement threshold checks via Birdeye
    return True

async def passes_all_filters(token_mint, settings)->bool:
    """Run all filters on a token"""
    return all([
        await check_liquidity_locked(token_mint),
        await check_authorities_null(token_mint),
        await check_top10_sane(token_mint),
        await within_thresholds(token_mint, settings['liq_min'], settings['liq_max'], settings['mc_min'], settings['mc_max']),
        await simulate_buy_sell(token_mint)
    ])