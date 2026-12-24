import { test, expect, type Page } from "./test";

const languageButton = (page: Page) => page.locator(".language-button");
const languageMenu = (page: Page) => page.locator(".language-menu");
const chooseLanguage = async (page: Page, name: string) => {
  await languageButton(page).click();
  await languageMenu(page).getByRole("button", { name }).click();
  await expect(languageMenu(page)).toBeHidden();
  await expect(languageButton(page)).toBeFocused();
};

test.describe("in a Bulgarian browser", () => {
  test.use({ locale: "bg-BG", viewport: { width: 390, height: 844 } });

  test("starts in Bulgarian with Bulgarian formats", async ({ page }) => {
    await page.goto("/");

    await expect(page.locator("html")).toHaveAttribute("lang", "bg");
    await expect(page).toHaveTitle("Калкулатор за зареждане");
    await expect(page.locator("h1")).toHaveText("Калкулатор за зареждане");
    await expect(page.getByTestId("results")).toContainText("21,6 kWh");
    await expect(page.getByTestId("results")).toContainText("9 ч 23 мин");
    await expect(page.locator("#price-per-kwh-input")).toHaveValue("0,15458");
  });

  test("leaves no English behind, whatever is switched on", async ({ page }) => {
    await page.goto("/");
    const expectNoEnglish = async () => {
      const text = await page.locator("#root").evaluate((root) =>
        [
          (root as HTMLElement).innerText,
          ...[...root.querySelectorAll("[aria-label], [aria-valuetext]")].flatMap((element) => [
            element.getAttribute("aria-label") ?? "",
            element.getAttribute("aria-valuetext") ?? "",
          ]),
        ].join("\n")
      );
      // Units and the name of the English language are the same in Bulgarian
      expect(text.replace(/kWh|kW|km|English/g, "").match(/[A-Za-z]{2,}/g)).toBeNull();
    };

    await expectNoEnglish();
    await page.getByRole("button", { name: "Единна цена" }).click();
    await page.locator("#price-per-kwh-input").fill("");
    await page.getByRole("button", { name: "07:00", exact: true }).click();
    await page.getByTestId("target-soc-slider").fill("100");
    await expectNoEnglish();
    await page.getByRole("button", { name: "Данни за автомобила" }).click();
    await page.getByRole("button", { name: "Зареждане", exact: true }).click();
    await expectNoEnglish();
    await page.getByRole("button", { name: "Друг" }).click();
    await expectNoEnglish();
  });

  test("a typed decimal comma stays a comma and still counts", async ({ page }) => {
    await page.goto("/");
    await page.getByRole("button", { name: "Единна цена" }).click();
    await page.locator("#price-per-kwh-input").fill("0,25");

    await expect(page.locator("#price-per-kwh-input")).toHaveValue("0,25");
    await expect(page.getByTestId("cost-per-100-km")).toContainText("4,50 €");
  });

  test("keeps the chosen language and the inputs after a reload", async ({ page }) => {
    await page.goto("/");
    await page.getByTestId("current-soc-slider").fill("30");
    await chooseLanguage(page, "English");

    await expect(page.locator("h1")).toHaveText("EV Charging Calculator");
    await expect(page.getByTestId("current-soc-slider")).toHaveValue("30");
    await page.reload();
    await expect(page.locator("h1")).toHaveText("EV Charging Calculator");
    await expect(page.getByTestId("current-soc-slider")).toHaveValue("30");
  });

  test("the menu stays under its button, and a tap outside only closes it", async ({ page }) => {
    await page.goto("/");
    await languageButton(page).click();
    const button = (await languageButton(page).boundingBox())!;
    const menu = (await languageMenu(page).boundingBox())!;
    expect(menu.y).toBeCloseTo(button.y + button.height + 6, 0);
    expect(menu.x + menu.width).toBeCloseTo(button.x + button.width, 0);
    expect(menu.x).toBeGreaterThanOrEqual(0);

    const slider = page.getByTestId("usable-capacity-slider");
    const value = await slider.inputValue();
    const box = (await slider.boundingBox())!;
    await page.mouse.click(box.x + 5, box.y + box.height / 2);
    await expect(languageMenu(page)).toBeHidden();
    await expect(slider).toHaveValue(value);

    await languageButton(page).click();
    await page.keyboard.press("Tab");
    await page.keyboard.press("Tab");
    await expect(languageMenu(page)).toBeHidden();
  });

  // Devices without Inter fall back to other fonts, some of them wider
  for (const [width, font] of [320, 340, 360, 390, 430, 700, 768, 900, 1200].flatMap((size) => [
    [size, "default"] as const,
    [size, "DejaVu Sans"] as const,
  ])) {
    test(`fits at ${width}px (${font} font)`, async ({ page }) => {
      await page.setViewportSize({ width, height: 844 });
      await page.goto("/");
      if (font !== "default") {
        await page.addStyleTag({ content: `:root { font-family: "${font}", Verdana !important; }` });
      }
      await page.getByTestId("current-soc-slider").fill("30");
      await expect(page.getByTestId("results")).toContainText("15 ч 39 мин");

      const overflowing = await page.evaluate(() => [
        ...(document.documentElement.scrollWidth > window.innerWidth ? ["page"] : []),
        ...[...document.querySelectorAll(".result-tile")].flatMap((tile) => {
          const box = tile.getBoundingClientRect();
          return [...tile.querySelectorAll("*")]
            .filter((element) => element.textContent !== "")
            .filter((element) => {
              const range = document.createRange();
              range.selectNodeContents(element);
              const text = range.getBoundingClientRect();
              return text.left < box.left || text.right > box.right;
            })
            .map((element) => element.textContent);
        }),
      ]);
      expect(overflowing).toEqual([]);
    });
  }
});

test.describe("in a browser with another language", () => {
  test.use({ locale: "de-DE" });

  test("starts in English and offers Bulgarian", async ({ page }) => {
    await page.goto("/");
    await expect(page.locator("h1")).toHaveText("EV Charging Calculator");

    await languageButton(page).click();
    await expect(
      languageMenu(page).getByRole("button", { pressed: true })
    ).toHaveText("English");
    await page.keyboard.press("Escape");
    await chooseLanguage(page, "Български");
    await expect(page.locator("h1")).toHaveText("Калкулатор за зареждане");
  });
});
