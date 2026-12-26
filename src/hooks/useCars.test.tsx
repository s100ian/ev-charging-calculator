import { act } from "@testing-library/react";
import { beforeEach, describe, expect, it } from "vitest";
import { renderHook } from "../test/render";
import { MAX_CARS } from "../utils/cars";
import { useCars } from "./useCars";

describe("useCars", () => {
  beforeEach(() => {
    localStorage.clear();
  });

  it("never deletes the last car", () => {
    const { result } = renderHook(() => useCars());
    act(() => result.current.deleteCar(1));
    expect(result.current.cars).toHaveLength(1);
  });

  it("never adds more cars than the limit", () => {
    const { result } = renderHook(() => useCars());
    for (let count = 0; count < MAX_CARS + 2; count += 1) act(() => result.current.addCar());
    expect(result.current.cars).toHaveLength(MAX_CARS);
  });

  it("keeps the last car selected while the add card is shown", () => {
    const { result } = renderHook(() => useCars());
    act(() => result.current.addCar());
    act(() => result.current.showCard(2));
    expect(result.current).toMatchObject({ isAddCardShown: true, shownIndex: 2 });
    expect(result.current.selectedCar.id).toBe(2);

    act(() => result.current.showCard(0));
    expect(result.current).toMatchObject({ isAddCardShown: false, shownIndex: 0 });
  });
});
