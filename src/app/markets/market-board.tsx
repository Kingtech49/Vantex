"use client";

import { useEffect, useMemo, useState } from "react";
import { Activity, AlertCircle, RefreshCw, Wifi, WifiOff } from "lucide-react";

type SymbolRow = {
  symbol?: string;
  underlying_symbol?: string;
  display_name?: string;
  underlying_symbol_name?: string;
  market?: string;
  market_display_name?: string;
  submarket?: string;
  submarket_display_name?: string;
  subgroup?: string;
  pip?: number;
  pip_size?: number;
};
type Tick = { quote: number; epoch: number; symbol?: string; underlying_symbol?: string };
type DerivMessage = { error?: { message?: string }; active_symbols?: SymbolRow[]; tick?: Tick };
type Category = "All" | "Forex" | "Synthetic Indices" | "Commodities" | "Crash & Boom" | "Volatility Indices";

function symbolCode(item: SymbolRow) {
  return item.underlying_symbol || item.symbol || "";
}

function symbolName(item: SymbolRow) {
  return item.underlying_symbol_name || item.display_name || symbolCode(item);
}

function categoryOf(item: SymbolRow): Category {
  const value = `${symbolName(item)} ${symbolCode(item)} ${item.market_display_name ?? item.market ?? ""} ${item.submarket_display_name ?? item.submarket ?? ""} ${item.subgroup ?? ""}`.toLowerCase();
  if (value.includes("crash") || value.includes("boom")) return "Crash & Boom";
  if (value.includes("volatility")) return "Volatility Indices";
  if (value.includes("forex") || value.includes("currency")) return "Forex";
  if (value.includes("synthetic") || value.includes("derived") || value.includes("random_index") || value.includes("continuous_index")) return "Synthetic Indices";
  if (value.includes("commodity") || value.includes("commodities")) return "Commodities";
  return "All";
}

function formatQuote(value: number, pip = 2) {
  const digits = Math.min(Math.max(pip, 2), 8);
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);
}

export default function MarketBoard() {
  const [symbols, setSymbols] = useState<SymbolRow[]>([]);
  const [ticks, setTicks] = useState<Record<string, Tick>>({});
  const [category, setCategory] = useState<Category>("All");
  const [connection, setConnection] = useState<"connecting" | "live" | "offline" | "error">("connecting");
  const [error, setError] = useState("");
  const [refreshKey, setRefreshKey] = useState(0);

  useEffect(() => {
    let socket: WebSocket | null = null;
    let cancelled = false;
    let reconnectTimer: ReturnType<typeof setTimeout> | undefined;
    let heartbeat: ReturnType<typeof setInterval> | undefined;
    let retry = 0;

    function connect() {
      setConnection("connecting");
      setError("");
      socket = new WebSocket("wss://api.derivws.com/trading/v1/options/ws/public");
      socket.onopen = () => {
        retry = 0;
        setConnection("connecting");
        socket?.send(JSON.stringify({ active_symbols: "brief", req_id: 1 }));
        heartbeat = setInterval(() => {
          if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ ping: 1 }));
        }, 30000);
      };
      socket.onmessage = (event) => {
        let message: DerivMessage;
        try { message = JSON.parse(event.data); } catch { return; }
        if (message.error) {
          setConnection("error");
          setError(message.error.message || "Deriv market feed returned an error.");
          return;
        }
        if (message.active_symbols || message.tick) setConnection("live");
        if (Array.isArray(message.active_symbols)) {
          const available = message.active_symbols.filter((item) => symbolCode(item));
          setSymbols(available);
          const selected = available.filter((item) => categoryOf(item) !== "All").slice(0, 18);
          for (const item of selected) {
            socket?.send(JSON.stringify({ ticks: symbolCode(item), subscribe: 1 }));
          }
        }
        if (message.tick?.quote !== undefined) {
          const tick = message.tick;
          const code = tick.underlying_symbol || tick.symbol || "";
          if (code) setTicks((current) => ({ ...current, [code]: tick }));
        }
      };
      socket.onerror = () => {
        setConnection("error");
        setError("Unable to reach the Deriv public market feed. Please retry.");
      };
      socket.onclose = (event) => {
        if (heartbeat) clearInterval(heartbeat);
        if (cancelled) return;
        setConnection("offline");
        setError(`Deriv closed the market connection (code ${event.code}${event.reason ? `: ${event.reason}` : ""}). Reconnecting…`);
        reconnectTimer = setTimeout(connect, Math.min(15000, 1500 * (retry + 1)));
        retry += 1;
      };
    }

    connect();
    return () => {
      cancelled = true;
      if (reconnectTimer) clearTimeout(reconnectTimer);
      if (heartbeat) clearInterval(heartbeat);
      socket?.close();
    };
  }, [refreshKey]);

  const filtered = useMemo(() => symbols.filter((item) => category === "All" || categoryOf(item) === category), [symbols, category]);
  const visible = filtered.slice(0, 60);

  return (
    <section className="market-board">
      <div className="market-board-top">
        <div><div className="eyebrow">INSTRUMENTS</div><h2>Available markets</h2></div>
        <div className={`market-connection ${connection}`}>{connection === "live" ? <Wifi size={15}/> : <WifiOff size={15}/>} {connection === "live" ? "FEED CONNECTED" : connection.toUpperCase()}</div>
      </div>
      <div className="market-tabs">
        {(["All", "Forex", "Synthetic Indices", "Commodities", "Crash & Boom", "Volatility Indices"] as Category[]).map((item) => <button key={item} className={category === item ? "selected" : ""} onClick={() => setCategory(item)}>{item}</button>)}
      </div>
      {error && <div className="market-error"><AlertCircle size={16}/>{error}</div>}
      {symbols.length === 0 ? <div className="market-loading"><Activity size={20}/><strong>{connection === "connecting" ? "Connecting to Deriv market feed…" : "Waiting for market instruments…"}</strong><span>Market prices will appear when the feed responds.</span></div> : (
        <div className="market-table-wrap"><table className="market-table"><thead><tr><th>INSTRUMENT</th><th>MARKET</th><th>LIVE PRICE</th><th>FEED</th></tr></thead><tbody>
          {visible.map((item) => { const code = symbolCode(item); const tick = ticks[code]; return <tr key={code}><td><strong>{symbolName(item)}</strong><small>{code}</small></td><td>{categoryOf(item) === "All" ? item.market_display_name || item.market || "Other" : categoryOf(item)}</td><td className="market-price">{tick ? formatQuote(tick.quote, item.pip_size ?? item.pip) : "—"}</td><td><span className={tick ? "tick-live" : "tick-wait"}>{tick ? "LIVE" : "WAITING"}</span></td></tr>; })}
        </tbody></table></div>
      )}
      {symbols.length > 0 && <div className="market-board-bottom"><span>Showing {visible.length} of {filtered.length} instruments</span><button onClick={() => setRefreshKey((value) => value + 1)}><RefreshCw size={13}/> Refresh feed</button></div>}
    </section>
  );
}
