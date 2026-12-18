// Take screenshots of `vite preview` with Playwright (system Chromium) and print the console log.
// Usage: node scripts/screenshots.mjs [baseUrl]   -> .shots/*.png
import { chromium } from "playwright-core";
import { mkdirSync, existsSync } from "node:fs";
import { homedir } from "node:os";

const base = process.argv[2] ?? "http://localhost:4180/";
const exe = `${homedir()}/.cache/ms-playwright/chromium-1259/chrome-linux64/chrome`;
if (!existsSync(exe)) throw new Error(`Chromium tidak ditemukan: ${exe}`);
mkdirSync(".shots", { recursive: true });

const browser = await chromium.launch({
  executablePath: exe,
  args: ["--use-gl=angle", "--use-angle=swiftshader", "--enable-unsafe-swiftshader", "--ignore-gpu-blocklist", "--no-sandbox"],
});
const logs = [];
const hook = (page, tag) => {
  page.on("console", (m) => logs.push(`[${tag}] console.${m.type()}: ${m.text()}`));
  page.on("pageerror", (e) => logs.push(`[${tag}] pageerror: ${e.message}`));
  page.on("requestfailed", (r) => logs.push(`[${tag}] requestfailed: ${r.url()}`));
  page.on("request", (r) => { if (!r.url().startsWith(base) && !r.url().startsWith("data:") && !r.url().startsWith("blob:")) logs.push(`[${tag}] EXTERNAL request: ${r.url()}`); });
};
const settle = (page, ms = 1800) => page.waitForTimeout(ms);

