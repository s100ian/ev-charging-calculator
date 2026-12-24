import React, { useEffect, useId, useRef, useState } from "react";
import { getSocAtElapsedHours, type SocTimeline } from "../utils/calculations";
import { type DayNightTariff, getNightPeriods } from "../utils/tariff";
import { formatClockTime, formatDate, HOUR_MS } from "../utils/time";

interface SocTimelineChartProps {
  timeline: SocTimeline;
  /** Without one, the timeline ends when the target is reached. */
  hasDepartureTime: boolean;
  nowMs: number;
  usableCapacity: number;
  consumption: number;
  /** Shaded on the chart; null with a single price. */
  nightHours: Pick<DayNightTariff, "nightStart" | "nightEnd"> | null;
}

const DEFAULT_WIDTH = 350;
const MIN_WIDTH = 280;
const HEIGHT = 210;
const PLOT_LEFT = 36;
const PLOT_RIGHT_INSET = 20;
const PLOT_TOP = 20;
const PLOT_BOTTOM = 180;
const KEYBOARD_STEP_HOURS = 0.25;
const TOOLTIP_WIDTH = 92;
const NIGHT_LABEL_Y = 34;
// Room for "Night 22:00–06:00" and for "Night"
const NIGHT_HOURS_LABEL_WIDTH = 104;
const NIGHT_LABEL_WIDTH = 36;

// Past this, clock times would crowd the axis and repeat, so it shows dates.
const MAX_CLOCK_TICK_HOURS = 36;
const MAX_DATE_TICKS = 5;

const clamp = (value: number, min: number, max: number) =>
  Math.min(max, Math.max(min, value));

const getTickStepHours = (totalHours: number) => {
  if (totalHours <= 4) return 1;
  if (totalHours <= 12) return 2;
  if (totalHours <= 24) return 4;
  return 6;
};

const getRangeKm = (usableCapacity: number, consumption: number, soc: number) => {
  if (consumption <= 0) {
    return null;
  }

  return ((usableCapacity * soc) / 100 / consumption) * 100;
};

