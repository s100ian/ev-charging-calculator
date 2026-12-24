import type { Messages } from "../src/i18n/en";
import { test, expect, type Page } from "./test";

const CLOCK_TIME = "\\d{2}:\\d{2}";
const dayPrice = (page: Page, t: Messages) => page.getByLabel(`${t.day} ${t.pricePerKwh}`);
const nightPrice = (page: Page, t: Messages) => page.getByLabel(`${t.night} ${t.pricePerKwh}`);
/** Matches a whole text; the time in it can be today or tomorrow. */
const anyDay = (text: (day: "today" | "tomorrow") => string) =>
  new RegExp(`^(${text("today")}|${text("tomorrow")})$`);

const resultTile = (page: Page, label: string) =>
  page.locator(".result-tile", { has: page.getByText(label, { exact: true }) });
const resultValue = (page: Page, label: string) =>
  resultTile(page, label).locator(".result-value");
const powerValue = (page: Page) =>
  page.getByTestId("charging-power-group").locator(".slider-value");
const departureButton = (page: Page, name: string) =>
  page.getByTestId("departure-time-group").getByRole("button", { name, exact: true });
const setSinglePrice = async (page: Page, t: Messages, price: string) => {
  await page.getByRole("button", { name: t.singlePrice }).click();
  await page.locator("#price-per-kwh-input").fill(price);
};
const pickDepartureTime = async (page: Page, t: Messages, hour: string, minute: string) => {
  await departureButton(page, t.otherTime).click();
  const dialog = page.getByRole("dialog", { name: t.departureTime });
  await dialog.getByRole("listbox", { name: t.hour }).getByText(hour).click();
  await dialog.getByRole("listbox", { name: t.minutes }).getByText(minute).click();
  await expect(dialog.getByText(`${hour}:${minute}`, { exact: true })).toBeVisible();
  await dialog.getByRole("button", { name: t.done }).click();
  await expect(dialog).toBeHidden();
};

