import asyncio
from playwright.async_api import async_playwright
URL = "file:///home/user/travelnest/index.html"
async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
        page = await b.new_page(viewport={"width":1440,"height":900})
        errs=[]
        page.on("pageerror", lambda e: errs.append(str(e)))
        await page.goto(URL + "#/trip/goa"); await page.wait_for_timeout(800)
        before = await page.inner_text("#wallet-amt")
        await page.locator('[data-book]').first.click(); await page.wait_for_timeout(400)
        await page.screenshot(path="shots/07_checkout.png")
        await page.click("#co-pay"); await page.wait_for_timeout(2000)
        await page.screenshot(path="shots/08_success.png")
        await page.click("#ok-receipt"); await page.wait_for_timeout(400)
        await page.screenshot(path="shots/09_receipt.png")
        await page.keyboard.press("Escape")
        after = await page.inner_text("#wallet-amt")
        print("wallet before:", before, "after:", after)
        # planner stop booking
        await page.goto(URL + "#/planner"); await page.wait_for_timeout(500)
        await page.locator('[data-stopbook]').first.click(); await page.wait_for_timeout(300)
        await page.click("#co-pay"); await page.wait_for_timeout(2000)
        await page.click("#ok-analytics"); await page.wait_for_timeout(800)
        await page.click('[data-tab="receipts"]'); await page.wait_for_timeout(300)
        rows = await page.locator('#rc-table tbody tr').count()
        print("receipt rows:", rows)
        await page.screenshot(path="shots/10_receipts_after.png", full_page=True)
        # check 'insufficient' path: set wallet low via top-up page not needed; check explore search
        await page.goto(URL + "#/explore"); await page.wait_for_timeout(400)
        await page.fill("#f-q", "kerala"); await page.wait_for_timeout(200)
        print("kerala results:", await page.locator('#grid .card').count())
        print("errors:", errs or "none")
        await b.close()
asyncio.run(main())
