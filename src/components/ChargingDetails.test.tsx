import { screen, fireEvent, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import { dayAndNight, singlePrice } from "../test/tariff";
import ChargingDetails from "./ChargingDetails";
import { t } from "../test/language";
import { render } from "../test/render";

const defaultProps = {
  chargingPowerKw: 2.3,
  setChargingPowerKw: vi.fn(),
  pricePerKwh: "0.25",
  setPricePerKwh: vi.fn(),
  dayNight: singlePrice,
  setDayNight: vi.fn(),
  tariffProblem: null,
  currencySymbol: "€" as const,
  setCurrencySymbol: vi.fn(),
  isExpanded: true,
  setIsExpanded: vi.fn(),
};

describe("ChargingDetails", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    localStorage.clear();
  });

  it("renders the Charging Details heading", () => {
    render(<ChargingDetails {...defaultProps} />);
    expect(screen.getByText(t.chargingDetails)).toBeInTheDocument();
  });

  it("shows the fields and no summary when expanded", () => {
    render(<ChargingDetails {...defaultProps} />);
    expect(screen.getByRole("button", { name: t.chargingDetails })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(screen.getByTestId("charging-power-slider")).toBeVisible();
    expect(screen.queryByTestId("charging-details-summary")).not.toBeInTheDocument();
  });

  it("hides the fields and shows power and tariff when collapsed", () => {
    render(<ChargingDetails {...defaultProps} isExpanded={false} />);
    expect(screen.getByTestId("charging-power-slider")).not.toBeVisible();
    expect(screen.getByLabelText(t.fixedTariffLabel("€"))).not.toBeVisible();
    expect(screen.getByTestId("charging-details-summary")).toHaveTextContent(
      `${t.power} ${t.decimal("2.3")} kW (10 A)${t.tariff} ${t.money("0.25", "€")}/kWh`
    );
  });

  it("leads the summary with amps when that unit is selected", () => {
    localStorage.setItem("chargingPowerUnit", "A");
    render(<ChargingDetails {...defaultProps} isExpanded={false} />);
    expect(screen.getByTestId("charging-details-summary")).toHaveTextContent(
      `${t.power} 10 A (${t.decimal("2.3")} kW)`
    );
  });

  it("shows both prices, or what is missing, when collapsed", () => {
    const props = { ...defaultProps, dayNight: dayAndNight, isExpanded: false };
    const { rerender } = render(<ChargingDetails {...props} />);
    const summary = screen.getByTestId("charging-details-summary");
    expect(summary).toHaveTextContent(`${t.power} ${t.decimal("2.3")} kW (10 A)${t.dayNightSummary(t.money("0.25", "€"), t.money("0.09", "€"))}`);

    rerender(<ChargingDetails {...props} tariffProblem="noNightPrice" />);
    expect(summary).toHaveTextContent(`${t.power} ${t.decimal("2.3")} kW (10 A)${t.costProblems.noNightPrice}`);
  });

  it.each([true, false])("heading click toggles from expanded=%s", (isExpanded) => {
    const setIsExpanded = vi.fn();
    render(
      <ChargingDetails
        {...defaultProps}
        isExpanded={isExpanded}
        setIsExpanded={setIsExpanded}
      />
    );
    fireEvent.click(screen.getByRole("button", { name: t.chargingDetails }));
    expect(setIsExpanded).toHaveBeenCalledWith(!isExpanded);
  });

  it("displays current charging power value", () => {
    render(<ChargingDetails {...defaultProps} />);
    expect(screen.getByTestId("charging-power-group")).toHaveTextContent(t.decimal("2.3"));
  });

  it("renders charging cost inputs inside Charging Details", () => {
    render(<ChargingDetails {...defaultProps} />);
    expect(screen.getByLabelText(t.fixedTariffLabel("€"))).toHaveValue(t.decimal("0.25"));
    expect(screen.getByRole("button", { name: "€" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("calls setChargingPowerKw when the slider changes", () => {
    const setChargingPowerKw = vi.fn();

    render(<ChargingDetails {...defaultProps} setChargingPowerKw={setChargingPowerKw} />);

    fireEvent.change(screen.getByTestId("charging-power-slider"), {
      target: { value: "7.4" },
    });

    expect(setChargingPowerKw).toHaveBeenCalledWith(7.4);
  });

  it("renders the charging power quick-set buttons", () => {
    render(<ChargingDetails {...defaultProps} />);

    expect(screen.getByRole("button", { name: t.decimal("2.3") })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: t.decimal("4.6") })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: t.decimal("7.4") })).toBeInTheDocument();
    expect(screen.queryByRole("button", { name: "11.0" })).not.toBeInTheDocument();
  });

  it("calls setChargingPowerKw when a quick-set button is clicked", () => {
    const setChargingPowerKw = vi.fn();

    render(<ChargingDetails {...defaultProps} setChargingPowerKw={setChargingPowerKw} />);

    fireEvent.click(screen.getByRole("button", { name: t.decimal("7.4") }));

    expect(setChargingPowerKw).toHaveBeenCalledWith(7.4);
  });

  it("charging power + button clamps at maximum (7.4)", () => {
    const setChargingPowerKw = vi.fn();

    render(
      <ChargingDetails {...defaultProps} chargingPowerKw={7.4} setChargingPowerKw={setChargingPowerKw} />
    );

    const plusButton = within(screen.getByTestId("charging-power-group")).getByText("+");
    fireEvent.click(plusButton);

    expect(setChargingPowerKw).toHaveBeenCalledWith(7.4);
  });

  it("calls setPricePerKwh when the price changes", () => {
    const setPricePerKwh = vi.fn();

    render(
      <ChargingDetails {...defaultProps} pricePerKwh="" setPricePerKwh={setPricePerKwh} />
    );

    fireEvent.change(screen.getByLabelText(t.fixedTariffLabel("€")), {
      target: { value: "0.31" },
    });

    expect(setPricePerKwh).toHaveBeenCalledWith("0.31");
  });

  it("calls setCurrencySymbol when a currency button is clicked", () => {
    const setCurrencySymbol = vi.fn();

    render(
      <ChargingDetails
        {...defaultProps}
        currencySymbol="€"
        setCurrencySymbol={setCurrencySymbol}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "£" }));

    expect(setCurrencySymbol).toHaveBeenCalledWith("£");
  });

  // Amps / kW unit toggle
  it("defaults to kW mode and shows the equivalent amperage as a hint", () => {
    render(<ChargingDetails {...defaultProps} chargingPowerKw={2.3} />);

    const group = screen.getByTestId("charging-power-group");
    expect(group).toHaveTextContent(`${t.decimal("2.3")} kW`);
    expect(group).toHaveTextContent("10 A"); // 2.3 kW ÷ 230 V
    expect(
      screen.getByRole("button", { name: "kW" })
    ).toHaveAttribute("aria-pressed", "true");
  });

  it("switches the slider to amps when the A toggle is clicked", () => {
    render(<ChargingDetails {...defaultProps} chargingPowerKw={3.68} />);

    fireEvent.click(screen.getByRole("button", { name: "A" }));

    const group = screen.getByTestId("charging-power-group");
    expect(group).toHaveTextContent("16 A"); // 3.68 kW ÷ 230 V
    expect(group).toHaveTextContent(`${t.decimal("3.7")} kW`);
    expect(screen.getByTestId("charging-power-slider")).toHaveValue("16");
  });

  it("converts amps to kW when the amps slider changes", () => {
    const setChargingPowerKw = vi.fn();

    render(
      <ChargingDetails {...defaultProps} setChargingPowerKw={setChargingPowerKw} />
    );

    fireEvent.click(screen.getByRole("button", { name: "A" }));
    fireEvent.change(screen.getByTestId("charging-power-slider"), {
      target: { value: "16" },
    });

    expect(setChargingPowerKw).toHaveBeenCalledWith(3.68); // 16 A × 230 V
  });

  it("renders amp quick-set buttons in amps mode and converts on click", () => {
    const setChargingPowerKw = vi.fn();

    render(
      <ChargingDetails {...defaultProps} setChargingPowerKw={setChargingPowerKw} />
    );

    fireEvent.click(screen.getByRole("button", { name: "A" }));
    fireEvent.click(screen.getByRole("button", { name: "32" }));

    expect(setChargingPowerKw).toHaveBeenCalledWith(7.36); // 32 A × 230 V
  });

  it("amps + button increments the current by 1 A", () => {
    const setChargingPowerKw = vi.fn();

    render(
      <ChargingDetails
        {...defaultProps}
        chargingPowerKw={3.68}
        setChargingPowerKw={setChargingPowerKw}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "A" }));
    const plusButton = within(
      screen.getByTestId("charging-power-group")
    ).getByText("+");
    fireEvent.click(plusButton);

    expect(setChargingPowerKw).toHaveBeenCalledWith(3.91); // 17 A × 230 V
  });

  it("persists the selected unit to localStorage and restores it", () => {
    const { unmount } = render(<ChargingDetails {...defaultProps} />);

    fireEvent.click(screen.getByRole("button", { name: "A" }));
    expect(localStorage.getItem("chargingPowerUnit")).toBe("A");

    unmount();
    render(<ChargingDetails {...defaultProps} />);

    expect(screen.getByRole("button", { name: "A" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
  });

  it("steps the power down by 0.1 kW, stopping at 0", () => {
    const setChargingPowerKw = vi.fn();
    const props = { ...defaultProps, setChargingPowerKw };
    const { rerender } = render(<ChargingDetails {...props} />);
    const minusButton = within(screen.getByTestId("charging-power-group")).getByText("-");

    fireEvent.click(minusButton);
    expect(setChargingPowerKw).toHaveBeenLastCalledWith(2.2);

    rerender(<ChargingDetails {...props} chargingPowerKw={0} />);
    fireEvent.click(minusButton);
    expect(setChargingPowerKw).toHaveBeenLastCalledWith(0);
  });

  it("amps - button decrements the current by 1 A", () => {
    localStorage.setItem("chargingPowerUnit", "A");
    const setChargingPowerKw = vi.fn();
    render(<ChargingDetails {...defaultProps} setChargingPowerKw={setChargingPowerKw} />);

    fireEvent.click(within(screen.getByTestId("charging-power-group")).getByText("-"));

    // 9 A at 230 V
    expect(setChargingPowerKw.mock.calls[0][0]).toBeCloseTo(2.07, 6);
  });

  it("starts in kW and still switches units when storage throws", () => {
    const throwError = () => {
      throw new Error("storage unavailable");
    };
    const getItem = vi.spyOn(Storage.prototype, "getItem").mockImplementation(throwError);
    const setItem = vi.spyOn(Storage.prototype, "setItem").mockImplementation(throwError);

    try {
      render(<ChargingDetails {...defaultProps} />);
      expect(screen.getByRole("button", { name: "kW" })).toHaveAttribute("aria-pressed", "true");

      fireEvent.click(screen.getByRole("button", { name: "A" }));
      expect(screen.getByRole("button", { name: "A" })).toHaveAttribute("aria-pressed", "true");
    } finally {
      getItem.mockRestore();
      setItem.mockRestore();
    }
  });
});
