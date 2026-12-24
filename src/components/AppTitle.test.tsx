import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import AppTitle from "./AppTitle";
import { t } from "../test/language";
import { render } from "../test/render";

const wait = (ms: number) => act(() => vi.advanceTimersByTime(ms));
const tap = (times: number, gapMs = 100) => {
  for (let i = 0; i < times; i++) {
    wait(gapMs);
    fireEvent.click(screen.getByRole("heading", { name: t.appTitle }));
  }
};
const toast = () => screen.getByRole("status");

describe("AppTitle", () => {
  beforeEach(() => {
    vi.useFakeTimers();
  });

  afterEach(() => {
    vi.useRealTimers();
  });

  it("shows the version after five quick taps, for three seconds", () => {
    render(<AppTitle />);

    tap(4);
    expect(toast()).toBeEmptyDOMElement();
    tap(1);
    expect(toast()).toHaveTextContent(t.version(__APP_VERSION__));

    wait(2999);
    expect(toast()).not.toBeEmptyDOMElement();
    wait(1);
    expect(toast()).toBeEmptyDOMElement();
  });

  it("starts counting again after a pause of over half a second", () => {
    render(<AppTitle />);

    tap(4, 500);
    tap(1, 501);
    expect(toast()).toBeEmptyDOMElement();
    tap(4, 500);
    expect(toast()).not.toBeEmptyDOMElement();
  });

  it("needs five more taps to show it again, which restarts the three seconds", () => {
    render(<AppTitle />);
    tap(5);

    wait(2000);
    tap(5);
    wait(2999);
    expect(toast()).not.toBeEmptyDOMElement();
    wait(1);
    expect(toast()).toBeEmptyDOMElement();

    tap(4);
    expect(toast()).toBeEmptyDOMElement();
  });

  it("stops the timer when removed", () => {
    const { unmount } = render(<AppTitle />);
    tap(5);

    unmount();
    expect(vi.getTimerCount()).toBe(0);
  });
});
