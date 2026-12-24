import React from "react";

interface TileProps {
  label: string;
  value: string;
  placeholder?: boolean;
  /** One short detail under the value: a single line of text or a bar. */
  children?: React.ReactNode;
}

const Tile: React.FC<TileProps> = ({
  label,
  value,
  placeholder = false,
  children,
}) => {
  const valueClass = placeholder ? "result-value result-value--placeholder" : "result-value";

  return (
    <div className="result-tile">
      <span>{label}</span>
      <strong className={valueClass}>{value}</strong>
      {children && <div className="result-detail">{children}</div>}
    </div>
  );
};

export default Tile;
