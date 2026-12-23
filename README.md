# EV Charging Calculator

A simple web application to calculate electric vehicle charging metrics based on car and charging details.

## Features

- **Charge Planning:** Set the current and target SoC and an optional departure time to see charging time, energy, cost, and range added (km).
- **Charging Details Input:** Configure charging power (kW or Amps) and an optional electricity price.
- **Car Information Input:** Set usable battery capacity (kWh) and energy consumption (kWh/100km).
- **Calculated Results:** Displays current and total range (km), charging power (kW), and charging speed (%/h and km/h).
- **Responsive Design:** Primarily designed for mobile use.
- **Persistent State:** Input values are saved in the browser's local storage.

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
