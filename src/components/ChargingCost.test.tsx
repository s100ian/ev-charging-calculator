import { fireEvent, render, screen, within } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { dayAndNight, singlePrice } from "../test/tariff";
import ChargingCost from "./ChargingCost";

describe("ChargingCost", () => {
  it("renders the current price and the available currency buttons", () => {
    render(
      <ChargingCost
        pricePerKwh="0.25"
        setPricePerKwh={vi.fn()}
        dayNight={singlePrice}
        setDayNight={vi.fn()}
        tariffProblem={null}
        currencySymbol="€"
        setCurrencySymbol={vi.fn()}
      />
    );

    expect(screen.getByLabelText("Fixed tariff (€/kWh)")).toBeInTheDocument();
    expect(screen.getByDisplayValue("0.25")).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "€" })).toHaveAttribute(
      "aria-pressed",
      "true"
    );
    expect(screen.getByRole("button", { name: "$" })).toBeInTheDocument();
    expect(screen.getByRole("button", { name: "£" })).toBeInTheDocument();
  });

  it("renders the currency selector inside the price input group", () => {
    render(
      <ChargingCost
        pricePerKwh="0.25"
        setPricePerKwh={vi.fn()}
        dayNight={singlePrice}
        setDayNight={vi.fn()}
        tariffProblem={null}
        currencySymbol="£"
        setCurrencySymbol={vi.fn()}
      />
    );

    expect(screen.getByLabelText("Fixed tariff (£/kWh)")).toBeInTheDocument();
    expect(
      within(screen.getByTestId("price-per-kwh-group")).getByRole("group", {
        name: "Currency symbol",
      })
    ).toBeInTheDocument();
  });

  it("calls setPricePerKwh when the price changes", () => {
    const setPricePerKwh = vi.fn();

    render(
      <ChargingCost
        pricePerKwh=""
        setPricePerKwh={setPricePerKwh}
        dayNight={singlePrice}
        setDayNight={vi.fn()}
        tariffProblem={null}
        currencySymbol="€"
        setCurrencySymbol={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText("Fixed tariff (€/kWh)"), {
      target: { value: "0.31" },
    });

    expect(setPricePerKwh).toHaveBeenCalledWith("0.31");
  });

  it("converts a comma decimal separator to a dot", () => {
    const setPricePerKwh = vi.fn();

    render(
      <ChargingCost
        pricePerKwh="0"
        setPricePerKwh={setPricePerKwh}
        dayNight={singlePrice}
        setDayNight={vi.fn()}
        tariffProblem={null}
        currencySymbol="€"
        setCurrencySymbol={vi.fn()}
      />
    );

    fireEvent.change(screen.getByLabelText("Fixed tariff (€/kWh)"), {
      target: { value: "0,31" },
    });

    expect(setPricePerKwh).toHaveBeenCalledWith("0.31");
  });

  it("ignores input that is not a number", () => {
    const setPricePerKwh = vi.fn();

    render(
      <ChargingCost
        pricePerKwh="0.3"
        setPricePerKwh={setPricePerKwh}
        dayNight={singlePrice}
        setDayNight={vi.fn()}
        tariffProblem={null}
        currencySymbol="€"
        setCurrencySymbol={vi.fn()}
      />
    );

    const input = screen.getByLabelText("Fixed tariff (€/kWh)");
    fireEvent.change(input, { target: { value: "0.3a" } });
    fireEvent.change(input, { target: { value: "0.3.1" } });

    expect(setPricePerKwh).not.toHaveBeenCalled();
  });

  it("calls setCurrencySymbol when a currency button is clicked", () => {
    const setCurrencySymbol = vi.fn();

    render(
      <ChargingCost
        pricePerKwh="0.25"
        setPricePerKwh={vi.fn()}
        dayNight={singlePrice}
        setDayNight={vi.fn()}
        tariffProblem={null}
        currencySymbol="€"
        setCurrencySymbol={setCurrencySymbol}
      />
    );

    fireEvent.click(screen.getByRole("button", { name: "£" }));

    expect(setCurrencySymbol).toHaveBeenCalledWith("£");
  });

  describe("with day and night prices", () => {
    const renderCost = (overrides: Partial<React.ComponentProps<typeof ChargingCost>> = {}) => {
      const props = {
        pricePerKwh: "0.15",
        setPricePerKwh: vi.fn(),
        dayNight: dayAndNight,
        setDayNight: vi.fn(),
        tariffProblem: null,
        currencySymbol: "€" as const,
        setCurrencySymbol: vi.fn(),
        ...overrides,
      };
      render(<ChargingCost {...props} />);

      return props;
    };

    it("switches between one price and two, keeping the night values", () => {
      const { setDayNight } = renderCost();
      expect(screen.getByRole("button", { name: "Day and night" })).toHaveAttribute(
        "aria-pressed",
        "true"
      );
      expect(screen.queryByLabelText("Fixed tariff (€/kWh)")).not.toBeInTheDocument();

      fireEvent.click(screen.getByRole("button", { name: "Single price" }));
      expect(setDayNight).toHaveBeenCalledWith({ ...dayAndNight, isEnabled: false });
    });

    it("edits each price and the currency", () => {
      const { setCurrencySymbol, setDayNight, setPricePerKwh } = renderCost();

      fireEvent.change(screen.getByLabelText("Day price per kWh"), { target: { value: "0,2" } });
      expect(setPricePerKwh).toHaveBeenCalledWith("0.2");

      const nightPrice = screen.getByLabelText("Night price per kWh");
      expect(nightPrice).toHaveValue("0.09");
      fireEvent.change(nightPrice, { target: { value: "0,1" } });
      expect(setDayNight).toHaveBeenCalledWith({ ...dayAndNight, nightPricePerKwh: "0.1" });

      fireEvent.click(screen.getByRole("button", { name: "$" }));
      expect(setCurrencySymbol).toHaveBeenCalledWith("$");
    });

    it.each([
      ["noTariff", "Add both prices to see the cost."],
      ["noDayPrice", "Add the day price to see the cost."],
      ["noNightPrice", "Add the night price to see the cost."],
    ] as const)("explains %j next to the prices", (tariffProblem, hint) => {
      renderCost({ tariffProblem });
      expect(screen.getByRole("status")).toHaveTextContent(hint);
      expect(screen.getByLabelText("Day price per kWh")).toHaveAccessibleDescription(hint);
      expect(screen.getByLabelText("Night price per kWh")).toHaveAccessibleDescription(hint);
    });
  });
});
