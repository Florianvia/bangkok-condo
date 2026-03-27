"""RentHub scraper — renthub.in.th (location only)"""

from __future__ import annotations
from playwright.async_api import async_playwright
from . import new_context, safe_goto, parse_price_thb, parse_size, parse_bedrooms, listing_dict

PORTAL = "RentHub"
BASE = "https://www.renthub.in.th"


async def scrape_renthub(query: str, mode: str = "both") -> list[dict]:
    # RentHub is rent-only
    if mode == "buy":
        return []
    results = []
    async with async_playwright() as pw:
        browser, ctx = await new_context(pw)
        try:
            url = f"{BASE}/en?q={query.replace(' ', '%20')}&property_type=condo"
            page = await ctx.new_page()
            ok = await safe_goto(page, url)
            if not ok:
                await page.close()
                return results

            await page.wait_for_timeout(2500)

            cards = await page.query_selector_all(
                "[class*='room-card'], [class*='listing'], [class*='property-item'], .room-item"
            )
            if not cards:
                cards = await page.query_selector_all("a[href*='/room/'], a[href*='/condo/']")

            for card in cards[:12]:
                try:
                    title_el = await card.query_selector("h2, h3, [class*='title'], [class*='name']")
                    title = await title_el.inner_text() if title_el else ""

                    price_el = await card.query_selector("[class*='price'], [class*='rent']")
                    price_text = await price_el.inner_text() if price_el else ""
                    price = parse_price_thb(price_text)

                    size_el = await card.query_selector("[class*='size'], [class*='area']")
                    size_text = await size_el.inner_text() if size_el else ""
                    size = parse_size(size_text)

                    bed_el = await card.query_selector("[class*='bed'], [class*='room']")
                    bed_text = await bed_el.inner_text() if bed_el else title
                    bedrooms = parse_bedrooms(bed_text) or parse_bedrooms(title)

                    href = await card.get_attribute("href") if await card.get_attribute("href") else ""
                    if not href:
                        link_el = await card.query_selector("a[href]")
                        href = await link_el.get_attribute("href") if link_el else ""
                    full_url = href if href.startswith("http") else BASE + href

                    img_el = await card.query_selector("img[src]:not([src*='data:'])")
                    img_url = await img_el.get_attribute("src") if img_el else None

                    if title or price:
                        results.append(listing_dict(title, "rent", price, size, bedrooms, None, full_url, img_url, PORTAL))
                except Exception:
                    continue

            await page.close()
        finally:
            await browser.close()
    return results
