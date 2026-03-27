"""PropertyScout scraper — propertyscout.co.th"""

from __future__ import annotations
from playwright.async_api import async_playwright
from . import new_context, safe_goto, parse_price_thb, parse_size, parse_bedrooms, listing_dict

PORTAL = "PropertyScout"
BASE = "https://propertyscout.co.th"


async def scrape_propertyscout(query: str, mode: str = "both") -> list[dict]:
    results = []
    async with async_playwright() as pw:
        browser, ctx = await new_context(pw)
        try:
            modes = []
            if mode in ("rent", "both"):
                modes.append(("rent", f"{BASE}/en/rent?search={query.replace(' ', '%20')}&propertyType=condo"))
            if mode in ("buy", "both"):
                modes.append(("buy", f"{BASE}/en/buy?search={query.replace(' ', '%20')}&propertyType=condo"))

            for listing_type, url in modes:
                page = await ctx.new_page()
                ok = await safe_goto(page, url)
                if not ok:
                    await page.close()
                    continue

                await page.wait_for_timeout(2500)

                cards = await page.query_selector_all(
                    "[class*='PropertyCard'], [class*='property-card'], [data-testid*='property'], [class*='listing-card']"
                )
                if not cards:
                    cards = await page.query_selector_all("div[class*='Card']:has(a[href*='/property'])")

                for card in cards[:12]:
                    try:
                        title_el = await card.query_selector("h2, h3, [class*='title'], [class*='name']")
                        title = await title_el.inner_text() if title_el else ""

                        price_el = await card.query_selector("[class*='price'], [class*='Price']")
                        price_text = await price_el.inner_text() if price_el else ""
                        price = parse_price_thb(price_text)

                        size_el = await card.query_selector("[class*='size'], [class*='area']")
                        size_text = await size_el.inner_text() if size_el else ""
                        size = parse_size(size_text)

                        bed_el = await card.query_selector("[class*='bed'], [class*='room']")
                        bed_text = await bed_el.inner_text() if bed_el else title
                        bedrooms = parse_bedrooms(bed_text) or parse_bedrooms(title)

                        floor_el = await card.query_selector("[class*='floor']")
                        floor_text = await floor_el.inner_text() if floor_el else None

                        link_el = await card.query_selector("a[href]")
                        href = await link_el.get_attribute("href") if link_el else ""
                        full_url = href if href.startswith("http") else BASE + href

                        img_el = await card.query_selector("img[src]:not([src*='data:'])")
                        img_url = await img_el.get_attribute("src") if img_el else None

                        if title or price:
                            results.append(listing_dict(title, listing_type, price, size, bedrooms, floor_text, full_url, img_url, PORTAL))
                    except Exception:
                        continue

                await page.close()
        finally:
            await browser.close()
    return results
