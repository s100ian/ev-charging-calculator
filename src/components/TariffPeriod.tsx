import React from "react";
import { useLanguage } from "../context/LanguageContext";

interface TariffPeriodProps {
  period: "day" | "night";
}

/** "Day" or "Night" with its icon. */
const TariffPeriod: React.FC<TariffPeriodProps> = ({ period }) => {
  const { t } = useLanguage();

  return (
    <>
      <svg viewBox="0 0 24 24" aria-hidden="true">
        {period === "night" ? (
          <path d="M20 14.5A8.5 8.5 0 0 1 9.5 4a8.5 8.5 0 1 0 10.5 10.5z" />
        ) : (
          <>
            <circle cx="12" cy="12" r="4" />
            <path d="M12 2v2M12 20v2M2 12h2M20 12h2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4" />
          </>
        )}
      </svg>
      {period === "night" ? t.night : t.day}
    </>
  );
};

export default TariffPeriod;
