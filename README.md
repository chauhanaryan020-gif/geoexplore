# GeoExplore – Location-Based Smart Discovery Platform

GeoExplore is a full-stack location intelligence and smart place discovery web application built with **React.js + Leaflet**, **Node.js + Express**, **Python + FastAPI**, and **MySQL**.

## Core Features
- **GPS-Based Nearby Places**: Browser Geolocation API (`GPS`) or interactive map click-to-relocate pin, Haversine distance queries in MySQL, radius slider (`1–25 km`), category chips, full-text search, and 1-click **OSM Sync** (imports real OpenStreetMap Overpass POIs around any GPS coordinate into MySQL).
- **Location Recommendations (`For You`)**: Hybrid Python FastAPI recommender scoring nearby places by proximity decay, user preference profile, saved favorites similarity (TF-IDF cosine), Bayesian rating, price tier, and time-of-day context (`morning`, `afternoon`, `evening`, `night`).
- **Interactive Map Navigation**: OpenStreetMap + Leaflet map with custom category pins, radius boundary circle, detail drawers, and live **OSRM road routing** with turn-by-turn steps and direct line preview fallback.
- **AI-Powered Place Suggestions (`AI Discover`)**: Natural-language query parsing (extracts categories, vibes/amenities, budget, distance constraints like `"under 4 km"`, and time of day), TF-IDF semantic matching, and optional **Gemini** or **OpenAI** LLM summary synthesis.
- **Explorer Accounts, Reviews & Saved Places**: JWT authentication, customizable category/vibe preferences, persistent MySQL reviews with transactional rating updates, and bookmarking.

---

## Project Structure

```text
geoexplore/
├── database/
│   ├── schema.sql          # MySQL 8.0 tables & indexes
│   └── seed.sql            # 24 curated places + demo explorer account
├── ai-service/             # Python FastAPI + scikit-learn AI recommender
│   ├── app/
│   │   ├── main.py         # /health, /recommend, /ai-suggest
│   │   ├── recommender.py  # Hybrid TF-IDF + geo + intent + optional LLM
│   │   ├── db.py           # PyMySQL data access
│   │   └── schemas.py      # Pydantic models
│   ├── tests/test_recommender.py
│   └── requirements.txt
├── backend/                # Node.js + Express + mysql2 REST API
│   ├── src/
│   │   ├── config/db.js
│   │   ├── controllers/
│   │   ├── middleware/auth.js
│   │   ├── routes/
│   │   ├── utils/geo.js
│   │   ├── app.js
│   │   └── server.js
│   └── tests/geo.test.js
├── frontend/               # React.js + Vite + Leaflet UI
│   └── src/
│       ├── api/client.js
│       ├── components/
│       ├── constants/categories.js
│       ├── styles/index.css
│       └── App.jsx
└── docker-compose.yml
```

---

## Quick Start (Local Setup)

### Prerequisites
- **MySQL 8.0+**
- **Python 3.10+**
- **Node.js 20+**

### 1. Database Setup (MySQL)
```sql
SOURCE database/schema.sql;
SOURCE database/seed.sql;
```
Or from terminal:
```bash
mysql -u root -p < database/schema.sql
mysql -u root -p < database/seed.sql
```

### 2. Python AI Microservice (`port 8000`)
```bash
cd ai-service
python -m venv .venv
# Windows PowerShell: .venv\Scripts\Activate.ps1
# macOS/Linux: source .venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # Configure MySQL credentials & optional GEMINI_API_KEY / OPENAI_API_KEY
uvicorn app.main:app --reload --port 8000
```

### 3. Node.js Backend API (`port 5000`)
```bash
cd backend
npm install
cp .env.example .env   # Configure MYSQL_HOST, MYSQL_USER, MYSQL_PASSWORD, JWT_SECRET
npm run dev
```

### 4. React Frontend (`port 5173`)
```bash
cd frontend
npm install
npm run dev
```
Open `http://localhost:5173` in your browser.

### Demo Explorer Credentials
- **Email**: `demo@geoexplore.app`
- **Password**: `demo1234`

---

## Alternative: Docker Compose
If you have Docker installed:
```bash
docker compose up --build
```
Wait for MySQL healthcheck and open `http://localhost:5173`.
