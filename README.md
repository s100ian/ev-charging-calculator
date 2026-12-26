# EV Charging Calculator

A simple web application to calculate electric vehicle charging metrics based on car and charging details.

## Features

- **Car Information Input:** Set usable battery capacity (kWh) and energy consumption (kWh/100km) to see the total range (km) and cost per 100 km.
- **Several Cars:** Save up to 10 cars and swipe between them. Each keeps its own name, battery, consumption, and current and target SoC; the charging details and the departure time are shared.
- **Charging Details Input:** Configure charging power (kW or Amps) and the electricity price.
- **Charge Planning:** Set the current and target SoC and an optional departure time, picked from your last three or on scroll wheels. Without a departure time, charging starts right away.
- **Day and Night Tariff:** Enter one price per kWh, or separate day and night prices with your own night hours, to see how much of the charge falls under each. Until you set prices, it uses €0.15458 by day and €0.09226 by night.
- **Calculated Results:** Shows when to start charging and when the car is ready, with a chart of the SoC over time, plus charging time, speed, range, energy, and cost.
- **Responsive Design:** Primarily designed for mobile use.
- **Persistent State:** Input values are saved in the browser's local storage.
- **Bulgarian and English:** Follows the browser's language until you switch with the globe button.

## Technologies Used

- React
- TypeScript
- Vite
- CSS

## Development Approach

This application was developed using an iterative, AI-assisted approach ("Vibe coding technique"), focusing on rapid prototyping and refinement based on requirements.

## Installation & Usage

1.  Clone the repository:
    ```bash
    git clone https://github.com/s100ian/ev-charging-calculator.git
    cd ev-charging-calculator
    ```
2.  Install dependencies:
    ```bash
    npm install
    ```
3.  Run the development server:
    ```bash
    npm run dev
    ```
4.  Open your browser and navigate to the local URL provided by Vite (usually `http://localhost:5173`).

## Deployment

The application is deployed to GitHub Pages by GitHub Actions on every push to `main`. Each deploy is tagged `vX.Y.Z`: `MAJOR.MINOR` come from `package.json`, and the patch number counts the commits merged since the last `package.json` version change (see `scripts/app-version.ts`).
