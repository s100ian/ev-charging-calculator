import type { Messages } from "../src/i18n/en";
import { test, expect, type Page } from "./test";

test.use({ viewport: { width: 390, height: 844 }, hasTouch: true, isMobile: true });

const makeCar = (id: number, name = "") => ({
  id,
  name,
  usableCapacity: 40 + id,
  consumption: 15,
  currentSoC: 10 + id,
  targetSoC: 80,
});

const openWithCars = async (page: Page, cars: ReturnType<typeof makeCar>[]) => {
  await page.goto("/");
  await page.evaluate((stored) => {
    localStorage.clear();
    localStorage.setItem("cars", JSON.stringify(stored));
  }, cars);
  await page.reload();
};

/** A slow drag with one finger, let go at the end. */
const swipe = async (page: Page, y: number, fromX: number, toX: number, toY = y) => {
  const session = await page.context().newCDPSession(page);
  const touch = (type: "touchStart" | "touchMove" | "touchEnd", points: { x: number; y: number }[]) =>
    session.send("Input.dispatchTouchEvent", { type, touchPoints: points });
  const steps = 12;

  await touch("touchStart", [{ x: fromX, y }]);
  for (let step = 1; step <= steps; step += 1) {
    await touch("touchMove", [
      { x: fromX + ((toX - fromX) * step) / steps, y: y + ((toY - y) * step) / steps },
    ]);
    await page.waitForTimeout(16);
  }
  await touch("touchEnd", []);
};

const position = (page: Page) => page.locator(".car-nav [role=status]");
const addCard = (page: Page) => page.locator("button.add-car-card");
const editButton = (page: Page, t: Messages, name: string) =>
  page.getByRole("button", { name: t.editCarNamed(name), exact: true });

/** The distance between the middle of a card and the middle of the screen. */
const getOffCenter = (page: Page, index: number) =>
  page.locator(".car-slide").nth(index).evaluate((slide) => {
    const box = slide.getBoundingClientRect();
    return Math.round(Math.abs(box.left + box.width / 2 - window.innerWidth / 2));
  });
const expectCentered = (page: Page, index: number) =>
  expect.poll(() => getOffCenter(page, index)).toBeLessThanOrEqual(1);

