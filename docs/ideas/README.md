# Feature Ideas

This directory contains standalone feature proposals for the EV Charging Calculator.

To build one with Claude Code, run `/implement-idea <name>`, for example `/implement-idea saved-car-profiles`. Without a name, it lists what is left.

## Status

Ideas not listed here have not been started.

| Idea | Status |
|------|--------|
| [Charging Cost Calculator](./charging-cost-calculator.md) | Built. The session cost and cost-to-full results were later removed on purpose. |
| [Target SoC and Time to Target](./target-soc-and-time-to-target.md) | Built |
| [Departure Time Planner](./departure-time-planner.md) | Built |
| [Home Charging Scenarios](./home-charging-scenarios.md) | Built as the one-tap power presets |
| [Charging Efficiency and Losses](./charging-efficiency-and-losses.md) | Partly built: the calculations accept an efficiency value, but there is no input for it |

The specs were written in March 2026. Where one mentions something the app no longer has, such as separate volts and amps inputs or a charging duration, follow the current app.

## Recommended Build Order

### High ROI

- [Charging Cost Calculator](./charging-cost-calculator.md)
  - [Charging Cost Calculator V2](./charging-cost-calculator-v2.md)
- [Target SoC and Time to Target](./target-soc-and-time-to-target.md)
- [Saved Car Profiles](./saved-car-profiles.md)
- [Home Charging Scenarios](./home-charging-scenarios.md)
- [Charging Efficiency and Losses](./charging-efficiency-and-losses.md)

### Product Depth

- [Departure Time Planner](./departure-time-planner.md)
- [Seasonal Consumption Mode](./seasonal-consumption-mode.md)
- [Battery Buffer Visualization](./battery-buffer-visualization.md)
- [Trip Readiness Calculator](./trip-readiness-calculator.md)
- [Session History](./session-history.md)

### Advanced Modeling

- [Charging Curve Model](./charging-curve-model.md)
- [Compare Charging Setups](./compare-charging-setups.md)

### UX Improvements

- [Unit and Profile Presets](./unit-and-profile-presets.md)
- [Shareable Calculator State](./shareable-calculator-state.md)
- [Better Input Modes](./better-input-modes.md)
- [Validation and Warnings](./validation-and-warnings.md)

## Notes

- Each idea file includes a summary, rationale, scope, implementation notes, and success criteria.
- The `High ROI` section is the best place to start if you want the fastest improvement in practical usefulness.
- The `Advanced Modeling` section is better suited for deeper changes to the charging logic.
