#!/usr/bin/env python3
"""
Read-only MetaTrader 5 HTTP Bridge for Windows.
Uses only Python stdlib + the official MetaTrader5 SDK.
NO order execution endpoints exist in this service.
"""

from __future__ import annotations

import hmac
import json
import os
import sys
import threading
from datetime import datetime, timezone
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from typing import Any
from urllib.parse import parse_qs, urlparse

try:
    import MetaTrader5 as mt5
except ImportError as exc:
    print(
        "ERROR: MetaTrader5 package is not installed. "
        "Run: pip install -r mt5-bridge/requirements.txt",
        file=sys.stderr,
    )
    raise SystemExit(1) from exc


MT5_LOCK = threading.Lock()


def load_dotenv(path: str) -> None:
    if not os.path.isfile(path):
        return
    with open(path, "r", encoding="utf-8") as fh:
        for line in fh:
            stripped = line.strip()
            if not stripped or stripped.startswith("#") or "=" not in stripped:
                continue
            key, val = stripped.split("=", 1)
            key = key.strip()
            val = val.strip().strip('"').strip("'")
            if key and key not in os.environ:
                os.environ[key] = val


SCRIPT_DIR = os.path.dirname(os.path.abspath(__file__))
load_dotenv(os.path.join(SCRIPT_DIR, ".env"))
load_dotenv(os.path.join(os.path.dirname(SCRIPT_DIR), ".env"))

HOST = os.environ.get("MT5_BRIDGE_HOST", "127.0.0.1").strip() or "127.0.0.1"
PORT = int(os.environ.get("MT5_BRIDGE_PORT", "8787"))
BRIDGE_KEY = os.environ.get("MT5_BRIDGE_KEY", "").strip()
SYMBOL_PREFIX = os.environ.get("MT5_SYMBOL_PREFIX", "").strip()
SYMBOL_SUFFIX = os.environ.get("MT5_SYMBOL_SUFFIX", "").strip()

TIMEFRAME_MAP = {
    "M1": mt5.TIMEFRAME_M1,
    "1M": mt5.TIMEFRAME_M1,
    "M5": mt5.TIMEFRAME_M5,
    "5M": mt5.TIMEFRAME_M5,
    "M15": mt5.TIMEFRAME_M15,
    "15M": mt5.TIMEFRAME_M15,
    "M30": mt5.TIMEFRAME_M30,
    "30M": mt5.TIMEFRAME_M30,
    "H1": mt5.TIMEFRAME_H1,
    "1H": mt5.TIMEFRAME_H1,
    "H4": mt5.TIMEFRAME_H4,
    "4H": mt5.TIMEFRAME_H4,
    "D1": mt5.TIMEFRAME_D1,
    "1D": mt5.TIMEFRAME_D1,
    "W1": mt5.TIMEFRAME_W1,
    "1W": mt5.TIMEFRAME_W1,
}


def ensure_connected() -> tuple[bool, str | None]:
    if mt5.terminal_info() is not None:
        return True, None
    if not mt5.initialize():
        code, msg = mt5.last_error()
        return False, f"MT5 initialize failed ({code}): {msg}"
    return True, None


def resolve_symbol(raw_symbol: str) -> str | None:
    symbol = raw_symbol.strip()
    if not symbol:
        return None
    candidates = [symbol]
    if SYMBOL_PREFIX or SYMBOL_SUFFIX:
        candidates.insert(0, f"{SYMBOL_PREFIX}{symbol}{SYMBOL_SUFFIX}")
    # Common broker suffix fallback if user didn't configure one explicitly
    for sfx in ("m", ".pro", ".raw", ".c", "_i", "micro"):
        if not symbol.endswith(sfx):
            candidates.append(f"{symbol}{sfx}")

    for cand in candidates:
        info = mt5.symbol_info(cand)
        if info is not None:
            if not info.visible:
                mt5.symbol_select(cand, True)
            return cand
    return None


