import asyncio
from playwright.async_api import async_playwright
URL="file:///home/user/travelnest/index.html"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
        page=await b.new_page(viewport={"width":1440,"height":900})
        errs=[]
        page.on("pageerror", lambda e: errs.append(str(e)))
        await page.goto(URL+"#/planner"); await page.wait_for_timeout(1800)
        await page.locator('.plan-map').first.scroll_into_view_if_needed()
        await page.screenshot(path="shots/v3_08_planner_map.png")
        await page.goto(URL+"#/analytics/trips"); await page.wait_for_timeout(1800)
        await page.screenshot(path="shots/v3_09_trips_map.png")
        await page.goto(URL+"#/trip/bali"); await page.wait_for_timeout(2000)
        await page.locator('#trip-map').scroll_into_view_if_needed(); await page.wait_for_timeout(400)
        await page.screenshot(path="shots/v3_10_trip_map.png")
        print("errors:", errs or "none")
        await b.close()
asyncio.run(main())
