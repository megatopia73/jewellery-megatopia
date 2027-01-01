import { chromium } from "playwright";
import assert from "node:assert/strict";
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args: ["--enable-unsafe-swiftshader"],
});
const page = await browser.newPage({ viewport: { width: 1024, height: 720 } });
page.setDefaultTimeout(45000);
const errors = [];
async function capture(name) {
  if (!process.env.TEST_SHOTS) return;
  await page.waitForTimeout(650);
  await page.screenshot({
    path: process.env.TEST_SHOTS + "/" + name + ".jpg",
    quality: 94,
  });
}
page.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
page.on("pageerror", (e) => errors.push(e.message));
const button = (name) => page.getByRole("button", { name, exact: true });
async function chapter(index) {
  await page.evaluate((n) => scrollTo(0, innerHeight * n), index);
  await page.waitForFunction(
    (n) => Math.abs(scrollY / innerHeight - n) < 0.005,
    index,
  );
}
async function hold(ritual) {
  const el = page.locator('[data-ritual="' + ritual + '"]');
  await el.hover();
  await page.mouse.down();
  if (ritual === "lift") await page.mouse.move(515, 305, { steps: 4 });
  await page.waitForFunction(
    (key) =>
      Number(
        getComputedStyle(document.documentElement).getPropertyValue("--" + key),
      ) > 0.8,
    ritual,
  );
  await capture(ritual);
  await page.mouse.up();
  console.log("Passed", ritual);
}
try {
  await page.goto(process.env.BASE_URL || "http://127.0.0.1:3000");
  await page.waitForSelector(".site.ready");
  assert.equal(await page.locator(".still").count(), 0);
  await capture("hero");
  await hold("eclipse");
  await chapter(2);
  await button("View Emerald").click();
  await hold("cut");
  await page.locator(".cutText .under").click();
  assert.equal(await button("Emerald").getAttribute("aria-pressed"), "true");
  await button("Loupe").click();
  await page.mouse.move(388, 240);
  assert.equal(await button("Loupe").getAttribute("aria-pressed"), "true");
  await capture("loupe");
  await page.keyboard.press("Escape");
  await chapter(3.48);
  await hold("join");
  await chapter(5);
  await hold("lift");
  await page.waitForSelector(".spec");
  await page.keyboard.press("Escape");
  await chapter(6);
  await page.mouse.move(725, 285);
  await page.mouse.down();
  await page.mouse.move(342, 495, { steps: 5 });
  await page.mouse.up();
  if (process.env.TEST_SHOTS) {
    await chapter(6.36);
    await capture("seal");
    await chapter(6);
  }
  await page.locator(".finale button").click();
  for (const index of [0, 2, 5, 7]) {
    const tile = page.locator(".card").nth(index);
    await tile.evaluate((el) => el.scrollIntoView({ block: "center" }));
    await tile.hover({ position: { x: 100, y: 110 } });
    await tile.locator("canvas.live").waitFor();
    await capture("item" + index);
    assert.equal(await page.locator("canvas.live").count(), 1);
  }
  assert.deepEqual(errors, []);
  console.log(
    "Passed crystal transfer, optical loupe, campaign inspection and 3D catalogue.",
  );
} finally {
  if (errors.length) console.log(errors);
  await browser.close();
}