// ---- desktop 1366x768
{
  const page = await browser.newPage({ viewport: { width: 1366, height: 768 } });
  hook(page, "desktop");
  await page.goto(base);
  await page.waitForSelector(".loading", { state: "detached", timeout: 30000 });
  await settle(page, 2500);
  await page.screenshot({ path: ".shots/01-awal.png" });

  console.log("awal: <details> terbuka =", await page.locator(".list details[open]").count(), "| item Elektronik terlihat =", await page.locator(".list section li button").count());
  await page.getByRole("button", { name: "NodeMCU ESP-32S" }).click();
  await settle(page, 2500);
  await page.screenshot({ path: ".shots/02-nodemcu.png" });
  await page.locator(".list summary", { hasText: "Kabel jumper" }).click();
  await page.waitForTimeout(300);
  await page.screenshot({ path: ".shots/11-dropdown-jumper.png" });
  await page.locator(".list summary", { hasText: "Kabel jumper" }).click();
  // tur: hanya Elektronik
  const visited = [];
  await page.keyboard.press("Escape");
  for (let i = 0; i < 8; i++) {
    await page.getByRole("button", { name: "Komponen berikutnya" }).click();
    visited.push(await page.locator(".info-card h2").innerText());
  }
  console.log("tur Berikutnya x8:", visited.join(" > "));
  console.log("tur menyentuh Jumper/Peraga?", visited.some((t) => /Jumper|Ember|Penanda|triplek|Siku|Corong|Label/.test(t)));

  await page.getByRole("button", { name: "Probe AJ-SR04M dan kabelnya" }).click();
  await settle(page, 2500);
  await page.screenshot({ path: ".shots/03-probe-aj-sr04m.png" });

  // zoom roda mouse ke arah kursor, lalu kembali
  await page.mouse.move(683, 400);
  await page.mouse.wheel(0, -400);
  await settle(page, 1200);
  await page.screenshot({ path: ".shots/04-zoom-roda.png" });

  // tur berurutan dan pencarian
  await page.getByRole("button", { name: "Berikutnya" }).click();
  console.log("Berikutnya ->", await page.locator(".info-card h2").innerText());
  await page.getByRole("button", { name: "Sebelumnya" }).click();
  console.log("Sebelumnya ->", await page.locator(".info-card h2").innerText());
  await page.getByPlaceholder("Cari komponen").fill("echo");
  console.log("cari 'echo' ->", (await page.locator(".list li button").allInnerTexts()).join(" | "));
  await page.getByPlaceholder("Cari komponen").fill("");

  // hover + klik langsung pada kanvas (bukan lewat daftar)
  await page.keyboard.press("Escape");
  await settle(page, 2500);
  await page.screenshot({ path: ".shots/05-setelah-esc.png" });
  const box = await page.locator("canvas").first().boundingBox();
  const picks = [];
  {
    // klik jumper langsung di model -> dropdown Kabel jumper terbuka
    await page.getByRole("button", { name: "Lihat semua" }).click();
    await settle(page, 2000);
    let found = null;
    outer: for (let gy = 0.3; gy <= 0.7; gy += 0.02) for (let gx = 0.3; gx <= 0.7; gx += 0.02) {
      await page.mouse.move(box.x + box.width * gx, box.y + box.height * gy);
      await page.waitForTimeout(25);
      if (await page.locator(".tip.on").count()) {
        const t = await page.locator(".tip").innerText();
        if (/^Jumper/.test(t)) { found = [gx, gy, t]; break outer; }
      }
    }
    if (found) {
      console.log("jumper ditemukan di model:", found[2], "| dropdown tertutup sebelum klik:", (await page.locator(".list summary", { hasText: "Kabel jumper" }).evaluate((e) => !e.parentElement.open)));
      await page.mouse.click(box.x + box.width * found[0], box.y + box.height * found[1]);
      await settle(page, 2000);
      console.log("setelah klik model: dropdown Kabel jumper terbuka =", await page.locator(".list summary", { hasText: "Kabel jumper" }).evaluate((e) => e.parentElement.open), "| item aktif:", await page.locator(".list li button.active").innerText());
      await page.screenshot({ path: ".shots/12-klik-jumper-model.png" });
      await page.getByRole("button", { name: "Komponen berikutnya" }).click();
      console.log("Berikutnya dari jumper ->", await page.locator(".info-card h2").innerText());
    } else console.log("jumper tidak ditemukan lewat hover");
    await page.keyboard.press("Escape");
    await settle(page, 1500);
  }
  for (let gy = 0.2; gy <= 0.9; gy += 0.1) for (let gx = 0.2; gx <= 0.9; gx += 0.1) {
    await page.mouse.move(box.x + box.width * gx, box.y + box.height * gy);
    await page.waitForTimeout(60);
    const t = await page.locator(".tip.on").count() ? (await page.locator(".tip").innerText()) : null;
    if (t) picks.push([gx.toFixed(1), gy.toFixed(1), t]);
  }
  console.log("hover pada kanvas (titik: judul):", picks.length, picks.slice(0, 6).map((p) => p.join(" ")).join(" | "));
  if (picks.length) {
    const [gx, gy, t] = picks[Math.floor(picks.length / 2)];
    await page.mouse.move(box.x + box.width * gx, box.y + box.height * gy);
    await page.waitForTimeout(100);
    await page.screenshot({ path: ".shots/06-hover.png" });
    await page.mouse.click(box.x + box.width * gx, box.y + box.height * gy);
    await settle(page, 2500);
    console.log("klik kanvas ->", await page.locator(".info-card h2").innerText().catch(() => "(tidak ada panel)"), "| diharapkan:", t);
    await page.screenshot({ path: ".shots/07-klik-kanvas.png" });
    // seret kamera tidak boleh mengubah pilihan
    const before = await page.locator(".info-card h2").innerText().catch(() => "");
    await page.mouse.move(box.x + box.width * 0.5, box.y + box.height * 0.5);
    await page.mouse.down();
    await page.mouse.move(box.x + box.width * 0.6, box.y + box.height * 0.45, { steps: 8 });
    await page.mouse.up();
    await settle(page, 1200);
    const after = await page.locator(".info-card h2").innerText().catch(() => "");
    console.log("seret kamera: pilihan sebelum/sesudah =", JSON.stringify(before), JSON.stringify(after));
    // klik ruang kosong (pojok kiri atas kanvas)
    await page.mouse.click(box.x + 24, box.y + 120);
    await settle(page, 600);
    console.log("klik ruang kosong -> panel kartu:", await page.locator(".info-card").count());
  }
  await page.close();
}

// ---- HP 390px
{
  const ctx = await browser.newContext({ viewport: { width: 390, height: 844 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true });
  const page = await ctx.newPage();
  hook(page, "hp");
  await page.goto(base);
  await page.waitForSelector(".loading", { state: "detached", timeout: 30000 });
  await settle(page, 2500);
  await page.screenshot({ path: ".shots/08-hp-awal.png" });
  await page.getByRole("button", { name: "Komponen", exact: true }).click();
  await settle(page, 500);
  await page.screenshot({ path: ".shots/09-hp-daftar.png" });
  console.log("HP laci: <details> terbuka =", await page.locator(".list details[open]").count());
  await page.getByRole("button", { name: "NodeMCU ESP-32S" }).click();
  await settle(page, 3000);
  await page.screenshot({ path: ".shots/10-hp-nodemcu.png" });
  await page.getByRole("button", { name: "Komponen", exact: true }).click();
  await page.locator(".list summary", { hasText: "Peraga" }).click();
  await settle(page, 500);
  await page.screenshot({ path: ".shots/13-hp-laci-peraga.png" });
  await ctx.close();
}
await browser.close();
console.log("--- log console ---");
console.log(logs.length ? logs.join("\n") : "(kosong: tidak ada console.*, pageerror, requestfailed, atau request eksternal)");
