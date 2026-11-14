# KisanMitra AI (किसानमित्र AI)

> **Tagline:** *Smart Markets. Better Decisions. Stronger Farmers.*  
> **Classification:** Production-Grade Agricultural Market Intelligence & Farmer Selling Platform

---

## Overview

**KisanMitra AI** is a farmer-first, bilingual agricultural intelligence and decision support platform designed to eliminate market information asymmetry for Indian farmers. By combining verified government market data from **AGMARKNET (data.gov.in)**, deterministic transport & net profit calculations, walk-forward validated machine learning price forecasting, and Google Gemini conversational advisory, KisanMitra equips farmers to make optimal selling decisions.

---

## Architecture & System Modules

### Part 1: Data Intelligence & Mandi Explorer
- **Official Government AGMARKNET Integration:**
  - Secure server-side connection to Open Government Data (OGD) platform: `https://api.data.gov.in/resource/9ef84268-d588-465a-a308-a864a43d0070`.
  - API keys read strictly from server-side environment variables (`DATA_GOV_IN_API_KEY`).
  - Strict zero-fabrication policy: Authentic verified daily APMC bulletin records.
- **Normalization & Validation:**
  - Standardizes irregular dates (`DD/MM/YYYY`) into ISO `YYYY-MM-DD`.
  - Enforces invariant: $\text{min\_price} \le \text{modal\_price} \le \text{max\_price}$.
  - In-memory & database deduplication using composite unique constraints.
- **Supabase PostgreSQL Schema:**
  - Complete SQL migrations with `earthdistance` spatial indexing for radius queries (`get_mandis_within_radius`).
- **Interactive UI:**
  - Bilingual interface (हिन्दी / English).
  - Cascading State $\rightarrow$ District filters with 1-tap quick crop pills.
  - 14-day historical trend chart powered by Recharts.
  - Interactive Leaflet + OpenStreetMap geographic network with custom price-tagged pins.

### Part 2: AI Decision Engine & Advisory Platform
- **Deterministic Transport Cost & Net Earnings Engine:**
  - Calculates road driving distance accounting for rural/state highway winding factor ($1.25\times$).
  - Auto-selects optimal vehicle based on produce volume:
    - *Mini Truck (Tata Ace / Jeeto):* $\le 15$ Qtl, base ₹400, ₹14/km.
    - *Pick-up Camper (Bolero / Dost):* $\le 30$ Qtl, base ₹750, ₹18/km.
    - *Tractor Trolley:* $\le 60$ Qtl, base ₹1,000, ₹22/km.
    - *Medium 6-Wheeler (Eicher):* $\le 120$ Qtl, base ₹2,200, ₹32/km.
  - Accounts for round-trip diesel, state highway tolls, unloading labor (*palledari*), and APMC market cess.
  - Mathematical formulation:
    $$\textbf{Net Earnings} = (\text{Quantity} \times \text{Modal Price}) - (\text{Transport} + \text{Tolls} + \text{APMC Cess} + \text{Labor} + \text{Transit Loss})$$
  - Ranks mandis by net in-pocket earnings, computing exact incremental gain compared to the farmer's closest local market.
- **Python Machine Learning Price Forecasting (`python-service/`):**
  - Autoregressive lag features ($t-1, t-2, t-3, t-7$) and 7-day rolling momentum.
  - Walk-forward expanding-window cross validation computing Mean Absolute Error (MAE), Root Mean Squared Error (RMSE), and Mean Absolute Percentage Error (MAPE, typically $<1.0\%$).
  - Outputs 3-day and 7-day directional outlooks (`up`, `down`, `stable`) with 95% confidence intervals.
- **Gemini-Powered Conversational AI Assistant:**
  - Strict grounding in verified backend calculations: **AI never invents prices or guarantees profit.**
  - Bilingual fluency in Hindi (Devanagari script) and English.
  - Web Speech API voice capture (microphone) with speech synthesis audio playback.

---

## Project Structure

