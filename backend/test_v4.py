import asyncio
from playwright.async_api import async_playwright
URL="file:///home/user/travelnest/index.html"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
        page=await b.new_page(viewport={"width":1440,"height":900})
        errs=[]
        page.on("pageerror", lambda e: errs.append("PAGEERROR "+str(e)))
        page.on("console", lambda m: errs.append("CONSOLE "+m.text) if m.type=="error" and "net::" not in m.text and "ERR_FILE" not in m.text else None)
        await page.goto(URL+"#/trip/goa"); await page.wait_for_timeout(3000)
        print("route path:", await page.locator('#trip-map path.route-road').count(), "| air:", await page.locator('#trip-map path.route-air').count())
        print("polaroids:", await page.locator('.polaroid').count())
        print("dir card:", (await page.inner_text('#dir-card'))[:160].replace('\n',' | '))
        await page.locator('.scenes').scroll_into_view_if_needed(); await page.wait_for_timeout(400)
        await page.screenshot(path="shots/v4_01_scenes.png")
        await page.locator('#trip-map').scroll_into_view_if_needed(); await page.wait_for_timeout(2800)
        await page.screenshot(path="shots/v4_02_route.png")
        await page.goto(URL+"#/trip/paris"); await page.wait_for_timeout(2500)
        await page.locator('#trip-map').scroll_into_view_if_needed(); await page.wait_for_timeout(2800)
        await page.screenshot(path="shots/v4_03_paris_air.png")
        await page.locator('.polaroid').first.click(); await page.wait_for_timeout(700)
        await page.screenshot(path="shots/v4_04_lightbox.png")
        print("errors:", errs or "none")
        await b.close()
asyncio.run(main())
