import { screen, fireEvent, within } from "@testing-library/react";
import { describe, it, expect, vi, beforeEach } from "vitest";
import CarInfo from "./CarInfo";
import { t } from "../test/language";
import { render } from "../test/render";

const defaultProps = {
  carId: 1,
  name: "Van",
  onEdit: vi.fn(),
  usableCapacity: 72,
  setUsableCapacity: vi.fn(),
  consumption: 18,
  setConsumption: vi.fn(),
  totalRange: 400,
  costPer100Km: 4.5,
  nightCostPer100Km: null,
  tariffProblem: null,
  currencySymbol: "€",
  isExpanded: true,
  setIsExpanded: vi.fn(),
};

describe("CarInfo", () => {
  beforeEach(() => {
    vi.clearAllMocks();
  });

  it("renders the Car Information heading", () => {
    render(<CarInfo {...defaultProps} />);
    expect(screen.getByText(t.carInformation)).toBeInTheDocument();
  });

  it.each([true, false])("shows the name and the edit button when expanded=%s", (isExpanded) => {
    render(<CarInfo {...defaultProps} isExpanded={isExpanded} />);
    expect(screen.getByRole("heading", { name: "Van" })).toBeInTheDocument();
    fireEvent.click(screen.getByRole("button", { name: t.editCarNamed("Van") }));
    expect(defaultProps.onEdit).toHaveBeenCalledOnce();
  });

  it("displays current usable capacity value", () => {
    render(<CarInfo {...defaultProps} />);
    expect(screen.getByTestId("usable-capacity-group")).toHaveTextContent("72");
  });

  it("displays current consumption value", () => {
    render(<CarInfo {...defaultProps} />);
    expect(screen.getByTestId("consumption-group")).toHaveTextContent("18");
  });

  it("shows the total range, rounded to a whole km", () => {
    render(<CarInfo {...defaultProps} totalRange={405.6} />);
    expect(screen.getByTestId("total-range")).toHaveTextContent(`${t.totalRange}406 km`);
  });

  it("shows the cost per 100 km, or that no tariff is set", () => {
    const { rerender } = render(<CarInfo {...defaultProps} />);
    expect(screen.getByTestId("cost-per-100-km")).toHaveTextContent(`${t.costPer100Km}${t.money("4.50", "€")}`);

    rerender(<CarInfo {...defaultProps} costPer100Km={null} tariffProblem="noTariff" />);
    expect(screen.getByTestId("cost-per-100-km")).toHaveTextContent(`${t.costPer100Km}${t.costProblems.noTariff}`);
  });

  it("shows the cost per 100 km for both the day and the night price", () => {
    render(<CarInfo {...defaultProps} nightCostPer100Km={1.62} />);
    expect(screen.getByTestId("cost-per-100-km")).toHaveTextContent(
      `${t.costPer100Km}${t.dayPrice(t.money("4.50", "€"))} ${t.nightPrice(t.money("1.62", "€"))}`
    );
  });

  it("shows the fields and no summary when expanded", () => {
    render(<CarInfo {...defaultProps} />);
    expect(screen.getByRole("button", { name: t.carInformation })).toHaveAttribute(
      "aria-expanded",
      "true"
    );
    expect(screen.getByTestId("usable-capacity-slider")).toBeVisible();
    expect(screen.queryByTestId("car-info-summary")).not.toBeInTheDocument();
  });

  it("hides the fields and shows both values when collapsed", () => {
    render(<CarInfo {...defaultProps} isExpanded={false} />);
    expect(screen.getByRole("button", { name: t.carInformation })).toHaveAttribute(
      "aria-expanded",
      "false"
    );
    expect(screen.getByTestId("usable-capacity-slider")).not.toBeVisible();
    expect(screen.getByTestId("consumption-slider")).not.toBeVisible();
    expect(screen.getByTestId("car-info-summary")).toHaveTextContent(
      `${t.battery} 72 kWh${t.consumption} ${t.consumptionValue(18)}`
    );
  });

  it.each([true, false])("heading click toggles from expanded=%s", (isExpanded) => {
    const setIsExpanded = vi.fn();
    render(
      <CarInfo {...defaultProps} isExpanded={isExpanded} setIsExpanded={setIsExpanded} />
    );
    fireEvent.click(screen.getByRole("button", { name: t.carInformation }));
    expect(setIsExpanded).toHaveBeenCalledWith(!isExpanded);
  });

  it("capacity + button calls setUsableCapacity with value + 1", () => {
    const setUsableCapacity = vi.fn();
    render(<CarInfo {...defaultProps} setUsableCapacity={setUsableCapacity} />);
    const plusButton = within(screen.getByTestId("usable-capacity-group")).getByText("+");
    fireEvent.click(plusButton);
    expect(setUsableCapacity).toHaveBeenCalledWith(73);
  });

  it("capacity - button calls setUsableCapacity with value - 1", () => {
    const setUsableCapacity = vi.fn();
    render(<CarInfo {...defaultProps} setUsableCapacity={setUsableCapacity} />);
    const minusButton = within(screen.getByTestId("usable-capacity-group")).getByText("-");
    fireEvent.click(minusButton);
    expect(setUsableCapacity).toHaveBeenCalledWith(71);
  });

  it("capacity - button clamps at minimum (5)", () => {
    const setUsableCapacity = vi.fn();
    render(<CarInfo {...defaultProps} usableCapacity={5} setUsableCapacity={setUsableCapacity} />);
    const minusButton = within(screen.getByTestId("usable-capacity-group")).getByText("-");
    fireEvent.click(minusButton);
    expect(setUsableCapacity).toHaveBeenCalledWith(5);
  });

  it("capacity + button clamps at maximum (200)", () => {
    const setUsableCapacity = vi.fn();
    render(<CarInfo {...defaultProps} usableCapacity={200} setUsableCapacity={setUsableCapacity} />);
    const plusButton = within(screen.getByTestId("usable-capacity-group")).getByText("+");
    fireEvent.click(plusButton);
    expect(setUsableCapacity).toHaveBeenCalledWith(200);
  });

  it("capacity slider onChange calls setUsableCapacity with parsed int", () => {
    const setUsableCapacity = vi.fn();
    render(<CarInfo {...defaultProps} setUsableCapacity={setUsableCapacity} />);
    const slider = screen.getByTestId("usable-capacity-slider");
    fireEvent.change(slider, { target: { value: "100" } });
    expect(setUsableCapacity).toHaveBeenCalledWith(100);
  });

  it("consumption + button calls setConsumption with value + 1", () => {
    const setConsumption = vi.fn();
    render(<CarInfo {...defaultProps} setConsumption={setConsumption} />);
    const plusButton = within(screen.getByTestId("consumption-group")).getByText("+");
    fireEvent.click(plusButton);
    expect(setConsumption).toHaveBeenCalledWith(19);
  });

  it("consumption - button clamps at minimum (5)", () => {
    const setConsumption = vi.fn();
    render(<CarInfo {...defaultProps} consumption={5} setConsumption={setConsumption} />);
    const minusButton = within(screen.getByTestId("consumption-group")).getByText("-");
    fireEvent.click(minusButton);
    expect(setConsumption).toHaveBeenCalledWith(5);
  });

  it("consumption + button clamps at maximum (50)", () => {
    const setConsumption = vi.fn();
    render(<CarInfo {...defaultProps} consumption={50} setConsumption={setConsumption} />);
    const plusButton = within(screen.getByTestId("consumption-group")).getByText("+");
    fireEvent.click(plusButton);
    expect(setConsumption).toHaveBeenCalledWith(50);
  });

  it("consumption slider onChange calls setConsumption with parsed int", () => {
    const setConsumption = vi.fn();
    render(<CarInfo {...defaultProps} setConsumption={setConsumption} />);
    const slider = screen.getByTestId("consumption-slider");
    fireEvent.change(slider, { target: { value: "25" } });
    expect(setConsumption).toHaveBeenCalledWith(25);
  });
});
