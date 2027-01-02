"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import { CandlestickSeries, createChart, type UTCTimestamp } from "lightweight-charts";
import { Activity, AlertCircle, RefreshCw, Wifi, WifiOff, TrendingUp } from "lucide-react";

type SymbolRow = {
  symbol?: string; underlying_symbol?: string; display_name?: string; underlying_symbol_name?: string;
  market?: string; market_display_name?: string; submarket?: string; submarket_display_name?: string;
  subgroup?: string; pip?: number; pip_size?: number;
};
type Tick = { quote: number; epoch: number; symbol?: string; underlying_symbol?: string };
type Candle = { epoch: number; open: number; high: number; low: number; close: number };
type DerivMessage = { error?: { message?: string }; active_symbols?: SymbolRow[]; tick?: Tick; candles?: Candle[]; candle?: Candle };
type Category = "All" | "Forex" | "Synthetic Indices" | "Commodities" | "Crash & Boom" | "Volatility Indices";
const intervals = [{ label: "1m", value: 60 }, { label: "5m", value: 300 }, { label: "15m", value: 900 }, { label: "1h", value: 3600 }, { label: "1D", value: 86400 }];

function symbolCode(item: SymbolRow) { return item.underlying_symbol || item.symbol || ""; }
function symbolName(item: SymbolRow) { return item.underlying_symbol_name || item.display_name || symbolCode(item); }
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
  return new Intl.NumberFormat("en-US", { minimumFractionDigits: digits, maximumFractionDigits: digits }).format(value);\n}\n\nfunction PriceChart({ symbol, pip }: { symbol: string; pip: number }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const chartRef = useRef<ReturnType<typeof createChart> | null>(null);
  const seriesRef = useRef<any>(null);
  const [period, setPeriod] = useState(300);
  const [status, setStatus] = useState<"loading" | "live" | "error">("loading");
  const [message, setMessage] = useState("");

  useEffect(() => {
    const element = containerRef.current;
    if (!element) return;
    const chart = createChart(element, {
      width: element.clientWidth,
      height: 340,
      layout: { background: { color: "#0b1220" }, textColor: "#9aa8bc" },
      grid: { vertLines: { color: "rgba(148,163,184,.08)" }, horzLines: { color: "rgba(148,163,184,.08)" } },
      rightPriceScale: { borderColor: "rgba(148,163,184,.18)" },
      timeScale: { borderColor: "rgba(148,163,184,.18)", timeVisible: true, secondsVisible: false },
      crosshair: { mode: 1 },
    });
    const series = chart.addSeries(CandlestickSeries, {
      upColor: "#16c784", downColor: "#ea3943",
      borderUpColor: "#16c784", borderDownColor: "#ea3943",
      wickUpColor: "#16c784", wickDownColor: "#ea3943",
    });
    chartRef.current = chart;
    seriesRef.current = series;
    const resize = () => chart.applyOptions({ width: element.clientWidth });
    window.addEventListener("resize", resize);
    return () => {
      window.removeEventListener("resize", resize);
      chart.remove();
      chartRef.current = null;
      seriesRef.current = null;
    };
  }, []);

  useEffect(() => {
    if (!symbol || !seriesRef.current) return;
    let socket: WebSocket | null = null;
    let cancelled = false;
    setStatus("loading");
    setMessage("");
    seriesRef.current.setData([]);
    chartRef.current?.timeScale().fitContent();
    try {
      socket = new WebSocket("wss://api.derivws.com/trading/v1/options/ws/public");
      socket.onopen = () => socket?.send(JSON.stringify({
        ticks_history: symbol, adjust_start_time: 1, count: 100, end: "latest",
        style: "candles", granularity: period, subscribe: 1
      }));
      socket.onmessage = (event) => {
        let data: DerivMessage;
        try { data = JSON.parse(event.data); } catch { return; }
        if (data.error) {
          if (!cancelled) { setStatus("error"); setMessage(data.error.message || "Chart data unavailable."); }
          return;
        }
        if (data.candles?.length) {
          const rows = data.candles.map(c => ({
            time: c.epoch as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close
          }));
          seriesRef.current?.setData(rows);
          chartRef.current?.timeScale().fitContent();
          setStatus("live");
        }
        if (data.candle) {
          const c = data.candle;
          seriesRef.current?.update({
            time: c.epoch as UTCTimestamp, open: c.open, high: c.high, low: c.low, close: c.close
          });
          setStatus("live");
        }
      };
      socket.onerror = () => {
        if (!cancelled) { setStatus("error"); setMessage("Could not connect to the Deriv chart feed."); }
      };
    } catch {
      setStatus("error");
      setMessage("WebSocket is unavailable in this browser.");
    }
    return () => { cancelled = true; socket?.close(); };
  }, [symbol, period]);

  return (
    <div className="vantex-chart">
      <div className="vantex-chart-head">
        <div><div className="eyebrow">TRADINGVIEW LIGHTWEIGHT CHART</div><strong>{symbol}</strong></div>
        <div className="vantex-timeframes">{intervals.map(item => <button key={item.value} className={period === item.value ? "selected" : ""} onClick={() => setPeriod(item.value)}>{item.label}</button>)}</div>
      </div>
      <div className="vantex-chart-status">
        <span className={status === "live" ? "tick-live" : "tick-wait"}>{status === "live" ? "CANDLE FEED LIVE" : status === "error" ? "CHART ERROR" : "LOADING CANDLES"}</span>
        <span>{status === "error" ? message : "Price scale · Time scale · Crosshair"}</span>
      </div>
      <div ref={containerRef} className="vantex-lightweight-chart" style={{ height: 340, width: "100%" }} role="img" aria-label={`TradingView Lightweight candlestick chart for ${symbol}`} />
      <div className="vantex-chart-foot"><span>Deriv historical candles</span><span>{status === "live" ? "Streaming updates" : "Awaiting feed"}</span></div>
    </div>
  );
}
pan>{status === "live" ? "Updates from Deriv" : "Awaiting feed"}</span></div>
    </div>
  );
}

