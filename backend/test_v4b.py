import asyncio
from playwright.async_api import async_playwright
URL="file:///home/user/travelnest/index.html"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
        page=await b.new_page(viewport={"width":1440,"height":900})
        errs=[]
        page.on("pageerror", lambda e: errs.append("PAGEERROR "+str(e)))
        page.on("console", lambda m: errs.append("CONSOLE "+m.text) if m.type=="error" and "ERR_FILE" not in m.text else None)
        await page.goto(URL+"#/trip/goa"); await page.wait_for_timeout(2500)
        print("goa polaroids:", await page.locator('.polaroid').count())
        await page.locator('#trip-map').scroll_into_view_if_needed(); await page.wait_for_timeout(2800)
        await page.screenshot(path="shots/v4_05_layers.png")
        await page.goto(URL+"#/trip/bora"); await page.wait_for_timeout(2500)
        print("bora polaroids:", await page.locator('.polaroid').count(), "| scenes section:", await page.locator('.scenes').count())
        await page.locator('#trip-map').scroll_into_view_if_needed(); await page.wait_for_timeout(2500)
        await page.screenshot(path="shots/v4_06_bora.png")
        print("errors:", errs or "none")
        await b.close()
asyncio.run(main())
