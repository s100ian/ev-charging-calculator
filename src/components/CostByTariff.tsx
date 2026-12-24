import React from "react";
import { useLanguage } from "../context/LanguageContext";
import type { CostBreakdown } from "../utils/tariff";
import TariffPeriod from "./TariffPeriod";

interface CostByTariffProps {
  breakdown: CostBreakdown;
  currencySymbol: string;
}

const CostByTariff: React.FC<CostByTariffProps> = ({ breakdown, currencySymbol }) => {
  const { t } = useLanguage();

  const renderCells = (energyKwh: number, cost: number) => (
    <>
      <td>{t.number(energyKwh, 1)} kWh</td>
      <td>{t.money(cost.toFixed(2), currencySymbol)}</td>
    </>
  );

  return (
    <div className="cost-by-tariff" data-testid="cost-by-tariff">
      <h3 id="cost-by-tariff-title">{t.costByTariff}</h3>
      <table aria-labelledby="cost-by-tariff-title">
        <thead>
          <tr>
            {[t.tariff, t.energy, t.cost].map((heading) => (
              <th key={heading} scope="col">
                <span className="visually-hidden">{heading}</span>
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          <tr>
            <th scope="row">
              <span className="tariff-period tariff-period--night">
                <TariffPeriod period="night" />
              </span>
            </th>
            {renderCells(breakdown.nightEnergyKwh, breakdown.nightCost)}
          </tr>
          <tr>
            <th scope="row">
              <span className="tariff-period">
                <TariffPeriod period="day" />
              </span>
            </th>
            {renderCells(breakdown.dayEnergyKwh, breakdown.dayCost)}
          </tr>
          <tr className="cost-by-tariff-total">
            <th scope="row">{t.total}</th>
            {renderCells(breakdown.totalEnergyKwh, breakdown.totalCost)}
          </tr>
        </tbody>
      </table>
      {breakdown.nightEnergyKwh === 0 && (
        <p className="tariff-hint">{t.nightNotUsed}</p>
      )}
    </div>
  );
};

export default CostByTariff;
