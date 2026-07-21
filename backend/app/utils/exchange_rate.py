import httpx
import asyncio
from functools import lru_cache
from datetime import datetime, timedelta

_cached_rate = 84.0  # fallback
_last_fetched = None

async def get_usd_rate() -> float:
    """Fetch live INR/USD rate, cached for 6 hours, fallback to 84.0"""
    global _cached_rate, _last_fetched
    
    if _last_fetched and datetime.now() - _last_fetched < timedelta(hours=6):
        return _cached_rate
    
    try:
        async with httpx.AsyncClient(timeout=5.0) as client:
            # Free API, no key needed
            resp = await client.get("https://open.er-api.com/v6/latest/USD")
            if resp.status_code == 200:
                data = resp.json()
                _cached_rate = data["rates"]["INR"]
                _last_fetched = datetime.now()
    except Exception:
        pass  # use cached or fallback
    
    return _cached_rate
