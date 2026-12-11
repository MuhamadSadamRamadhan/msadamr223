const { chromium, firefox, webkit } = require("playwright");
const assert = require("node:assert/strict");
const fs = require("node:fs");
const { AxeBuilder } = require("@axe-core/playwright");
const base = process.env.QA_URL || "http://127.0.0.1:3188";
const ids = [
  "dashboard",
  "mwt",
  "ngobras",
  "fgd",
  "apar",
  "pengamanan",
  "sterilisasi",
  "spill-kit",
];
(async () => {
  const name = process.argv[2] || "chromium",
    engine = { chromium, firefox, webkit }[name],
    result = { engine: name, checks: [], viewports: [], errors: [] };
  const browser = await engine.launch(
    name === "chromium"
      ? {
          executablePath: process.env.CHROME_PATH || "/usr/bin/chromium",
          args: ["--no-sandbox"],
        }
      : name === "webkit" && process.env.WEBKIT_EXECUTABLE
        ? { executablePath: process.env.WEBKIT_EXECUTABLE }
        : {},
  );
  const context = await browser.newContext({
    viewport: { width: 1440, height: 900 },
  });
  const page = await context.newPage();
  page.setDefaultTimeout(9000);
  page.on("pageerror", (e) => result.errors.push(e.message));
  try {
    await page.goto(new URL("/#album-spill-kit", base).href);
    const spillAlbum = page.locator("#album-spill-kit");
    await page.locator("#boot").waitFor({ state: "hidden" });
    assert.ok(await spillAlbum.isVisible());
    assert.equal(await page.locator("#tab-spill-kit").getAttribute("aria-selected"), "true");
    assert.equal(await spillAlbum.locator(".photo-link").count(), 7);
    await spillAlbum.locator(".photo-link").first().click();
    for (let i = 0; i < 7; i++) {
      await page.locator("#viewer-img").evaluate(image => image.decode());
      assert.match(await page.locator("#viewer-img").getAttribute("src"), /spill-dg-/);
      if (i < 6) await page.keyboard.press("ArrowRight");
    }
    await page.keyboard.press("Escape");
    result.checks.push("direct #album-spill-kit entry and seven full-size photos");
    await page.goto(base);
    await page.locator("#boot").waitFor({ state: "hidden" });
    await page.waitForFunction(
      () => document.querySelector("#metric").value === "2.032",
    );
    assert.equal(await page.locator(".cover-slide").count(), 9);
    await page.locator(".slide-next").click();
    assert.match(await page.locator(".slide-count").innerText(), /2 \/ 9/);
    result.checks.push("carousel");
    const projects = await page
      .locator(".index-link")
      .evaluateAll((els) => els.map((e) => e.hash.slice(1)));
    assert.deepEqual(projects, ids);
    await page.locator(".menu summary").click();
    await page.locator('.menu-list a[href="#dashboard"]').click();
    assert.ok(page.url().endsWith("#dashboard"));
    for (const [id, total] of [190, 266, 2032, 176, 78, 99, 19, 7].entries()) {
      await page.locator("#series").selectOption(String(id));
      assert.equal(
        (await page.locator("#metric").innerText()).replaceAll(".", ""),
        String(total),
      );
    }
    await page.locator("#series").selectOption("2");
    await page.locator("#month").selectOption("6");
    await page.locator("#chart-type").selectOption("bars");
    assert.equal(await page.locator("#metric").innerText(), "42");
    await page.locator(".chart-point").focus();
    assert.match(await page.locator("#readout").innerText(), /42 laporan/);
    result.checks.push("chart 8 totals and partial December, both chart types");
    for (const [key, count] of [
      ["apar", 7],
      ["pengamanan", 8],
      ["sterilisasi", 5],
      ["spill-kit", 9],
    ]) {
      const select = page.locator("#select-" + key);
      assert.equal(await select.locator("option").count(), count + 1);
      for (let i = 1; i <= count; i++) {
        await select.selectOption({ index: i });
        assert.equal(
          await page.locator("#" + (await select.inputValue())).getAttribute("open"),
          "",
        );
      }
      if (["spill-kit", "pengamanan"].includes(key))
        assert.ok(
          (await page.locator("#" + key + " .equipment-deck article").count()) >
            0,
        );
    }
    result.checks.push("29 location panels");
    assert.equal(await page.locator("#sterilisasi .route-module").count(), 0);
    await page.selectOption("#select-sterilisasi", "sterilisasi-lokasi-1");
    assert.equal(await page.locator("#vehicle").isVisible(), false);
    assert.match(await page.locator("#sterilisasi-lokasi-1").innerText(), /barrier/);
    await page.selectOption("#select-sterilisasi", "sterilisasi-lokasi-2");
    assert.ok(await page.locator("#vehicle").isVisible());
    result.checks.push("217 barrier notes, other area controls");
    await page.locator("#gallery-view").click();
    assert.equal(
      await page.locator("html").getAttribute("data-gallery"),
      "space",
    );
    assert.equal(await page.locator(".tabs a").count(), 8);
    assert.equal(await page.locator("#album-spill-kit .photo-link").count(), 7);
    for (const tab of await page.locator(".tabs a").all()) {
      await tab.click();
      const hash = await tab.getAttribute("href");
      assert.ok(await page.locator(hash).isVisible());
    }
    const first = page.locator("#album-tim .photo-link").first();
    await first.click();
    assert.ok(await page.locator("#viewer").evaluate((d) => d.open));
    await page.keyboard.press("ArrowRight");
    assert.equal(await page.locator("#viewer-count").innerText(), "2 / 9");
    await page.keyboard.press("Escape");
    assert.ok(await first.evaluate((e) => e === document.activeElement));
    result.checks.push("8 albums, 3D, lightbox keyboard/focus");
    for (let i = 0; i < 6; i++) await page.locator("#mode").click();
    assert.equal(await page.locator(".pin-spacer").count(), 2);
    await page.locator("#mode").click();
    assert.equal(await page.locator(".pin-spacer").count(), 0);
    await page.reload();
    await page.waitForFunction(
      () => document.documentElement.dataset.mode === "executive",
    );
    result.checks.push("mode persistence and pin cleanup");
    await page.locator("#mode").click();
    await page.emulateMedia({ reducedMotion: "reduce" });
    await page.waitForFunction(() => !document.querySelector(".pin-spacer"));
    assert.equal(await page.locator(".pin-spacer").count(), 0);
    await page.locator("[data-gp-letter]").nth(2).click();
    await page.waitForTimeout(150);
    assert.ok(page.url().includes("#"));
    assert.equal(await page.locator(".portal-curtain").count(), 0);
    result.checks.push("reduced motion, portal entry");
    for (const width of [360, 390, 768, 1024, 1440, 1920]) {
      await page.setViewportSize({ width, height: 850 });
      await page.evaluate(() => window.scrollTo(0, 0));
      await page.waitForTimeout(120);
      const overflow = await page.evaluate(
        () => document.documentElement.scrollWidth - innerWidth,
      );
      assert.ok(overflow <= 1, "overflow " + width + ": " + overflow);
      if (width === 390) {
        await page.locator(".menu summary").click();
        await page.locator('.menu-list a[href="#tim"]').click();
        assert.ok(page.url().endsWith("#tim"));
        await page.locator(".brand").click();
        await page.screenshot({ path: "mobile-" + name + ".jpg" });
      }
      result.viewports.push({ width, overflow });
    }
    assert.deepEqual(
      await page
        .locator('a[href^="#"]')
        .evaluateAll((els) =>
          els
            .filter((e) => !document.getElementById(e.hash.slice(1)))
            .map((e) => e.hash),
        ),
      [],
    );
    if (name === "chromium") {
      const urls = await page.evaluate(() => [
        ...new Set(
          [...document.images]
            .map((i) => i.getAttribute("src"))
            .filter(Boolean)
            .concat(
              [...document.querySelectorAll("a.photo-link")].map((e) => e.href),
            ),
        ),
      ]);
      for (const url of urls)
        assert.ok((await page.request.get(new URL(url, base).href)).ok(), url);
      result.imagesChecked = urls.length;
      const axe = await new AxeBuilder({ page })
        .withTags(["wcag2a", "wcag2aa", "wcag21aa"])
        .analyze();
      result.axe = axe.violations.map((v) => ({
        id: v.id,
        nodes: v.nodes
          .map((n) => ({ target: n.target, reason: n.failureSummary }))
          .slice(0, 5),
        total: v.nodes.length,
      }));
    }
    assert.deepEqual(result.errors, []);
    result.success = true;
  } catch (e) {
    result.failure = e.stack;
    process.exitCode = 1;
  } finally {
    await browser.close();
    fs.writeFileSync("qa-" + name + ".json", JSON.stringify(result, null, 2));
    console.log(JSON.stringify(result).slice(0, 1500));
  }
})().catch((e) => {
  console.error(e.message);
  process.exitCode = 1;
});
