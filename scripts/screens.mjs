import { chromium } from "playwright";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM || "/usr/bin/chromium",
});
const page = await browser.newPage({
  baseURL: process.env.SITE_URL || "http://localhost:3000",
});
for (const width of [1440, 390]) {
  await page.setViewportSize({ width, height: 900 });
  for (const route of process.argv.slice(2)) {
    await page.goto(route, { waitUntil: "networkidle" });
    await page.screenshot({
      path: "/tmp/" + width + route.replaceAll("/", "-") + ".png",
    });
    console.log(
      route,
      width,
      await page.title(),
      await page.evaluate(() => document.body.scrollWidth),
    );
  }
}
await browser.close();
