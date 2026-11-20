import asyncio, re
from playwright.async_api import async_playwright
URL="file:///home/user/travelnest/index.html"
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(args=["--use-gl=swiftshader","--enable-unsafe-swiftshader"])
        page=await b.new_page(viewport={"width":1440,"height":900})
        errs=[]
        page.on("pageerror", lambda e: errs.append(str(e)))
        found=[]
        for route in ["#/","#/explore","#/trip/goa","#/planner","#/analytics"]:
            await page.goto(URL+route); await page.wait_for_timeout(900)
            txt=await page.inner_text("body")
            for m in re.finditer(r".{0,30}demo.{0,30}", txt, re.I): found.append(route+" :: "+m.group(0))
        await page.goto(URL+"#/trip/goa"); await page.wait_for_timeout(700)
        await page.locator('[data-book]').first.click(); await page.wait_for_timeout(400)
        co=await page.inner_text(".modal")
        print("checkout pay text:", "Pay" in co, "| payments note:", "simulated" in co)
        await page.click("#co-pay"); await page.wait_for_timeout(2000)
        await page.click("#ok-receipt"); await page.wait_for_timeout(400)
        rt=await page.inner_text(".receipt-paper")
        print("receipt header ok:", "RECEIPT" in rt and "DEMO" not in rt)
        print("visible 'demo' hits:", found or "none")
        print("errors:", errs or "none")
        await b.close()
asyncio.run(main())
