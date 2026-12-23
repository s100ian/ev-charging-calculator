import { render, screen } from "@testing-library/react";
import { describe, expect, it } from "vitest";
import CostResults from "./CostResults";

describe("CostResults", () => {
  it("renders formatted cost values", () => {
    render(
      <CostResults
        currencySymbol="€"
        targetCost={7.2}
        fullChargeCost={12}
        costPer100Km={5.25}
      />
    );

    expect(screen.getByText("€7.20")).toBeInTheDocument();
    expect(screen.getByText("€12.00")).toBeInTheDocument();
    expect(screen.getByText("€5.25 / 100 km")).toBeInTheDocument();
  });

  it("renders placeholders when cost values are unavailable", () => {
    render(
      <CostResults
        currencySymbol="€"
        targetCost={null}
        fullChargeCost={null}
        costPer100Km={null}
      />
    );

    expect(screen.getAllByText("—")).toHaveLength(3);
  });

  it("renders multi-character currency symbols", () => {
    render(
      <CostResults
        currencySymbol="лв"
        targetCost={7.2}
        fullChargeCost={12}
        costPer100Km={5.25}
      />
    );

    expect(screen.getByText("лв7.20")).toBeInTheDocument();
  });
});
