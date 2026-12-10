# Night Watch — Byte City Bank Fraud Detection Engine

Real-time fraud detection rule engine and unified simulator UI built for **RUET CSE Fest 2K27 — Byte City AI Hackathon (Mission 01: Night Watch)**.

---

## Architecture & Project Structure

The backend and frontend are unified into a single deployable Node.js + TypeScript + Express service inside `backend/`, with the interactive Judge & Stress Inspector UI served from `backend/public/`.

```text
ByteCityBank/
├── backend/
│   ├── public/                  # Unified Frontend UI (served at GET /)
│   │   ├── index.html           # Judge Suite, Drag-and-Drop Night Replay & Event Inspector
│   │   ├── styles.css           # Dark-mode UI with upload/progress/status animations
│   │   └── app.js               # Auto-health check, OOO wave runner & 5-night stress suite
│   ├── src/
│   │   ├── controllers/
│   │   │   ├── healthController.ts   # GET /health -> {"status":"ok"}
│   │   │   └── decideController.ts   # POST /decide -> validation, session, pipeline
│   │   ├── services/
│   │   │   ├── keywordCatalog.ts     # Keyword Table (§2) event fields, built-in facts, f.* features
│   │   │   ├── ruleCompiler.ts       # English-to-AST compiler + cache + optional GEMINI_API_KEY fallback
│   │   │   ├── ruleEvaluator.ts      # Strict-type AST evaluator (priority/id order, stop flag, missing-safe)
│   │   │   ├── featureEngine.ts      # History-based f.* & built-in facts calculator (Asia/Dhaka UTC+06:00)
│   │   │   ├── bankLedger.ts         # Account balances, holds, hourly capacity, freezes, ANALYST_VERDICT
│   │   │   ├── decisionPipeline.ts   # 7-step Bank Mechanics pipeline (§10.2)
│   │   │   └── sessionManager.ts     # Per-session isolation, async-mutex, OOO buffer, idempotency cache
│   │   ├── validators/
│   │   │   └── requestValidator.ts   # 400 error validation (MALFORMED_JSON, MISSING_FIELD, etc.)
│   │   ├── utils/
│   │   │   └── timeUtils.ts          # Timestamp validation & Dhaka (UTC+06:00) calendar/hour helpers
│   │   ├── db/
│   │   │   └── neonClient.ts         # Optional non-blocking async audit hook (when DATABASE_URL is set)
│   │   ├── types/
│   │   │   └── index.ts              # TypeScript interfaces for events, rules, responses & errors
│   │   └── server.ts                 # Express app, CORS, JSON error handler & static UI serving
│   ├── tests/
│   │   ├── night0.test.ts            # Automated verification against Night_Watch_Night_0.json
│   │   └── comprehensive.test.ts     # Validation, OOO timeout, concurrency, hold capacity & verdict tests
│   ├── package.json
│   └── tsconfig.json
├── Night_Watch_Night_0.json          # Official practice night (P-03)
├── Night_Watch_Problem_Statement.pdf
├── Night_Watch_Rule_Language.pdf
└── README.md
```

---

## API Contract

| Method | Path | Purpose |
| :--- | :--- | :--- |
| `GET` | `/` | Serves the unified **Night Watch Judge & Stress Inspector UI** (`backend/public/index.html`). |
| `GET` | `/health` | Returns HTTP `200` with `{"status":"ok"}`. |
| `GET` | `/decide` | Returns JSON usage info (browser-friendly). |
| `POST` | `/decide` | Processes an incoming banking/security event and returns the synchronous decision within 8s. |

### Error Handling
- `400`: `MALFORMED_JSON`, `MISSING_FIELD`, `INVALID_FIELD`, `UNKNOWN_TYPE`, `UNKNOWN_SESSION`, `UNKNOWN_ACCOUNT`
- `409`: `PAYLOAD_MISMATCH` (same `seq`, different payload), `STALE_SEQ` (arrived after `gap_timeout_ms` skipped its slot)
- `422`: `COMPILATION_FAILED` (ruleset compilation failure on `SESSION_START` or `RULES_UPDATE`)

