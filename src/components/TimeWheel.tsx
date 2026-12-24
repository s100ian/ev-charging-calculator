import React, { useEffect, useId, useRef } from "react";

// Matches the height of .time-wheel-option in App.css.
const OPTION_HEIGHT_PX = 44;

interface TimeWheelProps {
  label: string;
  values: string[];
  value: string;
  onChange: (value: string) => void;
  onConfirm: () => void;
}

const TimeWheel: React.FC<TimeWheelProps> = ({ label, values, value, onChange, onConfirm }) => {
  const id = useId();
  const wheelRef = useRef<HTMLDivElement>(null);
  const index = values.indexOf(value);
  const initialIndex = useRef(index);

  // A passive effect, because a closed dialog cannot scroll: TimeWheelDialog
  // opens in a layout effect, which runs before this.
  useEffect(() => {
    wheelRef.current!.scrollTop = initialIndex.current * OPTION_HEIGHT_PX;
  }, []);

  const select = (nextIndex: number) => {
    const clampedIndex = Math.min(values.length - 1, Math.max(0, nextIndex));

    if (clampedIndex !== index) {
      onChange(values[clampedIndex]);
    }

    return clampedIndex;
  };

  const moveTo = (nextIndex: number) => {
    wheelRef.current!.scrollTop = select(nextIndex) * OPTION_HEIGHT_PX;
  };

  const handleKeyDown = (e: React.KeyboardEvent) => {
    const targets: Record<string, number> = {
      ArrowUp: index - 1,
      ArrowDown: index + 1,
      PageUp: index - 3,
      PageDown: index + 3,
      Home: 0,
      End: values.length - 1,
    };

    if (e.key === "Enter") {
      e.preventDefault();
      onConfirm();
    } else if (e.key in targets) {
      e.preventDefault();
      moveTo(targets[e.key]);
    }
  };

  return (
    <div className="time-wheel-column">
      <span id={`${id}-label`} className="time-wheel-label">
        {label}
      </span>
      <div
        ref={wheelRef}
        className="time-wheel"
        role="listbox"
        tabIndex={0}
        aria-labelledby={`${id}-label`}
        aria-activedescendant={`${id}-${value}`}
        onKeyDown={handleKeyDown}
        onScroll={(e) => select(Math.round(e.currentTarget.scrollTop / OPTION_HEIGHT_PX))}
      >
        {values.map((option, optionIndex) => (
          <div
            key={option}
            id={`${id}-${option}`}
            className="time-wheel-option"
            role="option"
            aria-selected={option === value}
            onClick={() => moveTo(optionIndex)}
          >
            {option}
          </div>
        ))}
      </div>
    </div>
  );
};

export default TimeWheel;