export default function MarketBoard() {
  const [symbols, setSymbols] = useState<SymbolRow[]>([]);
  const [ticks, setTicks] = useState<Record<string, Tick>>({});
  const [category, setCategory] = useState<Category>("All");
  const [selected, setSelected] = useState("");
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
      setConnection("connecting"); setError("");
      socket = new WebSocket("wss://api.derivws.com/trading/v1/options/ws/public");
      socket.onopen = () => {
        retry = 0; setConnection("connecting");
        socket?.send(JSON.stringify({ active_symbols: "brief", req_id: 1 }));
        heartbeat = setInterval(() => { if (socket?.readyState === WebSocket.OPEN) socket.send(JSON.stringify({ ping: 1 })); }, 30000);
      };
      socket.onmessage = (event) => {
        let message: DerivMessage;
        try { message = JSON.parse(event.data); } catch { return; }
        if (message.error) { setConnection("error"); setError(message.error.message || "Deriv market feed returned an error."); return; }
        if (message.active_symbols || message.tick) setConnection("live");
        if (Array.isArray(message.active_symbols)) {
          const available = message.active_symbols.filter(item => symbolCode(item));
          setSymbols(available);
          setSelected(current => current || symbolCode(available.find(item => categoryOf(item) !== "All") || available[0] || {}));
          for (const item of available.filter(item => categoryOf(item) !== "All").slice(0, 18)) socket?.send(JSON.stringify({ ticks: symbolCode(item), subscribe: 1 }));
        }
        if (message.tick?.quote !== undefined) {
          const tick = message.tick; const code = tick.underlying_symbol || tick.symbol || "";
          if (code) setTicks(current => ({ ...current, [code]: tick }));
        }
      };
      socket.onerror = () => { setConnection("error"); setError("Unable to reach the Deriv public market feed. Please retry."); };
      socket.onclose = (event) => {
        if (heartbeat) clearInterval(heartbeat);
        if (cancelled) return;
        setConnection("offline");
        setError(`Deriv closed the market connection (code ${event.code}${event.reason ? `: ${event.reason}` : ""}). Reconnecting…`);
        reconnectTimer = setTimeout(connect, Math.min(15000, 1500 * (retry + 1))); retry += 1;
      };
    }
    connect();
    return () => { cancelled = true; if (reconnectTimer) clearTimeout(reconnectTimer); if (heartbeat) clearInterval(heartbeat); socket?.close(); };
  }, [refreshKey]);

  const filtered = useMemo(() => symbols.filter(item => category === "All" || categoryOf(item) === category), [symbols, category]);
  const visible = filtered.slice(0, 60);
  const selectedItem = symbols.find(item => symbolCode(item) === selected);
  const chooseCategory = (item: Category) => { setCategory(item); const match = symbols.find(row => item === "All" || categoryOf(row) === item); if (match) setSelected(symbolCode(match)); };

  return (
    <section className="market-board">
      <div className="market-board-top">
        <div><div className="eyebrow">INSTRUMENTS</div><h2>Available markets</h2></div>
        <div className={`market-connection ${connection}`}>{connection === "live" ? <Wifi size={15}/> : <WifiOff size={15}/>} {connection === "live" ? "FEED CONNECTED" : connection.toUpperCase()}</div>
      </div>
      <div className="market-tabs">{(["All", "Forex", "Synthetic Indices", "Commodities", "Crash & Boom", "Volatility Indices"] as Category[]).map(item => <button key={item} className={category === item ? "selected" : ""} onClick={() => chooseCategory(item)}>{item}</button>)}</div>
      {error && <div className="market-error"><AlertCircle size={16}/>{error}</div>}
      {symbols.length === 0 ? <div className="market-loading"><Activity size={20}/><strong>{connection === "connecting" ? "Connecting to Deriv market feed…" : "Waiting for market instruments…"}</strong><span>Market prices will appear when the feed responds.</span></div> : <>
        <div className="vantex-chart-picker"><label htmlFor="vantex-symbol">CHART INSTRUMENT</label><select id="vantex-symbol" value={selected} onChange={event => setSelected(event.target.value)}>{filtered.map(item => <option key={symbolCode(item)} value={symbolCode(item)}>{symbolName(item)} ({symbolCode(item)})</option>)}</select></div>
        {selectedItem && <PriceChart symbol={selected} pip={selectedItem.pip_size ?? selectedItem.pip ?? 2}/>}
        <div className="market-table-wrap"><table className="market-table"><thead><tr><th>INSTRUMENT</th><th>MARKET</th><th>LIVE PRICE</th><th>FEED</th><th>CHART</th></tr></thead><tbody>
          {visible.map(item => { const code = symbolCode(item); const tick = ticks[code]; return <tr key={code}><td><strong>{symbolName(item)}</strong><small>{code}</small></td><td>{categoryOf(item) === "All" ? item.market_display_name || item.market || "Other" : categoryOf(item)}</td><td className="market-price">{tick ? formatQuote(tick.quote, item.pip_size ?? item.pip) : "—"}</td><td><span className={tick ? "tick-live" : "tick-wait"}>{tick ? "LIVE" : "WAITING"}</span></td><td><button className="vantex-chart-select" onClick={() => setSelected(code)}>{selected === code ? "Selected" : "View chart"}</button></td></tr>; })}
        </tbody></table></div>
      </>}
      {symbols.length > 0 && <div className="market-board-bottom"><span>Showing {visible.length} of {filtered.length} instruments</span><button onClick={() => setRefreshKey(value => value + 1)}><RefreshCw size={13}/> Refresh feed</button></div>}
    </section>
  );
}
