# AirSight Pakistan

**Data-Driven Air Quality Monitoring, Analysis & Forecasting**

AirSight Pakistan is an academic and portfolio environmental research web application designed to monitor air quality, analyze historical pollution and meteorological trends, and display short-term atmospheric model forecasts across three major cities in Punjab, Pakistan:

1. **Lahore** (`31.5204° N, 74.3587° E`)
2. **Gujranwala** (`32.1877° N, 74.1945° E`)
3. **Faisalabad** (`31.4504° N, 73.1350° E`)

---

## Core Modules

1. **Overview Dashboard**: Live snapshots for Lahore, Gujranwala, and Faisalabad (US EPA AQI, PM2.5, PM10, NO₂, Temperature, Humidity, Wind Speed), most/least polluted city rankings, city comparison bar chart, and recent 24-hour trend chart.
2. **Air Quality Monitoring**: City-level deep dive with pollutant concentrations, meteorological variables including compass wind direction, 24-hour pollutant profile, and WHO 2021 24-hour guideline reference comparison.
3. **Historical Analysis**: Past 7, 14, or 30 days of hourly and daily assimilated reanalysis data, PM2.5 vs. PM10 comparisons, dual-axis weather-versus-pollution charts, and multi-city historical comparisons.
4. **Pollution Forecast**: Interactive 24-hour, 48-hour, and 72-hour atmospheric model forecasts (PM2.5, PM10, NO₂, US AQI), explicitly attributed to Open-Meteo / ECMWF CAMS, plus a documented Phase 2 Machine Learning roadmap.
5. **Pollution Map**: Interactive Leaflet map centered on Punjab with color-coded US EPA AQI markers, city inspection popups, basemap toggle, legend, and transparent ground-station coverage disclosure.
6. **Environmental Insights**: Real-time bivariate Pearson correlation analysis (*r*) and scatter plots examining temperature, relative humidity, and wind speed against PM2.5, alongside a cross-city exceedance summary table.
7. **Research & Methodology**: Formal academic documentation covering research background, objectives, research questions, study area, data sources, methodology, limitations, and future machine-learning research plans.

---

## Technology Stack

- **Frontend**: React 19, TypeScript, Tailwind CSS v4, Recharts, Leaflet, Lucide Icons
- **Backend**: Node.js, Express (`server.ts`) with input validation and 15-minute in-memory TTL caching
- **Data APIs**:
  - Open-Meteo Air Quality API (`https://air-quality-api.open-meteo.com/v1/air-quality`)
  - Open-Meteo Weather API (`https://api.open-meteo.com/v1/forecast`)

---

## Scientific Integrity & Data Accuracy

- **No fabricated measurements**: All displayed readings are retrieved live from Open-Meteo APIs.
- **Missing values preserved**: Missing upstream fields remain `null` and render as `N/A` rather than `0`.
- **Modeled vs. observed distinction**: Clearly distinguishes ECMWF CAMS gridded atmospheric model data (~40 km resolution) from direct street-level ground monitoring stations.
- **AQI scale clarity**: All AQI numbers explicitly reference the **US EPA AQI (0–500)** scale.
- **Transparent forecasting**: Forecasts are labeled as external Open-Meteo CAMS atmospheric model forecasts—no fake local ML predictions are generated.

---

## Future Machine Learning Phase (Phase 2)

A dedicated Python pipeline (`Python`, `Pandas`, `Scikit-learn`) will be trained on archived multi-seasonal observations in a subsequent development phase to benchmark:
- **Models**: Random Forest, XGBoost, LightGBM
- **Evaluation Metrics**: MAE, RMSE, and R-squared (R²)

---

## Installation & Running Locally

```bash
# 1. Install dependencies
npm install

# 2. Run the full-stack development server (Express API + Vite frontend on port 3000)
npm run dev

# 3. Type-check and build for production
npm run lint
npm run build

# 4. Run production server
NODE_ENV=production npm start
```

Open `http://localhost:3000` in your browser.
