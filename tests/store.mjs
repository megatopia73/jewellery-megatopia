import { chromium } from "playwright";
import assert from "node:assert/strict";
const args = process.env.LIVE
  ? ["--enable-unsafe-swiftshader"]
  : ["--disable-webgl"];
const browser = await chromium.launch({
  executablePath: process.env.CHROMIUM_PATH || "/usr/bin/chromium",
  args,
});
const errors = [];
const p = await browser.newPage({
  viewport: process.env.MOBILE
    ? { width: 390, height: 844 }
    : { width: 1280, height: 800 },
  reducedMotion: "reduce",
});
p.on("pageerror", (e) => errors.push(e.message));
p.on("console", (m) => {
  if (m.type() === "error") errors.push(m.text());
});
p.setDefaultTimeout(35000);
const click = (selector) => p.locator(selector).first().click();
const press = (name) =>
  p.getByRole("button", { name, exact: true }).first().click();
const check = (text) =>
  p.getByText(text, { exact: true }).first().waitFor({ state: "visible" });
try {
  await p.goto(process.env.BASE_URL || "http://127.0.0.1:3000");
  await p.waitForSelector(".site.ready", { state: "attached" });
  if (process.env.LIVE) assert.equal(await p.locator(".still").count(), 0);
  await click(".heroFoot .arrows button:last-child");
  await check("Orbit No. 07");
  await click(".heroFoot .arrows button:first-child");
  await click(".hero .inspect");
  await check("Personal engraving");
  await press("18K Rose Gold");
  await press("Ruby");
  await p.getByLabel("Size", { exact: true }).selectOption("8");
  await click(".spec summary");
  await p.getByLabel("Engraving", { exact: true }).fill("Megatopia");
  await press("Save piece");
  await click(".buy button");
  await check("Shopping bag");
  await press("Increase quantity");
  await check("$9,620");
  await p.reload();
  await p.waitForSelector(".site.ready", { state: "attached" });
  await click(".labTop .bagLink");
  await check("$9,620");
  await press("Decrease quantity");
  await check("Saved pieces (1)");
  await press("Demo checkout");
  for (const s of [
    "Full name",
    "Email",
    "Street address",
    "City",
    "Postal code",
    "Country",
  ]) {
    await p
      .getByRole("textbox", { name: s, exact: true })
      .fill(s === "Email" ? "test@example.com" : "Test");
  }
  await click(".checkout .primary");
  await check("Order preview");
  await press("Return home");
  await click("header .bagLink");
  await check("Your bag is empty.");
  await press("Continue exploring");
  await p.getByLabel("Search jewellery").fill("pendant");
  assert.equal(await p.locator(".card").count(), 1);
  await p.getByLabel("Filter by metal").selectOption("0");
  await press("Clear filters");
  await p.getByLabel("Sort", { exact: true }).selectOption("Highest price");
  assert.equal(
    await p.locator(".card .serif").first().textContent(),
    "Eclipse Bracelet",
  );
  await click(".card");
  await p.getByRole("heading", { name: "Eclipse Bracelet" }).waitFor();
  await p.keyboard.press("Escape");
  await p.waitForSelector(".grid");
  await press("Close");
  await click(".hero .primary");
  await p.waitForFunction(() => Math.abs(scrollY - innerHeight) < 2);
  assert.deepEqual(errors, []);
  console.log(
    "Passed product navigation, customisation, saved pieces, bag persistence, demo checkout, catalogue filters and gallery navigation.",
  );
} finally {
  console.log(errors);
  await browser.close();
}
