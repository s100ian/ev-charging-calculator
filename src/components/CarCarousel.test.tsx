import { act, fireEvent, screen } from "@testing-library/react";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { t } from "../test/language";
import { render } from "../test/render";
import { DEFAULT_CAR } from "../utils/cars";
import CarCarousel, { SCROLL_REST_MS } from "./CarCarousel";

const makeCars = (count: number) =>
  Array.from({ length: count }, (_, index) => ({ ...DEFAULT_CAR, id: index + 1 }));

const defaultProps = {
  cars: makeCars(3),
  shownIndex: 1,
  onShow: vi.fn(),
  onAdd: vi.fn(),
  onRename: vi.fn(),
  onDelete: vi.fn(),
  renderCar: (car: { id: number }, onEdit: () => void) => (
    <button type="button" className="edit-car-button" onClick={onEdit}>
      Edit {car.id}
    </button>
  ),
};

const slides = () => [...screen.getByTestId("car-scroller").children];
const button = (name: string) => screen.getByRole("button", { name });

describe("CarCarousel", () => {
  let prefersReducedMotion = false;
  const scrollTo = vi.fn();

  beforeEach(() => {
    vi.clearAllMocks();
    prefersReducedMotion = false;
    vi.stubGlobal("matchMedia", () => ({ matches: prefersReducedMotion }));
    vi.spyOn(Element.prototype, "scrollTo").mockImplementation(scrollTo);
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.restoreAllMocks();
    vi.unstubAllGlobals();
  });

  it("makes only the card in view reachable, and says which one it is", () => {
    render(<CarCarousel {...defaultProps} />);
    expect(slides().map((slide) => slide.hasAttribute("inert"))).toEqual([true, false, true, true]);
    expect(screen.getByRole("status")).toHaveTextContent(t.carPosition(t.defaultCarName(2), 2, 3));
  });

  it("moves with the arrows, which name the add card before the last step", () => {
    const { rerender } = render(<CarCarousel {...defaultProps} />);
    fireEvent.click(button(t.previousCar));
    expect(defaultProps.onShow).toHaveBeenLastCalledWith(0);
    fireEvent.click(button(t.nextCar));
    expect(defaultProps.onShow).toHaveBeenLastCalledWith(2);

    rerender(<CarCarousel {...defaultProps} shownIndex={2} />);
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: "smooth" }));
    fireEvent.click(screen.getAllByRole("button", { name: t.addCar }).pop()!);
    expect(defaultProps.onShow).toHaveBeenLastCalledWith(3);
  });

  it("does not animate when the device asks for less motion", () => {
    prefersReducedMotion = true;
    const { rerender } = render(<CarCarousel {...defaultProps} />);
    fireEvent.click(button(t.nextCar));
    rerender(<CarCarousel {...defaultProps} shownIndex={2} />);
    expect(scrollTo).toHaveBeenLastCalledWith(expect.objectContaining({ behavior: "instant" }));
  });

  it("stops at both ends", () => {
    const { rerender } = render(<CarCarousel {...defaultProps} shownIndex={0} />);
    fireEvent.click(button(t.previousCar));
    rerender(<CarCarousel {...defaultProps} shownIndex={3} />);
    expect(screen.getByRole("status")).toHaveTextContent(t.addCar);
    fireEvent.click(screen.getAllByRole("button", { name: t.addCar }).pop()!);
    expect(defaultProps.onShow).not.toHaveBeenCalled();
  });

  describe("when the scrolling rests", () => {
    beforeEach(() => {
      vi.useFakeTimers();
      vi.spyOn(HTMLElement.prototype, "offsetWidth", "get").mockReturnValue(300);
      vi.spyOn(HTMLElement.prototype, "offsetLeft", "get").mockImplementation(function (
        this: HTMLElement
      ) {
        return Math.max(0, slides().indexOf(this)) * 300;
      });
    });

    const scroll = (left: number, restMs = SCROLL_REST_MS) => {
      const scroller = screen.getByTestId("car-scroller");
      scroller.scrollLeft = left;
      fireEvent.scroll(scroller);
      act(() => vi.advanceTimersByTime(restMs));
    };

    it.each([
      ["a swipe", fireEvent.touchStart],
      ["a wheel", fireEvent.wheel],
    ])("shows the card nearest to where %s ended", (_, startScrolling) => {
      render(<CarCarousel {...defaultProps} />);
      startScrolling(screen.getByTestId("car-scroller"));
      scroll(400, SCROLL_REST_MS - 1);
      scroll(590, SCROLL_REST_MS - 1);
      expect(defaultProps.onShow).not.toHaveBeenCalled();

      act(() => vi.advanceTimersByTime(1));
      expect(defaultProps.onShow).toHaveBeenCalledExactlyOnceWith(2);
    });

    it("returns to the shown card when its own scrolling ended elsewhere", () => {
      render(<CarCarousel {...defaultProps} />);
      scrollTo.mockClear();
      scroll(307);
      scroll(600);
      expect(scrollTo).toHaveBeenCalledTimes(2);
      expect(scrollTo).toHaveBeenLastCalledWith({ left: 300, behavior: "instant" });

      // Once there, any other scrolling counts, such as that of a screen reader
      scroll(300);
      scroll(600);
      expect(scrollTo).toHaveBeenCalledTimes(2);
      expect(defaultProps.onShow).toHaveBeenCalledExactlyOnceWith(2);
    });
  });

  it("explains the limit instead of adding an eleventh car", () => {
    render(<CarCarousel {...defaultProps} cars={makeCars(10)} shownIndex={9} />);
    expect(screen.getByText(t.carLimit(10))).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: t.addCar })).not.toBeInTheDocument();
    expect(button(t.carLimitReached)).toBeInTheDocument();
  });

  it("opens the dialog of a car and closes it", () => {
    render(<CarCarousel {...defaultProps} />);
    fireEvent.click(button("Edit 2"));
    fireEvent.change(screen.getByLabelText(t.carName), { target: { value: "Van" } });
    fireEvent.click(button(t.done));
    expect(defaultProps.onRename).toHaveBeenCalledWith(2, "Van");
    expect(screen.queryByRole("dialog")).not.toBeInTheDocument();
  });
});
