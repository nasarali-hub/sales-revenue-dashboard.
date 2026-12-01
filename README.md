# PulseBI — Sales & Revenue Analysis Dashboard

A modern, interactive **Sales & Revenue Analysis Dashboard** built with React, TypeScript, Vite, Tailwind CSS, and Recharts.

## Features

- **Data Source Hub:**
  - Drag-and-drop **CSV** (`papaparse`) and **Excel** (`.xlsx`, `.xls` via `xlsx`) upload with automatic and manual column mapping.
  - Local **SQLite** (`.db` / `.sqlite`) inspection and import powered by `sql.js`.
  - Simulated **PostgreSQL / MySQL** connection modal loading a built-in 650-row enterprise dataset.
  - Built-in **500-row sample dataset** loaded out of the box (plus `sample_sales_data.csv` in the project root).
- **Executive KPI Cards:** Total Revenue, Total Units Sold, Average Order Value (AOV), and Top-Performing Product with dynamic period-over-period change badges.
- **Interactive Slicers:** Sticky filter bar with date presets (`Last 7 Days`, `Last 30 Days`, `This Quarter`, `Year to Date`, `All Time`), custom date range inputs, category pill toggles, multi-select Region and Sales Channel dropdowns, and an active-filter reset counter.
- **Interactive Visualizations:**
  - Revenue & Sales Trend area/line chart with Day / Week / Month granularity and Revenue vs. Units comparison.
  - Top 10 Performing Products horizontal bar chart sorted by Revenue or Units Sold.
  - Cross-filtering Revenue by Category donut chart and Region × Category stacked bar chart.
- **Automated Business Insights & Data Explorer:** Dynamically computed executive insights alongside a searchable, sortable, paginated transactions table with **Export Filtered CSV** and light/dark mode support.

## Getting Started

```bash
npm install
npm run dev
```

## Build & Lint

```bash
npm run build
npm run lint
```