test.describe("EV Charging Calculator", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test("five quick taps on the title show the version for a moment", async ({ page, t }) => {
    const title = page.getByRole("heading", { name: t.appTitle });
    const version = page.getByTestId("version-toast").getByText(/\d+\.\d+\.\d+/);
    const firstLabel = page.getByRole("heading", { level: 2 }).first();
    await expect(version).toBeHidden();

    // The title takes two lines on a phone and one on a wide screen
    for (const width of [390, 1280]) {
      await page.setViewportSize({ width, height: 800 });
      await title.click({ clickCount: 5 });
      await expect(version).toBeVisible();
      await expect(version).toHaveCSS("opacity", "1");
      expect(await page.evaluate(() => getSelection()!.toString())).toBe("");

      const toastBox = (await version.boundingBox())!;
      expect(toastBox.y + toastBox.height).toBeLessThanOrEqual((await firstLabel.boundingBox())!.y);

      await expect(version).toBeHidden();
    }
  });

  test("the install banner keeps a margin on both sides", async ({ page, t }) => {
    await page.evaluate(() => window.dispatchEvent(new Event("beforeinstallprompt", { cancelable: true })));
    const banner = page.locator(".pwa-banner");
    await expect(banner).toContainText(t.installTitle);

    // 1rem on each side, until the banner reaches its full width
    for (const [width, bannerWidth] of [[320, 288], [390, 358], [1280, 720]]) {
      await page.setViewportSize({ width, height: 800 });
      const box = (await banner.boundingBox())!;
      expect(box.width).toBe(bannerWidth);
      expect(box.x).toBe((width - bannerWidth) / 2);
    }
  });

  test("default state renders correctly", async ({ page, t }) => {
    await expect(page.locator("h1")).toHaveText(t.appTitle);

    await expect(page.locator(".results-section h2")).toHaveText([t.results]);
    await expect(page.getByTestId("results").locator(".result-tile > span")).toHaveText([
      t.startCharging,
      t.readyAt,
      t.timeToTarget,
      t.chargingSpeed,
      t.currentRange,
      t.rangeAtTarget,
      t.energyNeeded,
      t.costToTarget,
    ]);
    await expect(resultValue(page, t.startCharging)).toHaveText(t.now);
    await expect(resultValue(page, t.readyAt)).toHaveText(/^\d{2}:\d{2}$/);
    await expect(resultValue(page, t.timeToTarget)).toHaveText(t.duration(9, 23));
    await expect(resultValue(page, t.chargingSpeed)).toHaveText(`${t.decimal("3.2")} %/h`);
    await expect(resultTile(page, t.chargingSpeed)).toContainText(`${t.decimal("12.8")} km/h`);
    await expect(resultValue(page, t.currentRange)).toHaveText("200 km");
    await expect(resultValue(page, t.rangeAtTarget)).toHaveText("320 km");
    await expect(resultTile(page, t.rangeAtTarget)).toContainText("+120 km");
    await expect(resultValue(page, t.energyNeeded)).toHaveText(`${t.decimal("21.6")} kWh`);
    await expect(page.getByTestId("total-range")).toContainText("400 km");
    await expect(page.getByTestId("soc-timeline")).toBeVisible();
    await expect(page.locator(".planning-summary")).toHaveText(
      anyDay((day) => t.planStartsNow("80%", day, CLOCK_TIME))
    );
    await expect(dayPrice(page, t)).toHaveValue(t.decimal("0.15458"));
    await expect(nightPrice(page, t)).toHaveValue(t.decimal("0.09226"));
    await expect(resultValue(page, t.costToTarget)).toHaveText(
      new RegExp(`^${t.money("\\d.\\d{2}", "€").replace(" ", "\\s")}$`)
    );
    await expect(page.getByTestId("cost-per-100-km")).toContainText(t.money("2.78", "€"));
    await expect(page.getByTestId("cost-per-100-km")).toContainText(t.money("1.66", "€"));
  });

  test("default prices fill in for a visitor without prices, but never replace set ones", async ({ page, t }) => {
    // Saved by a version without default prices
    await page.evaluate(() => {
      localStorage.clear();
      localStorage.setItem("dayNightTariff", "false");
      localStorage.setItem("currencySymbol", "€");
    });
    await page.reload();
    await expect(dayPrice(page, t)).toHaveValue(t.decimal("0.15458"));
    await expect(nightPrice(page, t)).toHaveValue(t.decimal("0.09226"));

    await setSinglePrice(page, t, "0.25");
    await page.reload();
    await expect(page.getByLabel(t.fixedTariffLabel("€"))).toHaveValue(t.decimal("0.25"));
    await expect(resultValue(page, t.costToTarget)).toHaveText(t.money("5.40", "€"));
  });

  test("input sections appear in order, starting with the car", async ({ page, t }) => {
    await expect(page.locator(".input-section h2")).toHaveText([
      t.carInformation,
      t.chargingDetails,
      t.chargePlanning,
    ]);

    const planning = page.locator(".charge-planning-container");
    await expect(planning.getByLabel(t.currentSoC)).toBeVisible();
    await expect(planning.getByLabel(t.targetSoC)).toBeVisible();
  });

  for (const width of [390, 768, 1280]) {
    test(`title sits close to the first section at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      const gap = await page.evaluate(
        () =>
          document.querySelector(".input-section")!.getBoundingClientRect().top -
          document.querySelector("h1")!.getBoundingClientRect().bottom
      );
      expect(gap).toBeCloseTo(24, 0);
    });
  }

  test("car information collapses to one row and stays collapsed after reload", async ({ page, t }) => {
    const toggle = page.getByRole("button", { name: t.carInformation });
    const summary = page.getByTestId("car-info-summary");
    const capacitySlider = page.getByTestId("usable-capacity-slider");

    // Expanded by default
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(summary).toHaveCount(0);

    await capacitySlider.fill("60");
    await toggle.click();
    await expect(capacitySlider).toBeHidden();
    await expect(summary).toContainText("60 kWh");
    await expect(summary).toContainText(t.consumptionValue(18));

    const [battery, consumption] = await Promise.all([
      summary.locator("> span").nth(0).boundingBox(),
      summary.locator("> span").nth(1).boundingBox(),
    ]);
    expect(battery?.y).toBe(consumption?.y);

    await page.reload();
    await expect(summary).toBeVisible();
    await expect(capacitySlider).toBeHidden();

    // The whole collapsed card opens it again, not only the heading
    await page.locator(".car-info-container").click({ position: { x: 40, y: 70 } });
    await expect(capacitySlider).toHaveValue("60");
    await page.reload();
    await expect(capacitySlider).toBeVisible();
  });

  test("charging details collapse on their own and stay collapsed after reload", async ({ page, t }) => {
    const summary = page.getByTestId("charging-details-summary");
    const powerSlider = page.getByTestId("charging-power-slider");

    // Expanded by default
    await expect(powerSlider).toBeVisible();
    await expect(summary).toHaveCount(0);

    await powerSlider.fill("7.4");
    await page.getByRole("button", { name: t.chargingDetails }).click();
    await expect(powerSlider).toBeHidden();
    await expect(summary).toContainText(`${t.decimal("7.4")} kW (32 A)`);
    await expect(summary).toContainText(t.dayNightSummary(t.money("0.15458", "€"), t.money("0.09226", "€")));
    await expect(page.getByTestId("usable-capacity-slider")).toBeVisible();

    await page.reload();
    await expect(summary).toBeVisible();
    await expect(powerSlider).toBeHidden();

    // The whole collapsed card opens it again, not only the heading
    await page.locator(".charging-details-container").click({ position: { x: 40, y: 70 } });
    await expect(powerSlider).toHaveValue("7.4");
    await setSinglePrice(page, t, "0.25");
    await page.getByRole("button", { name: t.chargingDetails }).click();
    await expect(summary).toContainText(`${t.money("0.25", "€")}/kWh`);
  });

  test("entering a tariff shows charging cost results", async ({ page, t }) => {
    await setSinglePrice(page, t, "0.25");
    await page.getByRole("button", { name: "€" }).click();

    await expect(resultValue(page, t.costToTarget)).toHaveText(t.money("5.40", "€"));
    await expect(page.getByTestId("cost-per-100-km")).toContainText(t.money("4.50", "€"));
  });

  test("currency buttons update displayed charging costs", async ({ page, t }) => {
    await setSinglePrice(page, t, "0.25");
    await page.getByRole("button", { name: "$" }).click();

    await expect(page.getByRole("button", { name: "$" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(resultValue(page, t.costToTarget)).toHaveText(t.money("5.40", "$"));
    await expect(page.getByTestId("cost-per-100-km")).toContainText(t.money("4.50", "$"));
  });

  test("cost to target updates from the current SoC", async ({ page, t }) => {
    await setSinglePrice(page, t, "0.25");
    await page.getByRole("button", { name: "€" }).click();
    await page.locator('[data-testid="current-soc-slider"]').fill("60");

    await expect(resultValue(page, t.costToTarget)).toHaveText(t.money("3.60", "€"));
  });

  test("charging cost settings persist after reload", async ({ page, t }) => {
    await setSinglePrice(page, t, "0.25");
    await page.getByRole("button", { name: "£" }).click();

    await page.reload();

    await expect(page.locator("#price-per-kwh-input")).toHaveValue(t.decimal("0.25"));
    await expect(page.getByRole("button", { name: "£" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(resultValue(page, t.costToTarget)).toHaveText(t.money("5.40", "£"));
  });

  test("planner inputs update planning results", async ({ page, t }) => {
    await page.locator('[data-testid="target-soc-slider"]').fill("90");

    await expect(resultValue(page, t.timeToTarget)).toHaveText(t.duration(12, 31));
    await expect(resultValue(page, t.energyNeeded)).toHaveText(`${t.decimal("28.8")} kWh`);
    await expect(resultValue(page, t.rangeAtTarget)).toHaveText("360 km");
    await expect(resultTile(page, t.rangeAtTarget)).toContainText("+160 km");
  });

  test("planner cost to target updates from target SoC", async ({ page, t }) => {
    await setSinglePrice(page, t, "0.25");
    await page.getByRole("button", { name: "€" }).click();
    await page.locator('[data-testid="target-soc-slider"]').fill("90");

    await expect(resultValue(page, t.costToTarget)).toHaveText(t.money("7.20", "€"));
  });

  test("departure time shows readiness and planner settings persist after reload", async ({ page, t }) => {
    const [departureHour, departureMinute] = await page.evaluate(() => {
      const future = new Date(Date.now() + 60 * 60 * 1000);
      const hours = String(future.getHours()).padStart(2, "0");
      const minutes = String(Math.floor(future.getMinutes() / 5) * 5).padStart(2, "0");

      return [hours, minutes];
    });

    await page.locator('[data-testid="target-soc-slider"]').fill("90");
    await pickDepartureTime(page, t, departureHour, departureMinute);

    const summary = page.locator(".planning-summary");
    await expect(summary).toHaveText(new RegExp(`^${t.planShort("\\d+%", "\\d+%")}$`));
    await expect(resultValue(page, t.startCharging)).toHaveText(t.now);

    await page.reload();

    await expect(page.locator('[data-testid="target-soc-slider"]')).toHaveValue(
      "90"
    );
    await expect(departureButton(page, `${departureHour}:${departureMinute}`)).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(summary).toHaveText(new RegExp(`^${t.planShort("\\d+%", "\\d+%")}$`));
  });

  test("scroll wheels set a departure time and close without a change", async ({ page, t }) => {
    await departureButton(page, "07:00").click();
    await departureButton(page, t.otherTime).click();
    const dialog = page.getByRole("dialog", { name: t.departureTime });
    const hour = dialog.getByRole("listbox", { name: t.hour });
    await expect(hour).toBeFocused();
    await expect.poll(() => hour.evaluate((wheel) => wheel.scrollTop)).toBe(7 * 44);

    await hour.hover();
    await page.mouse.wheel(0, 2 * 44);
    await expect(dialog.getByText("09:00", { exact: true })).toBeVisible();
    await page.keyboard.press("Escape");
    await expect(dialog).toBeHidden();
    await expect(departureButton(page, t.otherTime)).toBeFocused();
    await expect(departureButton(page, "07:00")).toHaveAttribute("aria-pressed", "true");

    await departureButton(page, t.otherTime).click();
    await page.mouse.click(5, 5);
    await expect(dialog).toBeHidden();

    await departureButton(page, t.otherTime).click();
    await page.keyboard.press("ArrowUp");
    await page.keyboard.press("Tab");
    await page.keyboard.press("End");
    await page.keyboard.press("Enter");
    await expect(departureButton(page, "06:55")).toHaveAttribute("aria-pressed", "true");
    // 08:00 was used longest ago, so it made room
    await expect(departureButton(page, "08:00")).toHaveCount(0);

    await page.reload();
    await expect(departureButton(page, "06:55")).toHaveAttribute("aria-pressed", "true");
    await expect(departureButton(page, "06:00")).toBeVisible();
    await expect(departureButton(page, "07:00")).toBeVisible();
  });

  for (const [width, height] of [
    [390, 844],
    [320, 460],
  ]) {
    test(`departure time popup keeps its buttons in view at ${width}x${height}`, async ({ page, t }) => {
      await page.setViewportSize({ width, height });
      await departureButton(page, t.otherTime).click();
      const dialog = page.getByRole("dialog");
      await expect(dialog.getByRole("button", { name: t.done })).toBeInViewport({ ratio: 1 });
      expect(await dialog.evaluate((el) => el.scrollWidth - el.clientWidth)).toBe(0);
    });
  }

  test("departure time with enough time schedules charging and shows it on the SoC timeline", async ({ page, t }) => {
    const [departureHour, departureMinute] = await page.evaluate(() => {
      const future = new Date(Date.now() + 20 * 60 * 60 * 1000);
      const hours = String(future.getHours()).padStart(2, "0");
      const minutes = String(Math.floor(future.getMinutes() / 5) * 5).padStart(2, "0");

      return [hours, minutes];
    });

    const timeline = page.locator('[data-testid="soc-timeline"]');
    await expect(timeline.getByText(new RegExp(`^${t.timelineReady(CLOCK_TIME)} · 80%$`))).toBeVisible();
    await expect(page.getByText(t.departureTime, { exact: true })).toBeVisible();

    await pickDepartureTime(page, t, departureHour, departureMinute);

    await expect(timeline).toBeVisible();
    await expect(page.locator(".planning-summary")).toHaveText(
      new RegExp(
        `^(${(["today", "tomorrow"] as const)
          .flatMap((startDay) =>
            (["today", "tomorrow"] as const).map((readyDay) =>
              t.planStartsLater(startDay, CLOCK_TIME, "80%", readyDay, `${departureHour}:${departureMinute}`)
            )
          )
          .join("|")})$`
      )
    );
    await expect(resultValue(page, t.startCharging)).toHaveText(/^\d{2}:\d{2}$/);
    await expect(resultValue(page, t.readyAt)).toHaveText(`${departureHour}:${departureMinute}`);
    await expect(timeline.getByText(`${t.timelineDepart(`${departureHour}:${departureMinute}`)} · 80%`)).toBeVisible();

    const chart = timeline.locator("svg");
    await chart.scrollIntoViewIfNeeded();
    const box = await chart.boundingBox();
    if (!box) throw new Error("timeline chart has no bounding box");

    // Hover at the right edge of the plot: departure, when the target is reached.
    await chart.hover({ position: { x: box.width - 22, y: box.height / 2 } });
    await expect(page.locator('[data-testid="soc-timeline-readout"]')).toContainText("80%");
    await expect(page.locator('[data-testid="soc-timeline-readout"]')).toContainText(t.timelineRange("320"));
  });

  test("names the day when charging finishes after today", async ({ page, t }) => {
    await page.clock.setFixedTime(new Date("2026-12-24T20:00:00"));
    await page.reload();

    await expect(page.locator(".planning-summary")).toHaveText(
      t.planStartsNow("80%", "tomorrow", "05:23")
    );
    await expect(resultTile(page, t.readyAt)).toContainText(t.dayLabel("tomorrow")!);
    await expect(resultTile(page, t.startCharging).locator(".result-detail")).toHaveCount(0);
  });

  test("a message replaces the chart when there is nothing to charge", async ({ page, t }) => {
    const summary = page.locator(".planning-summary");
    const timeline = page.getByTestId("soc-timeline");

    await page.getByTestId("current-soc-slider").fill("85");
    await expect(summary).toHaveText(t.planAlreadyThere("85%"));
    await expect(timeline).toHaveCount(0);

    await page.getByTestId("current-soc-slider").fill("50");
    await expect(timeline).toBeVisible();

    await page.getByTestId("charging-power-slider").fill("0");
    await expect(summary).toHaveText(t.planNoPower);
    await expect(timeline).toHaveCount(0);
  });

  test("raw planner target persists when current SoC rises above it", async ({ page }) => {
    const currentSoCSlider = page.locator('[data-testid="current-soc-slider"]');
    const targetSoCSlider = page.locator('[data-testid="target-soc-slider"]');

    await currentSoCSlider.fill("85");
    await expect(targetSoCSlider).toHaveValue("85");

    await page.reload();

    await expect(targetSoCSlider).toHaveValue("85");

    await currentSoCSlider.fill("50");

    await expect(targetSoCSlider).toHaveValue("80");
  });

  test("slider interaction updates results", async ({ page, t }) => {
    const chargingPowerSlider = page.locator('[data-testid="charging-power-slider"]');
    await chargingPowerSlider.fill("3.7");

    await expect(powerValue(page)).toContainText(`${t.decimal("3.7")} kW`);
    await expect(resultValue(page, t.chargingSpeed)).toHaveText(`${t.decimal("5.1")} %/h`);
  });

  test("button interaction updates results", async ({ page }) => {
    // Click "+" on usable battery capacity (default 72 -> 73)
    const capacityPlusButton = page
      .locator('[data-testid="usable-capacity-group"]')
      .locator("button", { hasText: "+" });
    await capacityPlusButton.click();

    // Total range should update: (73 / 18) * 100 ≈ 406 km
    const totalRange = page.getByTestId("total-range");
    await expect(totalRange).toContainText("406 km");
  });

  test("localStorage persistence", async ({ page, t }) => {
    // Change charging power via slider.
    const chargingPowerSlider = page.locator('[data-testid="charging-power-slider"]');
    await chargingPowerSlider.fill("4.6");

    // Verify the value took effect
    const chargingPower = powerValue(page);
    await expect(chargingPower).toContainText(`${t.decimal("4.6")} kW`);

    // Reload and verify persistence
    await page.reload();
    await expect(chargingPower).toContainText(`${t.decimal("4.6")} kW`);
  });

  test("theme follows the device color scheme", async ({ page }) => {
    const html = page.locator("html");

    await page.emulateMedia({ colorScheme: "dark" });
    await expect(html).toHaveAttribute("data-theme", "dark");

    await page.emulateMedia({ colorScheme: "light" });
    await expect(html).toHaveAttribute("data-theme", "light");

    await expect(page.locator(".theme-toggle")).toHaveCount(0);
  });

  test("current SoC slider change updates current range and range added", async ({ page, t }) => {
    await page.locator('[data-testid="current-soc-slider"]').fill("70");

    // (72 / 18) * 100 = 400 km total → 280 km now, 40 km more to reach 80%
    await expect(resultValue(page, t.currentRange)).toHaveText("280 km");
    await expect(resultTile(page, t.rangeAtTarget)).toContainText("+40 km");
  });

  test("charging speed reflects trickle charging at the current SoC", async ({ page, t }) => {
    const socSlider = page.locator('[data-testid="current-soc-slider"]');
    const speed = resultValue(page, t.chargingSpeed);
    const speedDetail = resultTile(page, t.chargingSpeed).locator(".result-detail");

    await socSlider.fill("98");
    await expect(speed).toHaveText(`${t.decimal("3.2")} %/h`);
    await expect(speedDetail).toHaveText(`${t.decimal("12.8")} km/h`);

    // From 99% the car charges at 1.15 kW; the configured power is unchanged.
    await socSlider.fill("99");
    await expect(powerValue(page)).toContainText(`${t.decimal("2.3")} kW`);
    await expect(speed).toHaveText(`${t.decimal("1.6")} %/h`);
    await expect(speedDetail).toHaveText(`${t.decimal("6.4")} km/h`);

    await socSlider.fill("100");
    await expect(speed).toHaveText(`${t.decimal("0.0")} %/h`);
    await expect(speedDetail).toHaveText(`${t.decimal("0.0")} km/h`);
  });

  // Values have to fit with wide system fonts too, whatever fonts this machine has
  for (const [width, font] of [320, 375, 390, 430, 768, 1200].flatMap((size) => [
    [size, "default"] as const,
    [size, "DejaVu Sans"] as const,
  ])) {
    test(`result tiles line up in every row at ${width}px (${font} font)`, async ({ page, t }) => {
      await page.setViewportSize({ width, height: 900 });
      if (font !== "default") {
        await page.addStyleTag({ content: `:root { font-family: "${font}", Verdana !important; }` });
      }
      await departureButton(page, "08:00").click();

      const tiles = await page.locator(".result-tile").evaluateAll((elements) =>
        elements.map((tile) => {
          const label = tile.querySelector("span")!;
          const box = tile.getBoundingClientRect();
          return {
            section: tile.closest(".results-section")!.querySelector("h2")!.textContent,
            top: Math.round(box.top),
            height: Math.round(box.height),
            valueTop: Math.round(tile.querySelector("strong")!.getBoundingClientRect().top),
            valueLines: Math.round(
              tile.querySelector("strong")!.getBoundingClientRect().height /
                parseFloat(getComputedStyle(tile.querySelector("strong")!).lineHeight)
            ),
            labelLines: Math.round(
              label.getBoundingClientRect().height / parseFloat(getComputedStyle(label).lineHeight)
            ),
          };
        })
      );

      const rowTops = new Set(tiles.map((tile) => tile.top));
      expect(rowTops.size).toBeGreaterThan(1);
      for (const top of rowTops) {
        const row = tiles.filter((tile) => tile.top === top);
        expect(new Set(row.map((tile) => tile.valueTop)).size).toBe(1);
        expect(new Set(row.map((tile) => tile.height)).size).toBe(1);
      }

      const results = tiles.filter((tile) => tile.section === t.results);
      expect(results.map((tile) => tile.labelLines)).toEqual(Array(8).fill(1));
      expect(results.map((tile) => tile.valueLines)).toEqual(Array(8).fill(1));
      expect(new Set(results.map((tile) => tile.top)).size).toBe(width < 700 ? 4 : 2);
    });
  }

  test("explains the slow last 1% only when charging past 99%", async ({ page, t }) => {
    const note = page.getByTestId("slow-phase-note");
    const targetSlider = page.getByTestId("target-soc-slider");

    await expect(page.getByText(t.chargingSpeed, { exact: true })).toHaveCount(1);
    await expect(note).toHaveCount(0);

    await targetSlider.fill("99");
    await expect(note).toHaveCount(0);

    // 1% of 72 kWh at 1.15 kW
    await targetSlider.fill("100");
    await expect(note).toHaveText(t.slowPhase(t.duration(0, 38)));
  });

  test("consumption slider change updates total range", async ({ page }) => {
    // totalRange = (72 / 20) * 100 = 360 km
    const consumptionSlider = page.locator('[data-testid="consumption-slider"]');
    await consumptionSlider.fill("20");

    const totalRange = page.getByTestId("total-range");
    await expect(totalRange).toContainText("360 km");
  });

  for (const width of [320, 360, 390]) {
    test(`quick-set chips do not overlap at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      // The lowest current SoC puts the target chips closest together
      await page.getByTestId("current-soc-slider").fill("0");

      const expectSeparateChips = async (groupTestId: string) => {
        const chips = page.getByTestId(groupTestId).locator(".slider-track-preset-label");
        await expect(chips).toHaveCount(3);
        const boxes = await chips.evaluateAll((elements) =>
          elements.map((element) => {
            const { left, right } = element.getBoundingClientRect();
            return { left, right };
          })
        );

        expect(boxes[1].left).toBeGreaterThan(boxes[0].right);
        expect(boxes[2].left).toBeGreaterThan(boxes[1].right);
      };

      await expectSeparateChips("target-presets-group");
      await expectSeparateChips("charging-power-presets-group");
      await page.getByRole("button", { name: "A", exact: true }).click();
      await expectSeparateChips("charging-power-presets-group");
    });
  }

  test("quick-set charging power updates charging power", async ({ page, t }) => {
    await page.getByRole("button", { name: t.decimal("7.4") }).click();

    const chargingPower = powerValue(page);
    await expect(chargingPower).toContainText(`${t.decimal("7.4")} kW`);
  });

  test("capacity - button decreases total range", async ({ page }) => {
    // Default: 400 km; after decrement: (71 / 18) * 100 ≈ 394 km
    const capacityMinusButton = page
      .locator('[data-testid="usable-capacity-group"]')
      .locator("button", { hasText: "-" });
    await capacityMinusButton.click();

    const totalRange = page.getByTestId("total-range");
    await expect(totalRange).toContainText("394 km");
  });

  test("charging power slider value updates when changed", async ({ page }) => {
    const chargingPowerSlider = page.locator('[data-testid="charging-power-slider"]');
    await chargingPowerSlider.fill("7.4");

    await expect(chargingPowerSlider).toHaveValue("7.4");
  });

  test.describe("day and night tariff", () => {
    test.beforeEach(async ({ page, t }) => {
      await page.clock.setFixedTime(new Date("2026-03-08T18:30:00"));
      await page.evaluate(() => localStorage.setItem("departureTime", "07:30"));
      await page.reload();
      await page.locator("#price-per-kwh-input").fill("0.15");
      await page.getByRole("button", { name: t.dayAndNight }).click();
    });

    test("splits the cost by the hours of the charge and persists after reload", async ({ page, t }) => {
      await expect(dayPrice(page, t)).toHaveValue(t.decimal("0.15"));
      await nightPrice(page, t).fill("");
      await expect(page.getByText(t.missingPriceHints.noNightPrice)).toBeVisible();
      await expect(resultTile(page, t.costToTarget)).toContainText(t.costProblems.noNightPrice);

      await nightPrice(page, t).fill("0,09");
      await expect(resultValue(page, t.costToTarget)).toHaveText(t.money("2.15", "€"));
      await expect(resultTile(page, t.costToTarget)).toContainText(t.averagePrice(t.money("0.100", "€")));
      await expect(page.getByTestId("cost-by-tariff").getByRole("row", { name: t.night })).toContainText(t.money("1.63", "€"));
      await expect(page.getByTestId("cost-by-tariff").getByRole("row", { name: t.day })).toContainText(t.money("0.52", "€"));
      await expect(page.getByTestId("soc-timeline").getByText(t.timelineNightHours("22:00", "06:00"))).toBeVisible();

      await page.reload();
      await expect(resultValue(page, t.costToTarget)).toHaveText(t.money("2.15", "€"));

      await page.getByRole("button", { name: t.singlePrice }).click();
      await expect(resultValue(page, t.costToTarget)).toHaveText(t.money("3.24", "€"));
      await expect(page.getByTestId("cost-by-tariff")).toBeHidden();
    });

    test("night hours are set with the scroll wheels", async ({ page, t }) => {
      await nightPrice(page, t).fill("0.09");
      await page.getByRole("button", { name: `${t.from} 22:00` }).click();
      const dialog = page.getByRole("dialog", { name: t.nightStarts });
      await expect(dialog.getByText(t.nightLengthUntil(t.duration(8, 0), "06:00"))).toBeVisible();
      await dialog.getByRole("listbox", { name: t.hour }).getByText("23").click();
      await expect(dialog.getByText(t.nightLengthUntil(t.duration(7, 0), "06:00"))).toBeVisible();
      await dialog.getByRole("button", { name: t.done }).click();

      await expect(dialog).toBeHidden();
      await expect(page.getByRole("button", { name: `${t.from} 23:00` })).toBeFocused();
      await expect(resultValue(page, t.costToTarget)).toHaveText(t.money("2.27", "€"));
    });

    for (const width of [320, 390]) {
      test(`prices sit side by side without overflow at ${width}px`, async ({ page, t }) => {
        await page.setViewportSize({ width, height: 844 });
        await nightPrice(page, t).fill("0.09");
        const day = await dayPrice(page, t).boundingBox();
        const night = await nightPrice(page, t).boundingBox();

        expect(night!.y).toBeCloseTo(day!.y, 0);
        expect(night!.x).toBeGreaterThanOrEqual(day!.x + day!.width);
        expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBe(width);
      });

      test(`night hours line up with the prices at ${width}px`, async ({ page, t }) => {
        await page.setViewportSize({ width, height: 844 });
        // Devices without Inter fall back to other fonts, some of them wider
        await page.addStyleTag({ content: ":root { font-family: Verdana, 'DejaVu Sans' }" });
        const priceInset = await page
          .locator("#night-price-per-kwh-input")
          .evaluate((input) => parseFloat(getComputedStyle(input).paddingLeft));

        for (const name of [`${t.from} 22:00`, `${t.to} 06:00`]) {
          const insets = await page.getByRole("button", { name }).evaluate((button) => {
            const text = document.createRange();
            text.selectNodeContents(button);
            const outer = button.getBoundingClientRect();
            const inner = text.getBoundingClientRect();
            return {
              left: inner.left - outer.left,
              right: outer.right - inner.right,
            };
          });

          expect(insets.left).toBeCloseTo(priceInset, 0);
          expect(insets.right).toBeCloseTo(priceInset, 0);
        }
      });
    }

    test("prices use the font of the page, which centers them like the hours", async ({ page }) => {
      const fontOf = (selector: string) =>
        page.locator(selector).evaluate((element) => getComputedStyle(element).fontFamily);

      const pageFont = await fontOf("body");
      expect(await fontOf("#price-per-kwh-input")).toBe(pageFont);
      expect(await fontOf("#night-price-per-kwh-input")).toBe(pageFont);
    });

    test("tariff controls have the same height in both modes", async ({ page, t }) => {
      const heights = (testIds: string[]) =>
        page.evaluate(
          (ids) =>
            ids.flatMap((id) =>
              [
                ...document.querySelectorAll(
                  `[data-testid="${id}"] :is(.text-input-wrapper, .unit-toggle, .departure-button)`
                ),
              ].map((element) => element.getBoundingClientRect().height)
            ),
          testIds
        );

      // The currency group, two prices and two night hours
      expect(await heights(["day-night-prices-group", "night-hours-group"])).toEqual([44, 44, 44, 44, 44]);

      const mode = page.getByRole("button", { name: t.singlePrice });
      expect((await mode.boundingBox())!.height).toBe(44);
      await mode.click();
      expect(await heights(["price-per-kwh-group"])).toEqual([44]);
    });
  });
});
