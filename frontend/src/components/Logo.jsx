export default function Logo({ compact = false }) {
  return (
    <div className="logo-wrap" aria-label="ArsMessage">
      <svg className="logo-mark" viewBox="0 0 64 64" role="img" aria-hidden="true">
        <defs>
          <linearGradient id="arsLogoGradient" x1="8" x2="56" y1="8" y2="56" gradientUnits="userSpaceOnUse">
            <stop stopColor="#60A5FA" />
            <stop offset="0.55" stopColor="#6366F1" />
            <stop offset="1" stopColor="#22D3EE" />
          </linearGradient>
        </defs>
        <path d="M8 30C8 17.85 17.85 8 30 8h4c12.15 0 22 9.85 22 22s-9.85 22-22 22h-5.9L15.7 58.1a2.5 2.5 0 0 1-3.55-2.76l2.15-9.35A21.93 21.93 0 0 1 8 30Z" fill="url(#arsLogoGradient)" />
        <path d="M20 38 28.4 18.8a4 4 0 0 1 7.33 0L44 38" fill="none" stroke="white" strokeWidth="5" strokeLinecap="round" />
        <path d="M24 31h16" stroke="white" strokeWidth="5" strokeLinecap="round" />
      </svg>
      {!compact && <span className="logo-text">ArsMessage</span>}
    </div>
  );
}