---

## Running Locally

### Prerequisites
- **Node.js** v20+ (tested on Node v24.14.0)
- **npm**

### 1. Install Dependencies & Build
```bash
cd backend
npm install
npm run build
```

### 2. Start the Server (Development or Production)
```bash
# Development mode (auto-reload with tsx)
npm run dev

# Or Production mode (runs compiled dist/server.js)
npm start
```

The server starts on `http://0.0.0.0:3000` (or `process.env.PORT`).
- Open **`http://localhost:3000/`** in your browser to access the **Unified Inspector UI**.
- Check **`http://localhost:3000/health`** -> returns `{"status":"ok"}`.

### 3. Optional Environment Variables
```bash
# Optional: Fallback LLM compiler for unseen English rule phrasing
export GEMINI_API_KEY="your_gemini_api_key"

# Optional: Server port (defaults to 3000)
export PORT=3000
```

---

## Running Automated Tests

All tests spin up an isolated HTTP server instance and verify status codes, decisions, reason codes, matched rules, actions, balances, and facts.

```bash
cd backend

# 1. Verify official Night 0 (P-03) deliveries including out-of-order wave [4, 3]
npm run test:night0

# 2. Verify validation, OOO gap_timeout_ms, STALE_SEQ, idempotency, hold capacity & analyst verdicts
npm run test:suite
```

---

## Testing with the Unified UI & `curl`

### Using the Browser UI (`http://localhost:3000/`)
1. On load, the top bar automatically pings `/health` and shows live latency.
2. **Judge Multi-Night Suite:** Click **"Run Full Judge Suite (5 Parallel Nights)"** to concurrently test Night 0, Rush Hour mutex concurrency, OOO timeout + idempotency, Ledger + Hold Capacity + Analyst Verdict, and 400 Validation.
3. **Night JSON Upload & Replay:** Drag & drop any Night JSON file (or click **"Load Night 0 (P-03)"**) to replay deliveries with OOO wave simulation and inspect per-field `PASS`/`FAIL` results.
4. **Manual Event Sender:** Select an event template (`SESSION_START`, `TRANSFER`, `ANALYST_VERDICT`, etc.) and send it directly to `POST /decide`.

### Using `curl`
```bash
# Health check
curl http://localhost:3000/health

# Start a session (seq: 1)
curl -X POST http://localhost:3000/decide \
  -H "Content-Type: application/json" \
  -d '{
    "session_id": "S-DEMO",
    "seq": 1,
    "type": "SESSION_START",
    "ts": "2026-12-10T22:30:00+06:00",
    "received_at": "2026-12-10T22:30:00+06:00",
    "config": {
      "night_start": "2026-12-10T22:30:00+06:00",
      "night_end": "2026-12-11T04:00:00+06:00",
      "hold_capacity_per_hour": 5,
      "gap_timeout_ms": 1500,
      "accounts": [{"account_id": "A-1", "customer_id": "C-1", "balance": 50000}],
      "rules": {"version": "R-1", "default": {"decision": "APPROVE", "reason": "NONE"}, "rules": []}
    }
  }'
```

---

## Deployment Guide (Render / Railway / Koyeb)

1. Push the repository to GitHub (`main` branch).
2. Create a new **Web Service** connected to your repository:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Environment Variables (optional):** `GEMINI_API_KEY`
3. Once deployed, verify `https://<your-service-url>/health` returns `{"status":"ok"}`.
4. Submit `https://<your-service-url>` (without trailing slash) in the hackathon submission form.
5. *(Recommended for free-tier hosting)* Set up a 10-minute ping on `/health` via UptimeRobot to keep the instance warm during the 48-hour evaluation window.
