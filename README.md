# Night Watch — Byte City Bank Fraud Detection Engine

Real-time fraud detection rule engine and unified simulator UI built for **RUET CSE Fest 2K27 — Byte City AI Hackathon (Mission 01: Night Watch)**.

## Live Hosted Service

- **Base URL (Submission):** `https://bytecitybank-0oc8.onrender.com`
- **Unified Web UI:** https://bytecitybank-0oc8.onrender.com/
- **Health Check:** https://bytecitybank-0oc8.onrender.com/health (`{"status":"ok"}`)
- **Decision Endpoint:** `POST https://bytecitybank-0oc8.onrender.com/decide`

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

### Using the Browser UI (`http://localhost:3000/` or `https://bytecitybank-0oc8.onrender.com/`)

1. **Auto-Connect & Health Check:**
   - Open `https://bytecitybank-0oc8.onrender.com/` (or `http://localhost:3000/` locally).
   - The **Engine URL** auto-detects the current host and pings `/health` on load, turning the status badge green (`OK (..ms)`).

2. **Run the Judge Multi-Night Stress Suite:**
   - Click **"Run Full Judge Suite (5 Parallel Nights)"** to concurrently test Night 0 (OOO + Rules), Rush Hour (10 concurrent transfers), OOO timeout + `STALE_SEQ` + Idempotency, Ledger + `HOLD_CAPACITY_EXCEEDED` + `ANALYST_VERDICT`, and 400 Validation.
   - Live scoreboard cards display **Checks Passed**, **Concurrent Nights**, **Avg / Max Latency**, and **8s Timeout SLA**.

3. **Upload & Load a Night JSON File:**
   - **Load Night 0:** Click **"Load Night 0 (P-03)"** to load the official practice night with a fresh `session_id`.
   - **Upload Any Night JSON:** Drag & drop a `.json` file (such as `Night_Watch_Night_0.json`) into the **Drag & drop** box (or click it to browse). An animated progress bar parses the file and shows a confirmation toast.
   - **Auto-run & Results:** With **"Auto-run on upload"** checked, the night executes immediately (including concurrent OOO waves). Otherwise, click **"Run Night (with OOO)"**. The table shows `Seq`, `Type`, `Wave`, `HTTP`, `Decision`, `Reason Codes`, `Matched Rules`, `Balance After`, `Facts`, and `PASS`/`FAIL`.

4. **Manual Input & Output (`POST /decide`):**
   - Under **3. Manual Event Sender (POST /decide)**, pick a template from the dropdown (`SESSION_START`, `LOGIN`, `SIM_SWAP`, `RULES_UPDATE`, `TRANSFER`, `ANALYST_VERDICT`, `SESSION_END`) or paste your own JSON payload into the editor.
   - Click **"Send to POST /decide"**. The **Response Inspector** on the right displays the HTTP status badge, latency (`ms`), and formatted JSON output (`decision`, `reason_codes`, `matched_rules`, `balance_after`, `facts`, `explanation`, or `error`).
   - **Quick Manual Sequence Example** (paste sequentially using `session_id: "S-MAN-1"`):
     1. **SESSION_START (`seq: 1`)** -> returns `200 ACK` (opens account `A-101` with balance `80000` and rule `R-ATO-01`):
        ```json
        {
          "session_id": "S-MAN-1",
          "seq": 1,
          "type": "SESSION_START",
          "ts": "2026-12-10T22:30:00+06:00",
          "received_at": "2026-12-10T22:30:00+06:00",
          "config": {
            "night_start": "2026-12-10T22:30:00+06:00",
            "night_end": "2026-12-11T04:00:00+06:00",
            "hold_capacity_per_hour": 5,
            "gap_timeout_ms": 1500,
            "accounts": [{ "account_id": "A-101", "customer_id": "C-101", "balance": 80000 }],
            "rules": {
              "version": "R-1",
              "default": { "decision": "APPROVE", "reason": "NONE" },
              "rules": [
                {
                  "id": "R-ATO-01",
                  "priority": 10,
                  "enabled": true,
                  "text": "If the customer's SIM was swapped 60 minutes ago or less, and it's a transfer to a payee they have never paid before, then hold it for the analysts as an account takeover, and keep checking the rest."
                }
              ]
            }
          }
        }
        ```
     2. **SIM_SWAP (`seq: 2`)** -> returns `200 ACK`:
        ```json
        {
          "session_id": "S-MAN-1",
          "seq": 2,
          "type": "SIM_SWAP",
          "ts": "2026-12-10T22:45:00+06:00",
          "received_at": "2026-12-10T22:45:02+06:00",
          "customer": {
            "id": "C-101", "segment": "SALARIED", "age_band": "26-35",
            "account_age_days": 900, "last_active_days": 1, "avg_monthly_out": 30000, "home_geo": "Dhaka"
          }
        }
        ```
     3. **TRANSFER (`seq: 3`)** -> returns `200 HOLD` with `balance_after: 65000`:
        ```json
        {
          "session_id": "S-MAN-1",
          "seq": 3,
          "type": "TRANSFER",
          "ts": "2026-12-10T23:00:00+06:00",
          "received_at": "2026-12-10T23:00:01+06:00",
          "customer": {
            "id": "C-101", "segment": "SALARIED", "age_band": "26-35",
            "account_age_days": 900, "last_active_days": 1, "avg_monthly_out": 30000, "home_geo": "Dhaka"
          },
          "account_id": "A-101", "amount": 15000, "rail": "NPSB", "device_id": "D-99", "geo": "Rajshahi",
          "counterparty": { "account_id": "X-555", "bank": "City Bank", "name": "Unknown Trader", "first_seen": null },
          "memo": "urgent payment"
        }
        ```
     4. **ANALYST_VERDICT (`seq: 4`)** -> returns `200 ACK` (releases the `15000` hold back to `80000`):
        ```json
        {
          "session_id": "S-MAN-1",
          "seq": 4,
          "type": "ANALYST_VERDICT",
          "ts": "2026-12-10T23:05:00+06:00",
          "received_at": "2026-12-10T23:05:00+06:00",
          "ref_seq": 3,
          "verdict": "FRAUD"
        }
        ```

### Using `curl` (Live or Local)
```bash
# Health check (live hosted URL)
curl https://bytecitybank-0oc8.onrender.com/health

# Health check (local)
curl http://localhost:3000/health

# Start a session (seq: 1) against live URL
curl -X POST https://bytecitybank-0oc8.onrender.com/decide \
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

## Deployment Guide (Render)

1. Push the repository to GitHub (`main` branch).
2. Create a new **Web Service** on Render connected to your repository:
   - **Root Directory:** `backend`
   - **Build Command:** `npm install && npm run build`
   - **Start Command:** `npm start`
   - **Environment Variables (optional):** `GEMINI_API_KEY`
3. Verify the live deployment:
   - `GET https://bytecitybank-0oc8.onrender.com/health` returns `{"status":"ok"}`.
   - `GET https://bytecitybank-0oc8.onrender.com/` opens the Unified Judge & Stress Inspector UI.
4. Submit `https://bytecitybank-0oc8.onrender.com` (without trailing slash) in the hackathon submission form.
5. *(Recommended for free-tier hosting)* Set up a 10-minute ping on `https://bytecitybank-0oc8.onrender.com/health` via UptimeRobot to keep the instance warm during the 48-hour evaluation window.
