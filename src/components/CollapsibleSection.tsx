import React from "react";

export interface SectionSummaryItem {
  label?: string;
  value: string;
}

interface CollapsibleSectionProps {
  title: string;
  /** Prefix for the class name and test ids, and for element ids without an id. */
  name: string;
  /** Values shown in place of the fields while collapsed. */
  summary: SectionSummaryItem[];
  /** Tells apart sections with the same name. */
  id?: string;
  /** Shown under the title, also while collapsed. */
  subheader?: React.ReactNode;
  isExpanded: boolean;
  setIsExpanded: (value: boolean) => void;
  children: React.ReactNode;
}

const CollapsibleSection: React.FC<CollapsibleSectionProps> = ({
  title,
  name,
  summary,
  id = name,
  subheader,
  isExpanded,
  setIsExpanded,
  children,
}) => (
  <div className={`input-section collapsible-section ${name}-container`}>
    <h2>
      <button
        type="button"
        className="section-toggle"
        aria-expanded={isExpanded}
        aria-controls={`${id}-fields`}
        onClick={() => setIsExpanded(!isExpanded)}
      >
        {title}
        <svg
          className="section-toggle-icon"
          viewBox="0 0 24 24"
          aria-hidden="true"
        >
          <path d="M6 9l6 6 6-6" />
        </svg>
      </button>
    </h2>
    {subheader}
    {!isExpanded && (
      <div className="section-summary" data-testid={`${name}-summary`}>
        {summary.map(({ label, value }, index) => (
          <span key={index}>
            {label && (
              <>
                <span className="section-summary-label">{label}</span>{" "}
              </>
            )}
            {value}
          </span>
        ))}
      </div>
    )}
    <div id={`${id}-fields`} hidden={!isExpanded}>
      {children}
    </div>
  </div>
);

export default CollapsibleSection;
