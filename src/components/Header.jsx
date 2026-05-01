export default function Header() {
  return (
    <header className="app-header">
      <div className="header-inner">
        <div className="header-logo">
          <div className="logo-mark">
            {/* Magnifying glass with leaf inside */}
            <svg width="20" height="20" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
              <circle cx="11" cy="11" r="7.5" />
              <path d="m21 21-4.5-4.5" />
              {/* leaf inside the glass */}
              <path d="M9 13c1-2 3-3 4-2s0 3-2 4-3-1-2-2z" strokeWidth="1.5" />
            </svg>
          </div>
          <div>
            <h1 className="logo-title">Dr Hafiz Research Engine</h1>
            <p className="logo-sub">PubMed &middot; CrossRef &middot; Multi-Domain Scientific Search</p>
          </div>
        </div>
        <div className="header-tags">
          <span className="header-tag">Pharmacology</span>
          <span className="header-tag">Pharmaceutics</span>
          <span className="header-tag">Pharmacognosy</span>
          <span className="header-tag">Phytochemistry</span>
          <span className="header-tag">Biology</span>
        </div>
      </div>
    </header>
  );
}
