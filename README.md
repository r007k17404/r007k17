# R007K17 Market Terminal

Zero-dependency Node.js (>=20, ESM) market terminal featuring a **Premium Black** UI, read-only MT5 bridge proxy, Biquote failover, and an economic calendar normalizing Financial Modeling Prep (FMP) + Fed/BoE/BoJ RSS feeds to **BST (UTC+6 / `Asia/Dhaka`)**.

## Project Structure

```text
.
├── package.json              # Node >=20, "type": "module", scripts: dev / start / test
├── .env.example              # Env-var names only (NEVER commit real keys)
├── .gitignore                # Ignore .env, node_modules, logs, *.db, .venv
├── README.md                 # Local run, cPanel Setup Node.js App & GitHub auto-deploy
├── .github/workflows/        # cPanel Git pull / deploy workflow template
├── config/
│   ├── markets.json          # 53 MT5/Biquote symbol mappings
│   └── providers.defaults.json
├── server/
│   ├── index.js              # HTTP server, static files, security headers, CORS, rate limit
│   ├── config.js             # Env loader + /config/runtime.js (public config only)
│   ├── routes/
│   │   ├── mt5Proxy.js       # Read-only /api/mt5/* proxy using X-MT5-Bridge-Key
│   │   └── calendar.js       # /api/calendar: FMP (FMP_API_KEY) + Fed/BoE/BoJ RSS (BST UTC+6)
│   └── utils/http.js         # JSON responder, origin check, rate limiter
├── public/
│   ├── index.html            # Clean semantic shell ONLY
│   ├── css/
│   │   ├── tokens.css        # Single clean Premium Black token system
│   │   └── app.css           # Layout, rails, drawers, modals, responsive rules
│   └── js/
│       ├── main.js           # App bootstrap
│       ├── providers.js      # MT5 + Biquote + failover manager
│       ├── calendar.js       # Economic calendar panel (3D LEDs + 20px mini-cal)
│       └── store.js          # localStorage wrapper (drawings, prefs, historyLimit)
└── mt5-bridge/
    └── README.md             # Windows VPS Python read-only bridge contract
```

## Local Run

Requires **Node.js >= 20**.

```bash
cp .env.example .env
# Edit .env with your local settings (optional for UI preview)
npm run dev
```

Open `http://127.0.0.1:3000`.

### Scripts

- `npm run dev` — starts the server with `node --watch`
- `npm start` — production start
- `npm test` — runs built-in `node --test` smoke tests

> **Note:** No real API keys are ever committed or exposed to the browser. `/config/runtime.js` only emits public, non-secret configuration values.

## cPanel "Setup Node.js App" Deployment

1. Upload or clone this repository into your cPanel app directory (e.g., `/home/<cpanel_user>/r007k17`).
2. In cPanel, open **Setup Node.js App** → **Create Application**:
   - **Node.js version:** `20.x` or newer (matching `>=20`)
   - **Application mode:** `Production`
   - **Application root:** `r007k17` (path relative to home directory)
   - **Application URL:** your domain or subdomain
   - **Application startup file:** `server/index.js`
3. Add environment variables in cPanel's UI (or place a `.env` file in the application root — never commit `.env` to Git):
   - `NODE_ENV=production`
   - `ALLOWED_ORIGINS=https://yourdomain.com`
   - `MT5_BRIDGE_URL`, `MT5_BRIDGE_KEY`
   - `FMP_API_KEY`
   - `BIQUOTE_BASE_URL` (optional)
4. Click **Save** and **Restart** (since there are zero npm dependencies, `npm install` is instant).

## GitHub Auto-Deploy to cPanel

A template workflow is included at `.github/workflows/deploy-cpanel.yml`.

To enable automated deploys on push to `main`:

1. Configure GitHub repository **Secrets** (`Settings → Secrets and variables → Actions`):
   - `CPANEL_SSH_HOST` — your server hostname/IP
   - `CPANEL_SSH_USER` — your cPanel SSH username
   - `CPANEL_SSH_PORT` — SSH port (usually `22`)
   - `CPANEL_SSH_PRIVATE_KEY` — deploy SSH private key
   - `CPANEL_APP_DIR` — absolute path on cPanel (e.g., `/home/username/r007k17`)
2. Ensure the cPanel directory is a Git clone pointing at `origin` (`main`) with a read-only deploy key if the repo is private.
3. Each push to `main` runs `npm test` first, then pulls `main` on cPanel and touches `tmp/restart.txt` so Passenger reloads Node.js cleanly.

## MT5 Bridge Notice

The official `MetaTrader5` Python SDK **only runs on Windows**. See [mt5-bridge/README.md](mt5-bridge/README.md) for the read-only VPS bridge contract.
