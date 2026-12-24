import { test, expect } from "@playwright/test";

test.describe("EV Charging Calculator", () => {
  test.beforeEach(async ({ page }) => {
    await page.goto("/");
    await page.evaluate(() => localStorage.clear());
    await page.reload();
  });

  test("default state renders correctly", async ({ page }) => {
    await expect(page.locator("h1")).toHaveText("EV Charging Calculator");

    const resultValues = page.locator(".result-value");
    const speedDetail = page.locator(".result-detail").nth(1);
    await expect(resultValues).toHaveCount(12);
    const planningResultValues = page.locator(
      '[data-testid="planning-results"] .result-value'
    );
    const costResultValues = page.locator('[data-testid="cost-results"] .result-value');

    await expect(resultValues.nth(0)).toHaveText("200 km"); // Current range
    await expect(resultValues.nth(1)).toHaveText("2.30 kW"); // Charging power
    await expect(resultValues.nth(2)).toHaveText("3.2 %/h"); // Charging speed %
    await expect(speedDetail).toHaveText("12.8 km/h"); // Charging speed km
    await expect(resultValues.nth(3)).toHaveText("400 km"); // Total range
    await expect(planningResultValues.nth(0)).toHaveText("9h 23m");
    await expect(planningResultValues.nth(2)).toHaveText("21.6 kWh");
    await expect(planningResultValues.nth(3)).toHaveText("21.6 kWh");
    await expect(planningResultValues.nth(4)).toHaveText("320 km");
    await expect(planningResultValues.nth(5)).toHaveText("120 km"); // Range added
    await expect(planningResultValues.nth(1)).toHaveText(/\d{2}:\d{2}/);
    await expect(costResultValues.nth(0)).toHaveText("—");
    await expect(costResultValues.nth(1)).toHaveText("—");
  });

  test("input sections appear in order, starting with the car", async ({ page }) => {
    await expect(page.locator(".input-section h2")).toHaveText([
      "Car Information",
      "Charging Details",
      "Charge Planning",
    ]);

    const planning = page.locator(".charge-planning-container");
    await expect(planning.getByLabel("Current SoC (%)")).toBeVisible();
    await expect(planning.getByLabel("Target SoC (%)")).toBeVisible();
  });

  test("car information collapses to one row and stays collapsed after reload", async ({ page }) => {
    const toggle = page.getByRole("button", { name: "Car Information" });
    const summary = page.getByTestId("car-info-summary");
    const capacitySlider = page.getByTestId("usable-capacity-slider");

    // Expanded by default
    await expect(toggle).toHaveAttribute("aria-expanded", "true");
    await expect(summary).toHaveCount(0);

    await capacitySlider.fill("60");
    await toggle.click();
    await expect(capacitySlider).toBeHidden();
    await expect(summary).toContainText("60 kWh");
    await expect(summary).toContainText("18 kWh/100km");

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

  test("charging details collapse on their own and stay collapsed after reload", async ({ page }) => {
    const summary = page.getByTestId("charging-details-summary");
    const powerSlider = page.getByTestId("charging-power-slider");

    // Expanded by default
    await expect(powerSlider).toBeVisible();
    await expect(summary).toHaveCount(0);

    await powerSlider.fill("7.4");
    await page.getByRole("button", { name: "Charging Details" }).click();
    await expect(powerSlider).toBeHidden();
    await expect(summary).toContainText("7.4 kW (32 A)");
    await expect(summary).toContainText("No tariff set");
    await expect(page.getByTestId("usable-capacity-slider")).toBeVisible();

    await page.reload();
    await expect(summary).toBeVisible();
    await expect(powerSlider).toBeHidden();

    // The whole collapsed card opens it again, not only the heading
    await page.locator(".charging-details-container").click({ position: { x: 40, y: 70 } });
    await expect(powerSlider).toHaveValue("7.4");
    await page.getByLabel("Fixed tariff (€/kWh)").fill("0.25");
    await page.getByRole("button", { name: "Charging Details" }).click();
    await expect(summary).toContainText("€0.25/kWh");
  });

  test("entering a tariff shows charging cost results", async ({ page }) => {
    await page.locator("#price-per-kwh-input").fill("0.25");
    await page.getByRole("button", { name: "€" }).click();

    const costResultValues = page.locator('[data-testid="cost-results"] .result-value');

    await expect(costResultValues.nth(0)).toHaveText("€5.40");
    await expect(costResultValues.nth(1)).toHaveText("€4.50 / 100 km");
  });

  test("currency buttons update displayed charging costs", async ({ page }) => {
    await page.locator("#price-per-kwh-input").fill("0.25");
    await page.getByRole("button", { name: "$" }).click();

    const costResultValues = page.locator('[data-testid="cost-results"] .result-value');

    await expect(page.getByRole("button", { name: "$" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(costResultValues.nth(0)).toHaveText("$5.40");
    await expect(costResultValues.nth(1)).toHaveText("$4.50 / 100 km");
  });

  test("cost to target updates from the current SoC", async ({ page }) => {
    await page.locator("#price-per-kwh-input").fill("0.25");
    await page.getByRole("button", { name: "€" }).click();
    await page.locator('[data-testid="current-soc-slider"]').fill("60");

    const costResultValues = page.locator('[data-testid="cost-results"] .result-value');

    await expect(costResultValues.nth(0)).toHaveText("€3.60");
  });

  test("charging cost settings persist after reload", async ({ page }) => {
    await page.locator("#price-per-kwh-input").fill("0.25");
    await page.getByRole("button", { name: "£" }).click();

    await page.reload();

    const costResultValues = page.locator('[data-testid="cost-results"] .result-value');

    await expect(page.locator("#price-per-kwh-input")).toHaveValue("0.25");
    await expect(page.getByRole("button", { name: "£" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    await expect(costResultValues.nth(0)).toHaveText("£5.40");
  });

  test("planner inputs update planning results", async ({ page }) => {
    await page.locator('[data-testid="target-soc-slider"]').fill("90");

    const planningResultValues = page.locator(
      '[data-testid="planning-results"] .result-value'
    );

    await expect(planningResultValues.nth(0)).toHaveText("12h 31m");
    await expect(planningResultValues.nth(2)).toHaveText("28.8 kWh");
    await expect(planningResultValues.nth(3)).toHaveText("28.8 kWh");
    await expect(planningResultValues.nth(4)).toHaveText("360 km");
    await expect(planningResultValues.nth(5)).toHaveText("160 km");
  });

  test("planner cost to target updates from target SoC", async ({ page }) => {
    await page.locator("#price-per-kwh-input").fill("0.25");
    await page.getByRole("button", { name: "€" }).click();
    await page.locator('[data-testid="target-soc-slider"]').fill("90");

    const costResultValues = page.locator('[data-testid="cost-results"] .result-value');

    await expect(costResultValues.nth(0)).toHaveText("€7.20");
  });

  test("departure time shows readiness and planner settings persist after reload", async ({ page }) => {
    const [departureHour, departureMinute] = await page.evaluate(() => {
      const future = new Date(Date.now() + 60 * 60 * 1000);
      const hours = String(future.getHours()).padStart(2, "0");
      const minutes = String(Math.floor(future.getMinutes() / 5) * 5).padStart(2, "0");

      return [hours, minutes];
    });

    await page.locator('[data-testid="target-soc-slider"]').fill("90");
    await page.locator("#departure-hour-select").selectOption(departureHour);
    await page.locator("#departure-minute-select").selectOption(departureMinute);

    const planningResultValues = page.locator(
      '[data-testid="planning-results"] .result-value'
    );

    await expect(planningResultValues.nth(6)).toHaveText("No");
    await expect(planningResultValues.nth(7)).toHaveText(/\d+ %/);
    await expect(planningResultValues.nth(8)).toHaveText(/\d+ %/);

    await page.reload();

    await expect(page.locator('[data-testid="target-soc-slider"]')).toHaveValue(
      "90"
    );
    await expect(page.locator("#departure-hour-select")).toHaveValue(departureHour);
    await expect(page.locator("#departure-minute-select")).toHaveValue(departureMinute);
    await expect(planningResultValues.nth(6)).toHaveText("No");
  });

  test("departure time with enough time schedules charging and shows the SoC timeline", async ({ page }) => {
    const [departureHour, departureMinute] = await page.evaluate(() => {
      const future = new Date(Date.now() + 20 * 60 * 60 * 1000);
      const hours = String(future.getHours()).padStart(2, "0");
      const minutes = String(Math.floor(future.getMinutes() / 5) * 5).padStart(2, "0");

      return [hours, minutes];
    });

    const timeline = page.locator('[data-testid="soc-timeline"]');
    await expect(timeline).toHaveCount(0);

    await page.locator("#departure-hour-select").selectOption(departureHour);
    await page.locator("#departure-minute-select").selectOption(departureMinute);

    await expect(timeline).toBeVisible();
    await expect(page.locator(".planning-summary")).toHaveText(
      new RegExp(`^Charging starts at \\d{2}:\\d{2} and reaches 80% right at departure, ${departureHour}:${departureMinute}\\.$`)
    );
    await expect(
      page.locator('[data-testid="planning-results"] .result-tile', { hasText: "Start charging" })
    ).toBeVisible();
    await expect(timeline.getByText(`Depart ${departureHour}:${departureMinute} · 80%`)).toBeVisible();

    const chart = timeline.locator("svg");
    await chart.scrollIntoViewIfNeeded();
    const box = await chart.boundingBox();
    if (!box) throw new Error("timeline chart has no bounding box");

    // Hover at the right edge of the plot: departure, when the target is reached.
    await chart.hover({ position: { x: box.width - 22, y: box.height / 2 } });
    await expect(page.locator('[data-testid="soc-timeline-readout"]')).toContainText("80%");
    await expect(page.locator('[data-testid="soc-timeline-readout"]')).toContainText("320 km range");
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

  test("slider interaction updates results", async ({ page }) => {
    const chargingPowerSlider = page.locator('[data-testid="charging-power-slider"]');
    await chargingPowerSlider.fill("3.7");

    // Charging power should update to the selected kW value.
    const chargingPower = page.locator(".result-value").nth(1);
    await expect(chargingPower).toHaveText("3.70 kW");
  });

  test("button interaction updates results", async ({ page }) => {
    // Click "+" on usable battery capacity (default 72 -> 73)
    const capacityPlusButton = page
      .locator('[data-testid="usable-capacity-group"]')
      .locator("button", { hasText: "+" });
    await capacityPlusButton.click();

    // Total range should update: (73 / 18) * 100 ≈ 406 km
    const totalRange = page.locator(".result-value").nth(3);
    await expect(totalRange).toHaveText("406 km");
  });

  test("localStorage persistence", async ({ page }) => {
    // Change charging power via slider.
    const chargingPowerSlider = page.locator('[data-testid="charging-power-slider"]');
    await chargingPowerSlider.fill("4.6");

    // Verify the value took effect
    const chargingPower = page.locator(".result-value").nth(1);
    await expect(chargingPower).toHaveText("4.60 kW");

    // Reload and verify persistence
    await page.reload();
    await expect(chargingPower).toHaveText("4.60 kW");
  });

  test("theme follows the device color scheme", async ({ page }) => {
    const html = page.locator("html");

    await page.emulateMedia({ colorScheme: "dark" });
    await expect(html).toHaveAttribute("data-theme", "dark");

    await page.emulateMedia({ colorScheme: "light" });
    await expect(html).toHaveAttribute("data-theme", "light");

    await expect(page.locator(".theme-toggle")).toHaveCount(0);
  });

  test("current SoC slider change updates current range and range added", async ({ page }) => {
    await page.locator('[data-testid="current-soc-slider"]').fill("70");

    // (72 / 18) * 100 = 400 km total → 280 km now, 40 km more to reach 80%
    await expect(page.locator(".result-value").nth(0)).toHaveText("280 km");
    await expect(
      page.locator('[data-testid="planning-results"] .result-value').nth(5)
    ).toHaveText("40 km");
  });

  test("charging speed reflects trickle charging at the current SoC", async ({ page }) => {
    const socSlider = page.locator('[data-testid="current-soc-slider"]');
    const resultValues = page.locator(".result-value");
    const speedDetail = page.locator(".result-detail").nth(1);

    await socSlider.fill("98");
    await expect(resultValues.nth(2)).toHaveText("3.2 %/h");
    await expect(speedDetail).toHaveText("12.8 km/h");

    // From 99% the car charges at 1.15 kW; the configured power is unchanged.
    await socSlider.fill("99");
    await expect(resultValues.nth(1)).toHaveText("2.30 kW");
    await expect(resultValues.nth(2)).toHaveText("1.6 %/h");
    await expect(speedDetail).toHaveText("6.4 km/h");

    await socSlider.fill("100");
    await expect(resultValues.nth(2)).toHaveText("0.0 %/h");
    await expect(speedDetail).toHaveText("0.0 km/h");
  });

  for (const width of [320, 390, 768, 1200]) {
    test(`result tiles line up in every row at ${width}px`, async ({ page }) => {
      await page.setViewportSize({ width, height: 900 });
      await page.locator("#departure-hour-select").selectOption("08");

      const tiles = await page.locator(".result-tile").evaluateAll((elements) =>
        elements.map((tile) => {
          const label = tile.querySelector("span")!;
          const box = tile.getBoundingClientRect();
          return {
            section: tile.closest(".results-section")!.querySelector("h2")!.textContent,
            top: Math.round(box.top),
            height: Math.round(box.height),
            valueTop: Math.round(tile.querySelector("strong")!.getBoundingClientRect().top),
            labelLines: Math.round(
              label.getBoundingClientRect().height / parseFloat(getComputedStyle(label).lineHeight)
            ),
          };
        })
      );

      const rowTops = new Set(tiles.map((tile) => tile.top));
      expect(rowTops.size).toBeGreaterThan(2);
      for (const top of rowTops) {
        const row = tiles.filter((tile) => tile.top === top);
        expect(new Set(row.map((tile) => tile.valueTop)).size).toBe(1);
        expect(new Set(row.map((tile) => tile.height)).size).toBe(1);
      }

      const results = tiles.filter((tile) => tile.section === "Results");
      expect(results.map((tile) => tile.labelLines)).toEqual([1, 1, 1, 1]);
      expect(new Set(results.map((tile) => tile.top)).size).toBe(width < 700 ? 2 : 1);
    });
  }

  test("explains the slow last 1% only when charging past 99%", async ({ page }) => {
    const note = page.getByTestId("slow-phase-note");
    const targetSlider = page.getByTestId("target-soc-slider");

    await expect(page.getByText("Charging speed", { exact: true })).toHaveCount(1);
    await expect(note).toHaveCount(0);

    await targetSlider.fill("99");
    await expect(note).toHaveCount(0);

    // 1% of 72 kWh at 1.15 kW
    await targetSlider.fill("100");
    await expect(note).toHaveText("The last 1% charges slowly and takes about 38m.");
  });

  test("consumption slider change updates total range", async ({ page }) => {
    // totalRange = (72 / 20) * 100 = 360 km
    const consumptionSlider = page.locator('[data-testid="consumption-slider"]');
    await consumptionSlider.fill("20");

    const totalRange = page.locator(".result-value").nth(3);
    await expect(totalRange).toHaveText("360 km");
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

  test("quick-set charging power updates charging power", async ({ page }) => {
    await page.getByRole("button", { name: "7.4" }).click();

    const chargingPower = page.locator(".result-value").nth(1);
    await expect(chargingPower).toHaveText("7.40 kW");
  });

  test("capacity - button decreases total range", async ({ page }) => {
    // Default: 400 km; after decrement: (71 / 18) * 100 ≈ 394 km
    const capacityMinusButton = page
      .locator('[data-testid="usable-capacity-group"]')
      .locator("button", { hasText: "-" });
    await capacityMinusButton.click();

    const totalRange = page.locator(".result-value").nth(3);
    await expect(totalRange).toHaveText("394 km");
  });

  test("charging power slider value updates when changed", async ({ page }) => {
    const chargingPowerSlider = page.locator('[data-testid="charging-power-slider"]');
    await chargingPowerSlider.fill("7.4");

    await expect(chargingPowerSlider).toHaveValue("7.4");
  });
});