def to_iso_utc(epoch_sec: int | float) -> str:
    return datetime.fromtimestamp(float(epoch_sec), tz=timezone.utc).strftime("%Y-%m-%dT%H:%M:%SZ")


def serialize_tick(symbol: str, tick: Any) -> dict[str, Any]:
    t_sec = (int(tick.time_msc) / 1000.0) if getattr(tick, "time_msc", 0) else float(tick.time)
    now_sec = datetime.now(timezone.utc).timestamp()
    age_seconds = max(0.0, round(now_sec - t_sec, 2))
    iso_time = to_iso_utc(t_sec)
    return {
        "symbol": symbol,
        "bid": float(tick.bid),
        "ask": float(tick.ask),
        "last": float(tick.last or tick.bid),
        "time": iso_time,
        "provider_time": iso_time,
        "age_seconds": age_seconds,
        "stale": age_seconds > 120.0,
        "time_msc": int(t_sec * 1000),
    }


def serialize_rates(rates: Any) -> list[dict[str, Any]]:
    candles: list[dict[str, Any]] = []
    for row in rates:
        spread = int(row["spread"]) if "spread" in row.dtype.names else 0
        vol = int(row["tick_volume"])
        candles.append(
            {
                "time": to_iso_utc(int(row["time"])),
                "time_msc": int(row["time"]) * 1000,
                "open": float(row["open"]),
                "high": float(row["high"]),
                "low": float(row["low"]),
                "close": float(row["close"]),
                "volume": vol,
                "tick_volume": vol,
                "spread_points": spread,
            }
        )
    return candles


