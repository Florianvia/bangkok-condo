"""DDProperty scraper — ddproperty.com"""

from __future__ import annotations
import asyncio
from playwright.async_api import async_playwright
from . import new_context, safe_goto, parse_price_thb, parse_size, parse_bedrooms, listing_dict

PORTAL = "DDProperty"
BASE = "https://www.ddproperty.com"


async def scrape_ddproperty(query: str, mode: str = "both") -> list[dict]:
    results = []
    async with async_playwright() as pw:
        browser, ctx = await new_context(pw)
        try:
            modes = []
            if mode in ("rent", "both"):
                modes.append(("rent", f"{BASE}/en/property-for-rent?freetext={query.replace(' ', '+')}&property_type=condo&region_code=TH10"))
            if mode in ("buy", "both"):
                modes.append(("buy", f"{BASE}/en/property-for-sale?freetext={query.replace(' ', '+')}&property_type=condo&region_code=TH10"))

            for listing_type, url in modes:
                page = await ctx.new_page()
                ok = await safe_goto(page, url)
                if not ok:
                    await page.close()
                    continue

                await page.wait_for_timeout(2500)

                cards = await page.query_selector_all("[data-testid='listing-card-wrapper'], .listing-card, article.ListingCard")
                if not cards:
                    cards = await page.query_selector_all("[class*='listing'][class*='card'], [class*='ListingCard']")

                for card in cards[:12]:
                    try:
                        title_el = await card.query_selector("[class*='title'], h2, h3, [data-testid='listing-title']")
                        title = await title_el.inner_text() if title_el else ""

                        price_el = await card.query_selector("[class*='price'], [data-testid='price']")
                        price_text = await price_el.inner_text() if price_el else ""
                        price = parse_price_thb(price_text)

                        size_el = await card.query_selector("[class*='size'], [class*='area']")
                        size_text = await size_el.inner_text() if size_el else ""
                        size = parse_size(size_text)

                        bed_el = await card.query_selector("[class*='bed'], [class*='room']")
                        bed_text = await bed_el.inner_text() if bed_el else title
                        bedrooms = parse_bedrooms(bed_text) or parse_bedrooms(title)

                        floor_el = await card.query_selector("[class*='floor'], [class*='storey']")
                        floor_text = await floor_el.inner_text() if floor_el else None

                        link_el = await card.query_selector("a[href]")
                        href = await link_el.get_attribute("href") if link_el else ""
                        full_url = href if href.startswith("http") else BASE + href

                        img_el = await card.query_selector("img[src]")
                        img_url = await img_el.get_attribute("src") if img_el else None
                        if img_url and img_url.startswith("data:"):
                            img_url = await img_el.get_attribute("data-src") or None

                        if title or price:
                            results.append(listing_dict(title, listing_type, price, size, bedrooms, floor_text, full_url, img_url, PORTAL))
                    except Exception:
                        continue

                await page.close()
        finally:
            await browser.close()
    return results
