# MT5 Read-Only Bridge (Windows VPS Reference)

> **Important:** The official `MetaTrader5` Python SDK **requires Python on Windows** (it communicates directly with a running MetaTrader 5 desktop terminal). It cannot run natively on Linux cPanel hosting.

This folder is the reference contract for the separate read-only bridge service hosted on your Windows VPS. The Node.js server proxies requests from `/api/mt5/*` to your VPS while keeping `MT5_BRIDGE_KEY` strictly server-side.

## Authentication Header

Every proxied request from Node.js includes:

```http
X-MT5-Bridge-Key: <MT5_BRIDGE_KEY>
X-Read-Only: true
```

Your Windows VPS bridge should reject requests missing or failing constant-time comparison against `MT5_BRIDGE_KEY` with `401 Unauthorized`.

## Read-Only Endpoints Allowlisted by `server/routes/mt5Proxy.js`

Only `GET` and `HEAD` methods are forwarded. Any `POST`, `PUT`, `PATCH`, or `DELETE` request is rejected at the Node.js proxy with `405 Method Not Allowed`.

- `GET /health` — bridge & MT5 terminal connectivity status
- `GET /status` — terminal metadata (read-only status, server time)
- `GET /symbols` — available symbols list
- `GET /quote?symbol=EURUSD` — latest bid/ask/time tick for one symbol
- `GET /quotes?symbols=EURUSD,GBPUSD` — latest ticks for multiple symbols
- `GET /candles?symbol=EURUSD&timeframe=M15&count=500` — OHLCV candle history
- `GET /rates?symbol=EURUSD&timeframe=M15&count=500` — alias for candle rates
- `GET /ticks?symbol=EURUSD&count=200` — recent tick history

## Security Recommendations

- Run the Python bridge in a read-only mode (never expose order execution endpoints).
- Use an **investor (read-only) MT5 password** on the VPS terminal.
- Restrict inbound VPS firewall access to your cPanel server's outbound IP over HTTPS (reverse proxy via Caddy/Nginx/IIS).
- Never commit your bridge `.env` or `.venv/` directory.
