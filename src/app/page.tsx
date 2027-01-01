import Link from "next/link";
import { ArrowUpRight, BarChart3, CandlestickChart, ShieldCheck, Wallet, Zap } from "lucide-react";

const capabilities = [
  { icon: CandlestickChart, title: "Multi-market access", description: "A unified workspace for forex, commodities and supported synthetic markets." },
  { icon: BarChart3, title: "Advanced charting", description: "A clear charting workspace designed for focused market analysis." },
  { icon: Wallet, title: "Account and funds", description: "A planned wallet area for deposits, withdrawals and account activity." },
  { icon: ShieldCheck, title: "Security first", description: "Account protection, identity checks and auditable administrative controls." }
];

export default function Home() {
  return (
    <main className="site-shell">
      <header className="topbar">
        <Link className="brand" href="/" aria-label="VANTEX home">
          <span className="brand-mark">V</span>
          <span>VANTEX</span>
        </Link>
        <nav className="nav-links" aria-label="Main navigation">
          <a href="#markets">Markets</a>
          <a href="#platform">Platform</a>
          <a href="#security">Security</a>
        </nav>
        <a className="top-cta" href="/auth">Sign in <ArrowUpRight size={15} /></a>
      </header>

      <section className="hero" id="markets">
        <div className="hero-copy">
          <div className="eyebrow"><span className="live-dot" /> THE NEXT MARKET EXPERIENCE</div>
          <h1>Trade with<br /><span>clarity.</span> Move with<br className="mobile-break" /> confidence.</h1>
          <p className="hero-description">A focused trading experience built to bring multiple markets, powerful analysis and account tools into one place.</p>
          <div className="hero-actions">
            <a className="primary-button" href="/auth">Open an account <ArrowUpRight size={17} /></a>
            <a className="secondary-button" href="#markets-list">Explore markets</a>
          </div>
          <div className="hero-footnote"><ShieldCheck size={15} /> Built with security and transparency in mind</div>
        </div>
        <div className="visual-panel" aria-label="Platform preview">
          <div className="panel-top"><div><span className="panel-kicker">VANTEX WORKSPACE</span><strong>Market overview</strong></div><span className="panel-status">FOUNDATION</span></div>
          <div className="chart-wrap">
            <div className="chart-label"><span>MARKET DATA</span><span>LIVE CONNECTION NOT YET CONFIGURED</span></div>
            <div className="chart-placeholder">
              <div className="chart-grid" />
              <svg viewBox="0 0 520 190" role="img" aria-label="Decorative chart preview">
                <defs><linearGradient id="area" x1="0" x2="0" y1="0" y2="1"><stop offset="0%" stopColor="#4dd8c8" stopOpacity=".23"/><stop offset="100%" stopColor="#4dd8c8" stopOpacity="0"/></linearGradient></defs>
                <path d="M0 145 C35 136 42 151 72 126 S115 143 145 111 S185 120 210 95 S246 113 270 82 S308 105 340 65 S377 85 402 52 S450 75 480 28 S505 43 520 17 L520 190 L0 190Z" fill="url(#area)"/>
                <path d="M0 145 C35 136 42 151 72 126 S115 143 145 111 S185 120 210 95 S246 113 270 82 S308 105 340 65 S377 85 402 52 S450 75 480 28 S505 43 520 17" fill="none" stroke="#4dd8c8" strokeWidth="2.5"/>
              </svg>
              <div className="chart-empty">Awaiting verified market feed</div>
            </div>
          </div>
          <div className="market-strip">
            <div><span>FOREX</span><strong>Market connection</strong><small>To be configured</small></div>
            <div><span>COMMODITIES</span><strong>Market connection</strong><small>To be configured</small></div>
            <div><span>SYNTHETICS</span><strong>Market connection</strong><small>To be configured</small></div>
          </div>
          <div className="panel-bottom"><span><span className="status-dot" /> Platform foundation</span><span>V 0.1.0</span></div>
        </div>
      </section>

      <section className="capabilities" id="platform">
        <div className="section-heading"><div className="eyebrow">THE PLATFORM</div><h2>Everything in one<br />trading workspace.</h2><p>Designed around the tools traders need, with each service connected and verified before it goes live.</p></div>
        <div className="capability-grid">
          {capabilities.map(({ icon: Icon, title, description }) => <article className="capability-card" key={title}><span className="capability-icon"><Icon size={20} /></span><h3>{title}</h3><p>{description}</p></article>)}
        </div>
      </section>

      <section className="markets-section" id="markets-list">
        <div><div className="eyebrow">MARKETS IN SCOPE</div><h2>One platform.<br />Multiple markets.</h2></div>
        <div className="market-tags"><span>Forex</span><span>Synthetic indices</span><span>Commodities</span><span>Crash &amp; Boom</span><span>Volatility indices</span></div>
      </section>

      <section className="security-section" id="security"><div className="security-icon"><Zap size={22} /></div><div><div className="eyebrow">BUILT RESPONSIBLY</div><h2>Trust is part of the product.</h2><p>Real account balances and trade execution will only be enabled after provider integration, security controls and end-to-end verification are complete.</p></div></section>

      <footer><Link className="brand" href="/"><span className="brand-mark">V</span><span>VANTEX</span></Link><span>© {new Date().getFullYear()} VANTEX. All rights reserved.</span><span>Platform foundation · v0.1.0</span></footer>
    </main>
  );
}
