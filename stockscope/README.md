# StockScope

Full-stack stock market analysis web application built with **React + Vite**, **Plotly**, **Python FastAPI**, **SQLite**, and live external market data.

## Project Structure

```
stockscope/
├── backend/
│   ├── .env.example
│   ├── requirements.txt
│   └── app/
│       ├── main.py
│       ├── config.py
│       ├── database.py
│       ├── models.py
│       ├── schemas.py
│       ├── auth.py
│       ├── routers/
│       │   ├── auth_router.py
│       │   ├── stocks_router.py
│       │   ├── watchlist_router.py
│       │   ├── alerts_router.py
│       │   └── reports_router.py
│       └── services/
│           ├── market_data.py
│           ├── technicals.py
│           └── report_generator.py
└── frontend/
    ├── .env.example
    ├── index.html
    ├── package.json
    ├── vite.config.js
    └── src/
        ├── App.jsx
        ├── main.jsx
        ├── index.css
        ├── api/client.js
        ├── context/AuthContext.jsx
        ├── components/
        └── pages/
```

## Setup & Run

### 1. Backend (FastAPI + SQLite)
```bash
cd backend
cp .env.example .env
# Edit .env to set SECRET_KEY and optional FINNHUB_API_KEY / ALPHA_VANTAGE_API_KEY
.venv\Scripts\uvicorn app.main:app --reload --port 8000
```

### 2. Frontend (React + Vite)
```bash
cd frontend
npm run dev
```

Open `http://localhost:5173`.