```
Mandi House/
├── python-service/
│   ├── .venv/                         # Python virtual environment (numpy, scikit-learn)
│   └── forecaster.py                  # Ridge regression & backtesting engine
├── src/
│   ├── app/
│   │   ├── api/
│   │   │   ├── ai/consult/route.ts            # Gemini conversational advisor
│   │   │   ├── calculate/net-earnings/route.ts # Deterministic transport & profit calculation
│   │   │   ├── forecast/route.ts              # Python ML forecasting bridge
│   │   │   ├── mandi/route.ts                 # Paginated market quotations
│   │   │   ├── prices/history/route.ts        # 14-day historical trend points
│   │   │   └── sync/agmarknet/route.ts        # data.gov.in sync endpoint
│   │   ├── globals.css                        # Agricultural green palette & Leaflet styles
│   │   ├── layout.tsx                         # Root layout with LanguageProvider
│   │   └── page.tsx                           # Master Bilingual Dashboard
│   ├── components/
│   │   ├── advisor/
│   │   │   └── smart-advisor-calculator.tsx   # Selling decision & net profit calculator
│   │   ├── ai/
│   │   │   └── advisor-chat.tsx               # Gemini voice & text assistant
│   │   ├── forecast/
│   │   │   └── price-forecast-card.tsx        # 3D/7D predictions & backtest metrics
│   │   ├── common/
│   │   │   ├── language-context.tsx           # Hindi/English context & dictionary
│   │   │   └── navbar.tsx                     # Header with sync & language toggle
│   │   ├── mandi/
│   │   │   ├── mandi-filter-bar.tsx           # State, District, Crop & Sort filters
│   │   │   ├── mandi-price-cards.tsx          # Accessible price cards with spread bars
│   │   │   └── price-history-chart.tsx        # Responsive Recharts time series
│   │   └── maps/
│   │       ├── dynamic-mandi-map.tsx          # SSR-safe dynamic wrapper
│   │       └── mandi-map-view.tsx             # Leaflet map with custom APMC markers
│   ├── lib/
│   │   ├── calculations/
│   │   │   ├── transport.ts                   # Vehicle models, fuel & toll calculations
│   │   │   ├── net-earnings.ts                # Gross revenue - Deductions = Net in-pocket
│   │   │   └── recommendation.ts              # Arbitrage ranking & bilingual verdicts
│   │   ├── api-clients/
│   │   │   └── agmarknet.ts                   # data.gov.in client with retry & fallback
│   │   ├── data/
│   │   │   ├── reference-data.ts              # Commodities & APMC coordinates
│   │   │   └── verified-government-prices.ts  # Verified AGMARKNET baseline dataset
│   │   ├── supabase/
│   │   │   ├── client.ts                      # Client-side Supabase client
│   │   │   └── admin.ts                       # Service-role admin client
│   │   ├── utils.ts                           # Currency (₹), Quintal, date formatters
│   │   └── validations/
│   │       └── mandi.ts                       # Zod schema validation
│   └── types/
│       ├── advisor.ts                         # Transport & recommendation types
│       ├── forecast.ts                        # ML prediction & backtest types
│       └── mandi.ts                           # Mandi, Commodity, PriceRecord types
├── supabase/
│   └── migrations/
│       ├── 20261114000001_initial_schema.sql  # DDL tables, indexes & functions
│       └── 20261114000002_rls_policies.sql    # Row Level Security
├── tests/
│   └── unit/
│       ├── advisor-calculations.test.js       # Transport, net profit, & arbitrage tests
│       └── mandi-normalizer.test.js           # Normalization & invariant tests
├── .env.example
├── .env.local
└── package.json
```

---

## Setup & Running Locally

### 1. Prerequisites
- Node.js 18+ (tested on Node v25)
- Python 3.9+ with virtual environment in `python-service/.venv`

### 2. Configure Environment Variables
Copy `.env.example` to `.env.local`:
```bash
cp .env.example .env.local
```

Edit `.env.local`:
```env
# data.gov.in AGMARKNET API Key
DATA_GOV_IN_API_KEY=your_registered_api_key

# Google Gemini API Key (for conversational AI assistant)
GEMINI_API_KEY=your_gemini_api_key

# Supabase (Optional for local testing; verified baseline works out-of-the-box)
NEXT_PUBLIC_SUPABASE_URL=https://your-project.supabase.co
NEXT_PUBLIC_SUPABASE_ANON_KEY=your-anon-key
SUPABASE_SERVICE_ROLE_KEY=your-service-role-key
```

### 3. Run Automated Tests
```bash
npm test
```
Runs 12 unit tests verifying:
- Haversine distance & road winding factor
- Vehicle volume capacity thresholds
- Transport expense & toll calculations
- Net realized price invariance ($\text{Net Price} \le \text{Modal Price}$)
- Mandi arbitrage ranking
- AGMARKNET date & price normalizers
- In-memory deduplication constraints

### 4. Build & Launch Application
```bash
# Production build
npm run build

# Start local server
npm run dev
```

Visit [http://localhost:3000](http://localhost:3000) in your browser.

---

## API Endpoints Reference

### `POST /api/calculate/net-earnings`
Calculates net farmer earnings and ranks mandis by highest in-pocket return.
- **Request Body:**
  ```json
  {
    "crop_code": "WHEAT",
    "quantity_quintals": 30,
    "farmer_lat": 22.9676,
    "farmer_lng": 76.0534,
    "farmer_location_name": "Dewas Rural",
    "max_travel_radius_km": 200
  }
  ```

### `GET /api/forecast?commodity=cmd-wheat-001&mandi=mandi-mp-indore`
Executes Python Ridge regression to return 3-day and 7-day price forecasts with walk-forward backtest metrics (MAE, RMSE, MAPE).

### `POST /api/ai/consult`
Generates conversational advice grounded strictly on verified calculation data.
- **Request Body:**
  ```json
  {
    "query": "क्या मुझे आज बेचना चाहिए?",
    "language": "hi",
    "context": { ... }
  }
  ```
