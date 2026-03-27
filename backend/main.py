"""
Bangkok Condo Meta-Comparator — FastAPI Backend
Scrapes DDProperty, FazWaz, PropertyScout, HipFlat, RentHub,
Thailand Property and PropertyHub using Playwright (async).
"""

import asyncio
import json
import logging
from typing import Optional
from fastapi import FastAPI, Query
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import StreamingResponse
from scrapers.ddproperty import scrape_ddproperty
from scrapers.fazwaz import scrape_fazwaz
from scrapers.propertyscout import scrape_propertyscout
from scrapers.hipflat import scrape_hipflat
from scrapers.renthub import scrape_renthub
from scrapers.thailand_property import scrape_thailand_property

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

app = FastAPI(title="Bangkok Condo Comparator API", version="1.0.0")

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

SCRAPERS = {
    "DDProperty": scrape_ddproperty,
    "FazWaz": scrape_fazwaz,
    "PropertyScout": scrape_propertyscout,
    "HipFlat": scrape_hipflat,
    "RentHub": scrape_renthub,
    "Thailand Property": scrape_thailand_property,
}

PORTAL_COLORS = {
    "DDProperty": "#D85A30",
    "FazWaz": "#D4537E",
    "PropertyScout": "#378ADD",
    "HipFlat": "#BA7517",
    "RentHub": "#7F77DD",
    "Thailand Property": "#639922",
}


@app.get("/search")
async def search(
    q: str = Query(..., description="Condo name"),
    mode: str = Query("both", description="rent | buy | both"),
    portals: Optional[str] = Query(None, description="Comma-separated portal names"),
):
    """
    Stream results as NDJSON (one JSON object per line) so the frontend
    can display each portal's listings as they arrive.
    """
    selected = (
        [p.strip() for p in portals.split(",")]
        if portals
        else list(SCRAPERS.keys())
    )

    async def generate():
        tasks = {}
        for portal_name in selected:
            fn = SCRAPERS.get(portal_name)
            if fn:
                tasks[portal_name] = asyncio.create_task(
                    fn(q, mode)
                )

        for portal_name, task in tasks.items():
            try:
                listings = await task
                payload = {
                    "portal": portal_name,
                    "color": PORTAL_COLORS.get(portal_name, "#888"),
                    "listings": listings,
                    "error": None,
                }
            except Exception as e:
                logger.error(f"{portal_name} scraper failed: {e}")
                payload = {
                    "portal": portal_name,
                    "color": PORTAL_COLORS.get(portal_name, "#888"),
                    "listings": [],
                    "error": str(e),
                }
            yield json.dumps(payload, ensure_ascii=False) + "\n"

    return StreamingResponse(generate(), media_type="application/x-ndjson")


@app.get("/health")
async def health():
    return {"status": "ok"}