const SocTimelineChart: React.FC<SocTimelineChartProps> = ({
  timeline,
  hasDepartureTime,
  nowMs,
  usableCapacity,
  consumption,
  nightHours,
}) => {
  const gradientId = useId();
  const containerRef = useRef<HTMLDivElement>(null);
  const svgRef = useRef<SVGSVGElement>(null);
  const [width, setWidth] = useState(DEFAULT_WIDTH);
  const [scrubHours, setScrubHours] = useState<number | null>(null);
  const [isTouchDragging, setIsTouchDragging] = useState(false);

  useEffect(() => {
    const element = containerRef.current;

    if (!element || typeof ResizeObserver === "undefined") {
      return;
    }

    const observer = new ResizeObserver((entries) => {
      const measured = entries[0]?.contentRect.width ?? DEFAULT_WIDTH;
      setWidth(Math.max(MIN_WIDTH, Math.round(measured)));
    });

    observer.observe(element);

    return () => observer.disconnect();
  }, []);

  const { totalHours, startDelayHours, targetSoC, startSoC, socAtDeparture } = timeline;
  const plotRight = width - PLOT_RIGHT_INSET;
  const plotWidth = plotRight - PLOT_LEFT;
  const yMin = clamp(Math.floor((startSoC - 5) / 20) * 20, 0, 80);
  const xFor = (hours: number) =>
    totalHours > 0 ? PLOT_LEFT + (hours / totalHours) * plotWidth : PLOT_LEFT;
  const yFor = (soc: number) =>
    PLOT_BOTTOM - ((soc - yMin) / (100 - yMin)) * (PLOT_BOTTOM - PLOT_TOP);

  const gridValues: number[] = [];
  for (let value = yMin; value <= 100; value += 20) {
    gridValues.push(value);
  }

  const showsDates = totalHours > MAX_CLOCK_TICK_HOURS;
  const tickStep = showsDates ? 24 : getTickStepHours(totalHours);
  const daysPerTick = Math.ceil(totalHours / 24 / MAX_DATE_TICKS);
  let midnights = 0;
  const ticks: { x: number; label: string }[] = [];
  const firstHourMs = Math.ceil(nowMs / HOUR_MS) * HOUR_MS;
  for (let tickMs = firstHourMs; tickMs < nowMs + totalHours * HOUR_MS; tickMs += HOUR_MS) {
    const tickDate = new Date(tickMs);
    const elapsedHours = (tickMs - nowMs) / HOUR_MS;
    const x = xFor(elapsedHours);

    if (tickDate.getMinutes() === 0 && tickDate.getHours() % tickStep === 0 && x - PLOT_LEFT >= 12) {
      if (!showsDates) {
        ticks.push({ x, label: formatClockTime(tickMs) });
      } else if (midnights++ % daysPerTick === 0) {
        ticks.push({ x, label: formatDate(tickMs) });
      }
    }
  }

  const chargePoints = timeline.points.filter((point) => point.elapsedHours >= startDelayHours);
  const chargePath = chargePoints
    .map((point, index) => `${index === 0 ? "M" : "L"}${xFor(point.elapsedHours)} ${yFor(point.soc)}`)
    .join(" ");
  const startX = xFor(startDelayHours);
  const startY = yFor(startSoC);
  const endX = xFor(totalHours);
  const endY = yFor(socAtDeparture);
  const areaPath = chargePoints.length > 0
    ? `${chargePath} L${endX} ${PLOT_BOTTOM} L${startX} ${PLOT_BOTTOM} Z`
    : "";
  const targetY = yFor(targetSoC);
  const isShort = !timeline.isTargetReachedByDeparture;
  const waitingWidth = startX - PLOT_LEFT;
  const startLabelBelow = startY + 19 <= PLOT_BOTTOM + 4;
  const startLabelX = clamp(startX, PLOT_LEFT + 30, plotRight - 34);
  const endLabel = `${hasDepartureTime ? "Depart" : "Ready"} ${formatClockTime(nowMs + totalHours * HOUR_MS)} · ${socAtDeparture.toFixed(0)}%`;

  const nights = (
    nightHours ? getNightPeriods(nowMs, nowMs + totalHours * HOUR_MS, nightHours) : []
  ).map(({ startMs, endMs }) => {
    const x = xFor((startMs - nowMs) / HOUR_MS);

    return { x, width: xFor((endMs - nowMs) / HOUR_MS) - x };
  });
  // Only the widest night is named, below the target label when they would meet
  const widestNight = [...nights].sort((a, b) => b.width - a.width)[0];
  const nightLabelY =
    Math.abs(targetY - 5 - NIGHT_LABEL_Y) < 14 ? targetY + 16 : NIGHT_LABEL_Y;

  const describe = (hours: number) => {
    const soc = getSocAtElapsedHours(timeline, hours);
    const rangeKm = getRangeKm(usableCapacity, consumption, soc);

    return {
      time: formatClockTime(nowMs + hours * HOUR_MS),
      soc: `${soc.toFixed(0)}%`,
      range: rangeKm === null ? null : `${rangeKm.toFixed(0)} km range`,
      x: xFor(hours),
      y: yFor(soc),
    };
  };

  const readout = scrubHours === null ? null : describe(scrubHours);
  const keyboardValue = scrubHours ?? 0;
  const keyboardDescription = describe(keyboardValue);

  const hoursFromClientX = (clientX: number) => {
    const rect = svgRef.current?.getBoundingClientRect();

    if (!rect || rect.width === 0 || totalHours === 0) {
      return 0;
    }

    const viewBoxX = ((clientX - rect.left) / rect.width) * width;

    return clamp((viewBoxX - PLOT_LEFT) / plotWidth, 0, 1) * totalHours;
  };

  const handlePointerDown = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.pointerType !== "mouse") {
      setIsTouchDragging(true);
    }

    setScrubHours(hoursFromClientX(event.clientX));
  };

  const handlePointerMove = (event: React.PointerEvent<SVGSVGElement>) => {
    if (event.pointerType === "mouse" || isTouchDragging) {
      setScrubHours(hoursFromClientX(event.clientX));
    }
  };

  const handlePointerEnd = () => {
    setIsTouchDragging(false);
    setScrubHours(null);
  };

  const handleKeyDown = (event: React.KeyboardEvent<HTMLDivElement>) => {
    const steps: Record<string, number> = {
      ArrowRight: KEYBOARD_STEP_HOURS,
      ArrowUp: KEYBOARD_STEP_HOURS,
      ArrowLeft: -KEYBOARD_STEP_HOURS,
      ArrowDown: -KEYBOARD_STEP_HOURS,
    };

    if (event.key in steps) {
      event.preventDefault();
      setScrubHours(clamp(keyboardValue + steps[event.key], 0, totalHours));
    } else if (event.key === "Home") {
      event.preventDefault();
      setScrubHours(0);
    } else if (event.key === "End") {
      event.preventDefault();
      setScrubHours(totalHours);
    } else if (event.key === "Escape") {
      setScrubHours(null);
    }
  };

  const tooltipX = readout
    ? clamp(readout.x - TOOLTIP_WIDTH / 2, PLOT_LEFT, plotRight - TOOLTIP_WIDTH)
    : 0;
  const tooltipY = readout && readout.y < 80 ? readout.y + 14 : 24;
  const tooltipHeight = readout?.range ? 34 : 22;

  return (
    <div className="soc-timeline" data-testid="soc-timeline">
      <div className="soc-timeline-header">
        <h3>SoC timeline</h3>
        <span>{isShort ? "charging starts now" : `until ${formatClockTime(nowMs + totalHours * HOUR_MS)}`}</span>
      </div>
      <div
        ref={containerRef}
        className="soc-timeline-chart"
        role="slider"
        tabIndex={0}
        aria-label="SoC timeline. Use arrow keys to read SoC and range over time."
        aria-valuemin={0}
        aria-valuemax={Math.round(totalHours * 60)}
        aria-valuenow={Math.round(keyboardValue * 60)}
        aria-valuetext={[keyboardDescription.time, keyboardDescription.soc, keyboardDescription.range]
          .filter(Boolean)
          .join(", ")}
        onKeyDown={handleKeyDown}
        onBlur={() => setScrubHours(null)}
      >
        <svg
          ref={svgRef}
          width="100%"
          viewBox={`0 0 ${width} ${HEIGHT}`}
          aria-hidden="true"
          onPointerDown={handlePointerDown}
          onPointerMove={handlePointerMove}
          onPointerUp={handlePointerEnd}
          onPointerCancel={handlePointerEnd}
          onPointerLeave={handlePointerEnd}
        >
          <defs>
            <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
              <stop offset="0" className="soc-timeline-fill-start" />
              <stop offset="1" className="soc-timeline-fill-end" />
            </linearGradient>
          </defs>
          {nights.map((night) => (
            <rect
              key={night.x}
              className="soc-timeline-night"
              data-testid="soc-timeline-night"
              x={night.x}
              y={PLOT_TOP}
              width={night.width}
              height={PLOT_BOTTOM - PLOT_TOP}
            />
          ))}
          <g className="soc-timeline-grid">
            {gridValues.map((value) => (
              <line key={value} x1={PLOT_LEFT} y1={yFor(value)} x2={plotRight} y2={yFor(value)} />
            ))}
          </g>
          <g className="soc-timeline-label" textAnchor="end">
            {gridValues.map((value) => (
              <text key={value} x={PLOT_LEFT - 6} y={yFor(value) + 4}>
                {value}%
              </text>
            ))}
          </g>
          <line className="soc-timeline-target" x1={PLOT_LEFT} y1={targetY} x2={plotRight} y2={targetY} />
          <text className="soc-timeline-label soc-timeline-label--target" x={PLOT_LEFT + 4} y={targetY - 5}>
            Target {targetSoC.toFixed(0)}%
          </text>
          {areaPath && <path d={areaPath} fill={`url(#${gradientId})`} />}
          {timeline.isScheduled && (
            <path
              className="soc-timeline-waiting"
              d={`M${PLOT_LEFT} ${startY} L${startX} ${startY}`}
            />
          )}
          {chargePath && (
            <path className="soc-timeline-line" d={chargePath} data-testid="soc-timeline-line" />
          )}
          {timeline.isScheduled && waitingWidth >= 60 && startLabelBelow && (
            <text className="soc-timeline-label" x={PLOT_LEFT + waitingWidth / 2} y={startY - 7} textAnchor="middle">
              Waiting
            </text>
          )}
          {nightHours && widestNight && widestNight.width >= NIGHT_LABEL_WIDTH && (
            <text
              className="soc-timeline-label soc-timeline-label--night"
              x={widestNight.x + widestNight.width / 2}
              y={nightLabelY}
              textAnchor="middle"
            >
              {widestNight.width >= NIGHT_HOURS_LABEL_WIDTH
                ? `Night ${nightHours.nightStart}–${nightHours.nightEnd}`
                : "Night"}
            </text>
          )}
          <circle className="soc-timeline-now" cx={PLOT_LEFT} cy={startY} r={4} />
          {timeline.isScheduled && (
            <>
              <circle className="soc-timeline-dot" cx={startX} cy={startY} r={4.5} />
              <text
                className="soc-timeline-label soc-timeline-label--accent"
                x={startLabelX}
                y={startLabelBelow ? startY + 19 : startY - 9}
                textAnchor="middle"
              >
                Start {formatClockTime(nowMs + startDelayHours * HOUR_MS)}
              </text>
            </>
          )}
          <line className="soc-timeline-departure" x1={endX} y1={PLOT_TOP - 6} x2={endX} y2={PLOT_BOTTOM} />
          <circle
            className={isShort ? "soc-timeline-dot soc-timeline-dot--warning" : "soc-timeline-dot"}
            cx={endX}
            cy={endY}
            r={4.5}
          />
          <text className="soc-timeline-label soc-timeline-label--strong" x={endX} y={10} textAnchor="end">
            {endLabel}
          </text>
          <g className="soc-timeline-label" textAnchor="middle">
            {ticks.map((tick) => (
              <text key={tick.label} x={tick.x} y={198}>
                {tick.label}
              </text>
            ))}
          </g>
          {readout && (
            <g data-testid="soc-timeline-readout">
              <line className="soc-timeline-cursor" x1={readout.x} y1={PLOT_TOP} x2={readout.x} y2={PLOT_BOTTOM} />
              <circle className="soc-timeline-cursor-dot" cx={readout.x} cy={readout.y} r={5} />
              <rect className="soc-timeline-tooltip" x={tooltipX} y={tooltipY} width={TOOLTIP_WIDTH} height={tooltipHeight} rx={8} />
              <text className="soc-timeline-tooltip-text" x={tooltipX + TOOLTIP_WIDTH / 2} y={tooltipY + 15} textAnchor="middle">
                {readout.time} · {readout.soc}
              </text>
              {readout.range && (
                <text className="soc-timeline-tooltip-subtext" x={tooltipX + TOOLTIP_WIDTH / 2} y={tooltipY + 28} textAnchor="middle">
                  {readout.range}
                </text>
              )}
            </g>
          )}
        </svg>
      </div>
      <p className="soc-timeline-hint">Tap or drag on the chart to see SoC and range at any time.</p>
    </div>
  );
};

export default SocTimelineChart;
