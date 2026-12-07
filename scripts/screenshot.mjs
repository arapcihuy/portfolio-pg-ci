import { chromium } from "@playwright/test";
import { mkdir } from "node:fs/promises";

const baseURL = process.env.BASE_URL ?? "http://127.0.0.1:3100";
const outDir = "docs";
await mkdir(outDir, { recursive: true });

const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 1000 }, deviceScaleFactor: 2 });

await page.goto(baseURL, { waitUntil: "networkidle" });
await page.getByRole("heading", { name: "Application Tracker" }).waitFor();
await page.screenshot({ path: `${outDir}/screenshot.png`, fullPage: true });

const mobile = await browser.newPage({
  viewport: { width: 390, height: 844 },
  deviceScaleFactor: 2,
});
await mobile.goto(baseURL, { waitUntil: "networkidle" });
await mobile.screenshot({ path: `${outDir}/screenshot-mobile.png`, fullPage: true });

await browser.close();
console.log(`[screenshot] wrote ${outDir}/screenshot.png and ${outDir}/screenshot-mobile.png`);