test.describe("several cars", () => {
  test("swiping shows the next car and its results, and ends at the add card", async ({ page, t }) => {
    await openWithCars(page, [makeCar(1, "Van"), makeCar(2, "Taxi")]);
    const planning = page.locator(".charge-planning-container");
    await expect(planning.locator("h2")).toHaveText(`${t.chargePlanning} · Van`);

    await swipe(page, 170, 320, 120);
    await expect(position(page)).toHaveText(t.carPosition("Taxi", 2, 2));
    await expect(planning.locator("h2")).toHaveText(`${t.chargePlanning} · Taxi`);
    await expect(page.getByTestId("current-soc-slider")).toHaveValue("12");
    await expectCentered(page, 1);

    await swipe(page, 170, 320, 120);
    await expect(position(page)).toHaveText(t.addCar);
    await expect(planning).toBeHidden();
    await expect(page.getByTestId("results")).toBeHidden();
    await expectCentered(page, 2);

    // And back
    await swipe(page, 170, 120, 320);
    await expect(position(page)).toHaveText(t.carPosition("Taxi", 2, 2));
    await expect(planning).toBeVisible();

    await page.reload();
    await expect(position(page)).toHaveText(t.carPosition("Taxi", 2, 2));
    await expectCentered(page, 1);
  });

  test("dragging a slider or scrolling the page does not change the car", async ({ page, t }) => {
    await openWithCars(page, [makeCar(1, "Van"), makeCar(2, "Taxi")]);
    const slider = page.getByTestId("usable-capacity-slider").first();
    const box = (await slider.boundingBox())!;

    await swipe(page, box.y + box.height / 2, box.x + box.width * 0.8, box.x + box.width * 0.2);
    await expect(slider).not.toHaveValue("41");
    await swipe(page, 400, 200, 190, 200);
    await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(100);

    await page.waitForTimeout(300);
    await expect(position(page)).toHaveText(t.carPosition("Van", 1, 2));
    expect(await getOffCenter(page, 0)).toBeLessThanOrEqual(1);
  });

  test("the first car can be named and a second one added", async ({ page, t }) => {
    await page.goto("/");
    await expect(page.locator(".charge-planning-container h2")).toHaveText(t.chargePlanning);
    await editButton(page, t, t.defaultCarName(1)).click();
    const dialog = page.getByRole("dialog", { name: t.editCar });
    await expect(dialog.getByLabel(t.carName)).toBeFocused();
    await expect(dialog.getByRole("button", { name: t.deleteCar })).toBeHidden();
    await dialog.getByLabel(t.carName).fill("Van");
    await page.keyboard.press("Enter");
    await expect(dialog).toBeHidden();
    await expect(editButton(page, t, "Van")).toBeFocused();

    await page.locator(".car-nav-button").last().click();
    await expectCentered(page, 1);
    await addCard(page).click();
    await expect(position(page)).toHaveText(t.carPosition(t.defaultCarName(2), 2, 2));
    await expectCentered(page, 1);
    // Still there after the scrolling has come to rest
    await page.waitForTimeout(300);
    await expect(position(page)).toHaveText(t.carPosition(t.defaultCarName(2), 2, 2));
    await expect(editButton(page, t, t.defaultCarName(2))).toBeFocused();
  });

  test("two cars cannot have the same name", async ({ page, t }) => {
    await openWithCars(page, [makeCar(1, "Van"), makeCar(2)]);
    await page.locator(".car-nav-button").last().click();
    await editButton(page, t, t.defaultCarName(2)).click();
    const dialog = page.getByRole("dialog", { name: t.editCar });
    const done = dialog.getByRole("button", { name: t.done });

    await dialog.getByLabel(t.carName).fill(" van");
    await expect(dialog.getByText(t.carNameTaken("van"))).toBeVisible();
    await expect(done).toBeDisabled();
    await page.keyboard.press("Enter");
    await expect(dialog).toBeVisible();

    await dialog.getByLabel(t.carName).fill("Van 2");
    await done.click();
    await expect(position(page)).toHaveText(t.carPosition("Van 2", 2, 2));
  });

  test("deleting asks first, and is not offered for the only car", async ({ page, t }) => {
    await openWithCars(page, [makeCar(1, "Van"), makeCar(2, "Taxi"), makeCar(3)]);
    const confirmation = (name: string) =>
      page.getByRole("dialog", { name: t.deleteCarQuestion(name) });
    const startDeleting = async (name: string) => {
      await editButton(page, t, name).click();
      await page.getByRole("button", { name: t.deleteCar }).click();
      await expect(confirmation(name)).toBeVisible();
    };

    await startDeleting("Van");
    await expect(page.getByRole("button", { name: t.cancel })).toBeFocused();
    await page.keyboard.press("Escape");
    await expect(confirmation("Van")).toBeHidden();
    await expect(position(page)).toHaveText(t.carPosition("Van", 1, 3));

    await startDeleting("Van");
    await page.getByRole("button", { name: t.delete, exact: true }).click();
    await expect(position(page)).toHaveText(t.carPosition("Taxi", 1, 2));
    await expectCentered(page, 0);

    await page.locator(".car-nav-button").last().click();
    await expectCentered(page, 1);
    await startDeleting(t.defaultCarName(3));
    await page.getByRole("button", { name: t.delete, exact: true }).click();
    await expect(position(page)).toHaveText(t.carPosition("Taxi", 1, 1));
    await expectCentered(page, 0);

    await editButton(page, t, "Taxi").click();
    await expect(page.getByRole("dialog", { name: t.editCar })).toBeVisible();
    await expect(page.getByRole("button", { name: t.deleteCar })).toHaveCount(0);
  });

  test("ten cars are the limit", async ({ page, t }) => {
    await openWithCars(page, Array.from({ length: 9 }, (_, index) => makeCar(index + 1)));
    const next = page.locator(".car-nav-button").last();
    for (let step = 1; step <= 9; step += 1) await next.click();
    await expectCentered(page, 9);
    await addCard(page).click();
    await expect(position(page)).toHaveText(t.carPosition(t.defaultCarName(10), 10, 10));
    await expectCentered(page, 9);

    await next.click();
    await expect(page.getByText(t.carLimit(10))).toBeInViewport({ ratio: 1 });
    await expect(addCard(page)).toHaveCount(0);
  });

  test("quick taps on a slow phone end at the right card", async ({ page, t }) => {
    await openWithCars(page, Array.from({ length: 8 }, (_, index) => makeCar(index + 1)));
    const session = await page.context().newCDPSession(page);
    await session.send("Emulation.setCPUThrottlingRate", { rate: 6 });
    const next = page.locator(".car-nav-button").last();
    const tapNext = () => next.evaluate((button: HTMLElement) => button.click());

    for (let step = 1; step <= 8; step += 1) await tapNext();
    for (const count of [9, 10]) {
      await addCard(page).evaluate((button: HTMLElement) => button.click());
      await page.waitForTimeout(500);
      await expect(position(page)).toHaveText(t.carPosition(t.defaultCarName(count), count, count));
      await expectCentered(page, count - 1);
      await tapNext();
      // Long enough for the previous scroll to come to rest
      await page.waitForTimeout(500);
      await expectCentered(page, count);
      await expect(position(page)).toHaveText(count < 10 ? t.addCar : t.carLimitReached);
    }
  });

  test("a collapsed card keeps its name and edit button", async ({ page, t }) => {
    await openWithCars(page, [makeCar(1, "Van"), makeCar(2, "Taxi")]);
    await page.getByRole("button", { name: t.carInformation }).first().click();
    await expect(page.getByTestId("car-info-summary").first()).toBeVisible();
    await editButton(page, t, "Van").click();
    await expect(page.getByRole("dialog", { name: t.editCar })).toBeVisible();
    await expect(page.getByTestId("car-info-summary").first()).toBeVisible();
  });

  for (const width of [320, 390, 768, 900, 1280]) {
    test(`cards and long names fit at ${width}px`, async ({ page }) => {
      await openWithCars(page, [
        makeCar(1, "W".repeat(24)),
        ...Array.from({ length: 9 }, (_, index) => makeCar(index + 2)),
      ]);
      await page.setViewportSize({ width, height: 844 });
      const boxes = await page.evaluate(() => {
        const get = (selector: string) => {
          const { left, right } = document.querySelector(selector)!.getBoundingClientRect();
          return { left, right };
        };
        return {
          pageWidth: document.documentElement.scrollWidth,
          card: get(".car-slide"),
          name: get(".car-name-row h3"),
          edit: get(".edit-car-button"),
          nav: [get(".car-nav-button:first-child"), get(".car-nav-button:last-of-type")],
        };
      });
      expect(boxes.pageWidth).toBeLessThanOrEqual(width);
      expect(boxes.name.right).toBeLessThanOrEqual(boxes.edit.left);
      expect(boxes.edit.right).toBeLessThanOrEqual(boxes.card.right);
      expect(boxes.nav[0].left).toBeGreaterThanOrEqual(0);
      expect(boxes.nav[1].right).toBeLessThanOrEqual(width);
    });
  }

  test("the car in view stays in view when the screen turns", async ({ page, t }) => {
    await openWithCars(page, [makeCar(1, "Van"), makeCar(2, "Taxi"), makeCar(3)]);
    await page.locator(".car-nav-button").last().click();
    await expectCentered(page, 1);
    await page.setViewportSize({ width: 844, height: 390 });
    await page.waitForTimeout(300);
    await expect(position(page)).toHaveText(t.carPosition("Taxi", 2, 3));
    await expectCentered(page, 1);
  });
});
