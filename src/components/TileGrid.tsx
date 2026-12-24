import React from "react";

interface TileGridProps {
  title: string;
  children: React.ReactNode;
  header?: React.ReactNode;
  testId?: string;
  /** Set when any tile has a detail, so that every tile reserves room for one. */
  hasDetails?: boolean;
}

const TileGrid: React.FC<TileGridProps> = ({
  title,
  children,
  header,
  testId,
  hasDetails = false,
}) => {
  return (
    <div className="results-section" data-testid={testId}>
      <h2>{title}</h2>
      {header}
      <div className={hasDetails ? "results-grid results-grid--details" : "results-grid"}>
        {children}
      </div>
    </div>
  );
};

export default TileGrid;