class BridgeHandler(BaseHTTPRequestHandler):
    server_version = "R007K17-MT5-Bridge/1.0"

    def log_message(self, format: str, *args: Any) -> None:
        ts = datetime.now(timezone.utc).strftime("%H:%M:%S")
        print(f"[{ts}] {self.address_string()} - {format % args}")

    def _send_json(self, status: int, payload: dict[str, Any]) -> None:
        body = json.dumps(payload).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Cache-Control", "no-store")
        self.send_header("X-Read-Only", "true")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _check_auth(self) -> bool:
        if not BRIDGE_KEY:
            return True
        provided = self.headers.get("X-MT5-Bridge-Key", "").strip()
        return bool(provided) and hmac.compare_digest(provided, BRIDGE_KEY)

    def do_HEAD(self) -> None:
        self.do_GET()

    def do_POST(self) -> None:
        self._send_json(405, {"error": "Read-only bridge: only GET/HEAD allowed."})

    def do_PUT(self) -> None:
        self.do_POST()

    def do_DELETE(self) -> None:
        self.do_POST()

    def do_PATCH(self) -> None:
        self.do_POST()

    def do_GET(self) -> None:
        if not self._check_auth():
            self._send_json(401, {"error": "Unauthorized: invalid X-MT5-Bridge-Key"})
            return

        parsed = urlparse(self.path)
        path = parsed.path.rstrip("/") or "/health"
        qs = parse_qs(parsed.query)

        with MT5_LOCK:
            ok, err = ensure_connected()
            if not ok:
                self._send_json(503, {"status": "disconnected", "error": err})
                return

            if path in ("/health", "/status"):
                term = mt5.terminal_info()
                acct = mt5.account_info()
                is_demo = bool(acct is not None and acct.trade_mode == mt5.ACCOUNT_TRADE_MODE_DEMO)
                connected = bool(term and term.connected and acct is not None)
                account_type = "DEMO" if is_demo else ("REAL" if acct is not None else "NOT CONFIRMED")
                maxbars = int(term.maxbars) if (term and hasattr(term, "maxbars")) else 50000
                self._send_json(
                    200,
                    {
                        "ok": connected,
                        "status": "ok" if connected else "disconnected",
                        "provider": "mt5",
                        "readOnly": True,
                        "connected": connected,
                        "account_type": account_type,
                        "company": term.company if term else None,
                        "server": acct.server if acct else None,
                        "maxbars_setting": maxbars,
                        "message": f"Exness {account_type} confirmed ({acct.server})" if connected else "MT5 disconnected",
                        "timeUtc": datetime.now(timezone.utc).isoformat(),
                    },
                )
                return

            if path == "/symbols":
                raw = mt5.symbols_get() or []
                names = [s.name for s in raw[:1000]]
                self._send_json(200, {"count": len(names), "symbols": names})
                return

            if path == "/quote":
                raw_sym = (qs.get("symbol") or [""])[0]
                resolved = resolve_symbol(raw_sym)
                if not resolved:
                    self._send_json(404, {"error": f"Symbol not found in MT5: {raw_sym}"})
                    return
                tick = mt5.symbol_info_tick(resolved)
                if tick is None:
                    self._send_json(503, {"error": f"No tick available for {resolved}"})
                    return
                self._send_json(200, {"ok": True, "provider": "mt5", **serialize_tick(resolved, tick)})
                return

            if path == "/quotes":
                raw_list = (qs.get("symbols") or [""])[0]
                requested = [s.strip() for s in raw_list.split(",") if s.strip()][:100]
                quotes: dict[str, Any] = {}
                for sym in requested:
                    resolved = resolve_symbol(sym)
                    if not resolved:
                        continue
                    tick = mt5.symbol_info_tick(resolved)
                    if tick is not None:
                        quotes[sym] = serialize_tick(resolved, tick)
                self._send_json(200, {"provider": "mt5", "count": len(quotes), "quotes": quotes})
                return

            if path in ("/candles", "/rates"):
                raw_sym = (qs.get("symbol") or [""])[0]
                tf_key = (qs.get("timeframe") or ["M15"])[0].upper()
                count_raw = (qs.get("count") or qs.get("limit") or ["5000"])[0]
                offset_raw = (qs.get("offset") or ["0"])[0]
                term = mt5.terminal_info()
                maxbars = int(term.maxbars) if (term and hasattr(term, "maxbars")) else 100000
                safe_max = max(10, maxbars - 1) if maxbars > 0 else 99999
                try:
                    count = max(10, min(safe_max, int(count_raw)))
                except ValueError:
                    count = min(5000, safe_max)
                try:
                    offset = max(0, min(500000, int(offset_raw)))
                except ValueError:
                    offset = 0

                tf = TIMEFRAME_MAP.get(tf_key)
                if tf is None:
                    self._send_json(400, {"error": f"Unsupported timeframe: {tf_key}"})
                    return

                resolved = resolve_symbol(raw_sym)
                if not resolved:
                    self._send_json(404, {"error": f"Symbol not found in MT5: {raw_sym}"})
                    return

                rates = mt5.copy_rates_from_pos(resolved, tf, offset, count)
                if rates is None or len(rates) == 0:
                    self._send_json(
                        200 if offset > 0 else 503,
                        {
                            "provider": "mt5",
                            "source": "MT5",
                            "symbol": raw_sym.upper(),
                            "mt5Symbol": resolved,
                            "timeframe": tf_key,
                            "offset": offset,
                            "hasMore": False,
                            "count": 0,
                            "candles": [],
                        },
                    )
                    return

                candles = serialize_rates(rates)
                term = mt5.terminal_info()
                maxbars = int(term.maxbars) if (term and hasattr(term, "maxbars")) else 100000
                tick = mt5.symbol_info_tick(resolved) if offset == 0 else None
                price = float(tick.bid) if tick else candles[-1]["close"]
                self._send_json(
                    200,
                    {
                        "ok": True,
                        "provider": "mt5",
                        "source": "MT5",
                        "mode": "recent",
                        "symbol": raw_sym.upper(),
                        "mt5Symbol": resolved,
                        "timeframe": tf_key,
                        "offset": offset,
                        "hasMore": len(candles) >= count,
                        "price": price,
                        "count": len(candles),
                        "earliest_time": candles[0]["time"] if candles else None,
                        "latest_time": candles[-1]["time"] if candles else None,
                        "chunks_fetched": 1,
                        "maxbars_setting": maxbars,
                        "capped_by_maxbars": len(candles) >= maxbars,
                        "candles": candles,
                    },
                )
                return

            if path == "/history-depth":
                raw_sym = (qs.get("symbol") or ["EURUSD"])[0]
                tf_key = (qs.get("timeframe") or ["M15"])[0].upper()
                tf = TIMEFRAME_MAP.get(tf_key) or mt5.TIMEFRAME_M15
                resolved = resolve_symbol(raw_sym)
                if not resolved:
                    self._send_json(404, {"ok": False, "error": f"Symbol not found in MT5: {raw_sym}"})
                    return
                term = mt5.terminal_info()
                maxbars = int(term.maxbars) if (term and hasattr(term, "maxbars")) else 100000
                probe = max(1000, maxbars - 1) if maxbars > 0 else 99999
                rates = mt5.copy_rates_from_pos(resolved, tf, 0, probe)
                depth = len(rates) if rates is not None else 0
                oldest_iso = to_iso_utc(int(rates[0]["time"])) if depth > 0 else None
                newest_iso = to_iso_utc(int(rates[-1]["time"])) if depth > 0 else None
                self._send_json(
                    200,
                    {
                        "ok": True,
                        "provider": "mt5",
                        "symbol": resolved,
                        "timeframe": tf_key,
                        "availableBars": depth,
                        "maxbars_setting": maxbars,
                        "earliest_time": oldest_iso,
                        "latest_time": newest_iso,
                        "oldestTime": int(rates[0]["time"]) * 1000 if depth > 0 else None,
                        "newestTime": int(rates[-1]["time"]) * 1000 if depth > 0 else None,
                    },
                )
                return

            if path == "/ticks":
                raw_sym = (qs.get("symbol") or [""])[0]
                count_raw = (qs.get("count") or ["100"])[0]
                try:
                    count = max(1, min(1000, int(count_raw)))
                except ValueError:
                    count = 100

                resolved = resolve_symbol(raw_sym)
                if not resolved:
                    self._send_json(404, {"error": f"Symbol not found in MT5: {raw_sym}"})
                    return

                now_utc = datetime.now(timezone.utc)
                raw_ticks = mt5.copy_ticks_from(resolved, now_utc, count, mt5.COPY_TICKS_ALL)
                ticks = []
                if raw_ticks is not None:
                    for t in raw_ticks[-count:]:
                        ticks.append(
                            {
                                "time": int(t["time_msc"]),
                                "bid": float(t["bid"]),
                                "ask": float(t["ask"]),
                            }
                        )
                self._send_json(200, {"provider": "mt5", "symbol": resolved, "count": len(ticks), "ticks": ticks})
                return

        self._send_json(404, {"error": f"Endpoint not found: {path}"})


def main() -> None:
    if not BRIDGE_KEY:
        print("WARNING: MT5_BRIDGE_KEY is empty. Set MT5_BRIDGE_KEY in .env before exposing beyond localhost.")
    ok, err = ensure_connected()
    if ok:
        term = mt5.terminal_info()
        print(f"Connected to MT5: {term.company if term else 'Unknown'}")
    else:
        print(f"WARNING: {err} (bridge will retry on incoming requests)")

    server = ThreadingHTTPServer((HOST, PORT), BridgeHandler)
    print(f"[MT5 Bridge] Read-only server listening on http://{HOST}:{PORT}")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        print("\n[MT5 Bridge] Shutting down...")
    finally:
        server.server_close()
        mt5.shutdown()


if __name__ == "__main__":
    main()
