import asyncio, sys
from playwright.async_api import async_playwright
URL = "file:///home/user/travelnest/index.html"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader","--ignore-gpu-blocklist"])
        ctx = await b.new_context(viewport={"width":1440,"height":900})
        page = await ctx.new_page()
        errors = []
        page.on("console", lambda m: errors.append(f"[{m.type}] {m.text}") if m.type in ("error","warning") else None)
        page.on("pageerror", lambda e: errors.append(f"[pageerror] {e}"))
        await page.goto(URL)
        await page.wait_for_timeout(2500)
        await page.screenshot(path="shots/01_home.png")
        webgl = await page.evaluate("!!document.querySelector('#globe canvas')")
        print("globe canvas:", webgl)
        await page.goto(URL + "#/explore"); await page.wait_for_timeout(800)
        await page.screenshot(path="shots/02_explore.png")
        print("cards:", await page.locator('#grid .card').count())
        await page.goto(URL + "#/trip/bali"); await page.wait_for_timeout(2000)
        await page.screenshot(path="shots/03_trip.png", full_page=False)
        await page.goto(URL + "#/planner"); await page.wait_for_timeout(800)
        await page.screenshot(path="shots/04_planner.png")
        await page.goto(URL + "#/analytics"); await page.wait_for_timeout(1000)
        await page.screenshot(path="shots/05_analytics.png", full_page=True)
        await page.click('[data-tab="receipts"]'); await page.wait_for_timeout(300)
        await page.screenshot(path="shots/06_receipts.png", full_page=True)
        print("\n".join(errors) or "NO CONSOLE ERRORS")
        await b.close()
asyncio.run(main())
