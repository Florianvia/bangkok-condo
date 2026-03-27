"""
Shared Playwright helpers for all scrapers.
Each scraper gets a fresh browser context with a realistic UA
and anti-detection patches applied.
"""

from __future__ import annotations
import re
import asyncio
from typing import Optional
from playwright.async_api import async_playwright, Page, BrowserContext


USER_AGENT = (
    "Mozilla/5.0 (Macintosh; Intel Mac OS X 10_15_7) "
    "AppleWebKit/537.36 (KHTML, like Gecko) "
    "Chrome/124.0.0.0 Safari/537.36"
)

VIEWPORT = {"width": 1440, "height": 900}

STEALTH_JS = """
Object.defineProperty(navigator, 'webdriver', {get: () => undefined});
Object.defineProperty(navigator, 'plugins', {get: () => [1,2,3]});
Object.defineProperty(navigator, 'languages', {get: () => ['en-US','en','th']});
window.chrome = {runtime: {}};
"""


async def new_context(playwright) -> tuple:
    """Return (browser, context) with stealth settings."""
    browser = await playwright.chromium.launch(
        headless=True,
        args=[
            "--no-sandbox",
            "--disable-blink-features=AutomationControlled",
            "--disable-dev-shm-usage",
        ],
    )
    context = await browser.new_context(
        user_agent=USER_AGENT,
        viewport=VIEWPORT,
        locale="en-US",
        timezone_id="Asia/Bangkok",
        extra_http_headers={
            "Accept-Language": "en-US,en;q=0.9,th;q=0.8",
        },
    )
    await context.add_init_script(STEALTH_JS)
    return browser, context


async def safe_goto(page: Page, url: str, timeout: int = 20000) -> bool:
    try:
        await page.goto(url, wait_until="domcontentloaded", timeout=timeout)
        return True
    except Exception:
        return False


def parse_price_thb(text: str) -> Optional[int]:
    """Extract numeric THB price from messy strings."""
    if not text:
        return None
    text = text.replace(",", "").replace(" ", "").upper()
    match = re.search(r"(\d+(?:\.\d+)?)\s*M", text)
    if match:
        return int(float(match.group(1)) * 1_000_000)
    match = re.search(r"(\d+(?:\.\d+)?)\s*K", text)
    if match:
        return int(float(match.group(1)) * 1_000)
    match = re.search(r"(\d+)", text)
    if match:
        val = int(match.group(1))
        return val if val > 100 else None
    return None


def format_price(price: Optional[int], listing_type: str) -> str:
    if price is None:
        return "—"
    formatted = f"{price:,} ฿"
    if listing_type == "rent":
        return f"{formatted}/mois"
    return formatted


def parse_size(text: str) -> Optional[float]:
    if not text:
        return None
    match = re.search(r"(\d+(?:\.\d+)?)\s*(?:sq\.?m?|m²|sqm)", text, re.IGNORECASE)
    if match:
        return float(match.group(1))
    return None


def parse_bedrooms(text: str) -> Optional[int]:
    if not text:
        return None
    lower = text.lower()
    if "studio" in lower:
        return 0
    match = re.search(r"(\d+)\s*(?:bed|br|bedroom)", lower)
    if match:
        return int(match.group(1))
    return None


def listing_dict(
    title: str,
    listing_type: str,
    price: Optional[int],
    size: Optional[float],
    bedrooms: Optional[int],
    floor: Optional[str],
    url: str,
    image_url: Optional[str],
    portal: str,
) -> dict:
    return {
        "title": title.strip() if title else "",
        "type": listing_type,
        "price": price,
        "priceDisplay": format_price(price, listing_type),
        "size": size,
        "bedrooms": bedrooms,
        "floor": floor,
        "url": url,
        "imageUrl": image_url,
        "portal": portal,
    }
