import Link from "next/link";
import { ArrowLeft, CandlestickChart, LayoutDashboard } from "lucide-react";
import MarketBoard from "./market-board";
import "./markets.css";

export default function MarketsPage() {
  return (
    <main className="markets-shell">
      <header className="markets-header">
        <Link className="brand" href="/"><span className="brand-mark">V</span><span>VANTEX</span></Link>
        <nav><Link href="/dashboard"><LayoutDashboard size={15}/> Dashboard</Link></nav>
      </header>
      <section className="markets-intro">
        <div className="eyebrow"><span className="markets-live-dot"/> DERIV MARKET CONNECTION</div>
        <h1>Market <span>watch.</span></h1>
        <p>Live prices delivered from the Deriv market feed. Select a market category to explore available instruments.</p>
      </section>
      <MarketBoard />
      <footer className="markets-footer"><Link href="/dashboard"><ArrowLeft size={14}/> Back to dashboard</Link><span><CandlestickChart size={14}/> VANTEX market workspace</span></footer>
    </main>
  );
}
