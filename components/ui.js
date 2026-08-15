export function StampButton({ children, tone = "ink", className = "", ...props }) {
  const tones = {
    ink: "bg-ink text-paper",
    paper: "bg-card text-ink",
    stamp: "bg-stamp text-paper",
  };

  return (
    <button
      type="button"
      className={`border-2 border-ink px-6 py-3 text-[12px] font-medium uppercase tracking-[0.16em] shadow-[4px_4px_0_0_#161513] transition-[transform,box-shadow] hover:-translate-x-px hover:-translate-y-px hover:shadow-[5px_5px_0_0_#161513] active:translate-x-[3px] active:translate-y-[3px] active:shadow-none disabled:cursor-not-allowed disabled:opacity-40 disabled:shadow-none disabled:hover:translate-x-0 disabled:hover:translate-y-0 ${tones[tone]} ${className}`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Choice({ selected, children, ...props }) {
  return (
    <button
      type="button"
      className={`border-2 px-4 py-2 text-[12px] uppercase tracking-[0.12em] transition-colors ${
        selected
          ? "border-ink bg-ink text-paper"
          : "border-ink/30 bg-card text-ink hover:border-ink"
      }`}
      {...props}
    >
      {children}
    </button>
  );
}

export function Panel({ children, className = "" }) {
  return (
    <div className={`border-2 border-ink bg-card ${className}`}>{children}</div>
  );
}

export function Badge({ children, tone = "ink", className = "" }) {
  const tones = {
    ink: "border-ink bg-ink text-paper",
    stamp: "border-stamp bg-stamp text-paper",
    paper: "border-ink bg-paper text-ink",
  };
  return (
    <span
      className={`inline-block border px-2 py-0.5 text-[10px] uppercase font-bold tracking-[0.14em] ${tones[tone]} ${className}`}
    >
      {children}
    </span>
  );
}

export function GarmentOverlay({ outfit, opacity = 0.85, offsetY = 0, scale = 1.0, mode = "silhouette" }) {
  if (!outfit) return null;
  const hex = outfit.hex || "#2C4A7A";
  const category = outfit.category || "shirt";

  if (mode === "recolor") {
    // Photorealistic Torso Recoloring Mode: Blends the garment color directly onto the photo's torso
    return (
      <div
        className="pointer-events-none absolute left-[12%] right-[12%] top-[22%] bottom-[16%] transition-all duration-300 rounded-2xl overflow-hidden"
        style={{
          opacity,
          backgroundColor: hex,
          mixBlendMode: "multiply",
          filter: "contrast(1.1) saturate(1.2)",
        }}
      />
    );
  }

  return (
    <div
      className="pointer-events-none absolute left-[8%] right-[8%] flex flex-col items-center justify-center transition-all duration-150"
      style={{
        top: `calc(22% + ${offsetY}px)`,
        bottom: "8%",
        opacity,
        transform: `scale(${scale})`,
        transformOrigin: "top center",
      }}
    >
      <svg
        viewBox="0 0 240 300"
        className="h-full w-full drop-shadow-2xl mix-blend-multiply"
        style={{ filter: "drop-shadow(0px 10px 18px rgba(0,0,0,0.35))" }}
      >
        <defs>
          <linearGradient id={`fabric-grad-${outfit.id}`} x1="0%" y1="0%" x2="100%" y2="100%">
            <stop offset="0%" stopColor={hex} stopOpacity="0.95" />
            <stop offset="60%" stopColor={hex} stopOpacity="1" />
            <stop offset="100%" stopColor="#080808" stopOpacity="0.4" />
          </linearGradient>

          <filter id="fabric-texture" x="0%" y="0%" width="100%" height="100%">
            <feTurbulence type="fractalNoise" baseFrequency="0.04" numOctaves="2" result="noise" />
            <feColorMatrix type="matrix" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 0.08 0" />
            <feComposite operator="in" in2="SourceGraphic" />
          </filter>
        </defs>

        {category === "kurti" ? (
          // Tailored Kurti / Tunic - Downward Shoulder Slope & Long Hem
          <g fill={`url(#fabric-grad-${outfit.id})`} stroke="rgba(22, 21, 19, 0.4)" strokeWidth="1.5">
            <path d="M 80,32 C 102,48 138,48 160,32 C 188,42 208,68 218,140 L 188,150 L 170,120 L 175,290 L 65,290 L 70,120 L 52,150 L 22,140 C 32,68 52,42 80,32 Z" />
            {/* V-Neck & Gold Neckline Trim */}
            <path d="M 92,34 Q 120,72 148,34" fill="none" stroke="#D4AF37" strokeWidth="3" />
            <line x1="120" y1="72" x2="120" y2="290" stroke="rgba(0,0,0,0.35)" strokeWidth="1.5" strokeDasharray="5 5" />
          </g>
        ) : category === "tshirt" ? (
          // Tailored Crewneck T-Shirt - Downward Sloped Sleeves
          <g fill={`url(#fabric-grad-${outfit.id})`} stroke="rgba(22, 21, 19, 0.4)" strokeWidth="1.5">
            <path d="M 82,30 C 102,46 138,46 158,30 C 184,38 202,62 212,132 L 182,142 L 168,112 L 168,278 L 72,278 L 72,112 L 58,142 L 28,132 C 38,62 56,38 82,30 Z" />
            {/* Crewneck Ribbed Collar */}
            <path d="M 82,30 Q 120,54 158,30" fill="none" stroke="rgba(0,0,0,0.4)" strokeWidth="4.5" />
            <path d="M 84,32 Q 120,52 156,32" fill="none" stroke="rgba(255,255,255,0.3)" strokeWidth="2" />
          </g>
        ) : (
          // Tailored Oxford / Formal Shirt - Downward Sleeves, Collar & Button Placket
          <g fill={`url(#fabric-grad-${outfit.id})`} stroke="rgba(22, 21, 19, 0.4)" strokeWidth="1.5">
            {/* Main torso & downward sloped sleeves */}
            <path d="M 80,30 C 100,44 140,44 160,30 C 186,38 206,62 216,135 L 186,145 L 170,115 L 170,282 L 70,282 L 70,115 L 54,145 L 24,135 C 34,62 54,38 80,30 Z" />
            
            {/* Shirt Collar Lapels */}
            <path d="M 80,30 L 108,62 L 120,40 L 132,62 L 160,30 Q 120,48 80,30 Z" fill="#ffffff" fillOpacity="0.2" stroke="rgba(0,0,0,0.5)" strokeWidth="1.5" />
            
            {/* Placket Seam Line */}
            <line x1="120" y1="40" x2="120" y2="282" stroke="rgba(0,0,0,0.45)" strokeWidth="2" strokeDasharray="8 4" />
            
            {/* Buttons */}
            <circle cx="120" cy="85" r="3" fill="#ffffff" stroke="#161513" strokeWidth="1" />
            <circle cx="120" cy="130" r="3" fill="#ffffff" stroke="#161513" strokeWidth="1" />
            <circle cx="120" cy="175" r="3" fill="#ffffff" stroke="#161513" strokeWidth="1" />
            <circle cx="120" cy="220" r="3" fill="#ffffff" stroke="#161513" strokeWidth="1" />
            
            {/* Chest Pocket */}
            <path d="M 142,95 L 165,95 L 165,125 L 153,135 L 142,125 Z" fill="none" stroke="rgba(0,0,0,0.35)" strokeWidth="1.5" />
          </g>
        )}
      </svg>
    </div>
  );
}

export function AccessoryOverlay({ accessory }) {
  if (!accessory) return null;
  const id = accessory.id;

  if (id === "watch") {
    return (
      <div className="pointer-events-none absolute right-[8%] bottom-[22%] flex flex-col items-center transition-all duration-300 drop-shadow-xl">
        <div className="flex items-center gap-1.5 border border-ink/40 bg-paper/95 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink shadow-md backdrop-blur-xs">
          <span>⌚</span>
          <span>{accessory.name} Attached</span>
        </div>
        <div className="mt-1 flex h-14 w-14 items-center justify-center rounded-full border-2 border-ink bg-card shadow-lg">
          <svg viewBox="0 0 40 40" className="h-10 w-10">
            <circle cx="20" cy="20" r="16" fill="#D4AF37" stroke="#161513" strokeWidth="2" />
            <circle cx="20" cy="20" r="13" fill="#1C1C1C" />
            <line x1="20" y1="20" x2="20" y2="11" stroke="#FFFFFF" strokeWidth="2" strokeLinecap="round" />
            <line x1="20" y1="20" x2="26" y2="20" stroke="#D4AF37" strokeWidth="2" strokeLinecap="round" />
            <circle cx="20" cy="20" r="2" fill="#FFFFFF" />
          </svg>
        </div>
      </div>
    );
  }

  if (id === "bag") {
    return (
      <div className="pointer-events-none absolute right-[5%] top-[34%] flex flex-col items-center transition-all duration-300 drop-shadow-2xl">
        <div className="flex items-center gap-1.5 border border-ink/40 bg-paper/95 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink shadow-md backdrop-blur-xs">
          <span>👜</span>
          <span>{accessory.name} Styled</span>
        </div>
        <div className="mt-1 flex h-24 w-20 flex-col items-center justify-center rounded-sm border-2 border-ink bg-[#C4B59A] p-2 shadow-xl">
          <div className="h-6 w-10 border-t-2 border-x-2 border-ink bg-transparent" />
          <div className="mt-1 flex h-14 w-16 items-center justify-center border border-ink/40 bg-[#A89675]">
            <span className="text-xs font-bold text-ink tracking-widest">AURA</span>
          </div>
        </div>
      </div>
    );
  }

  if (id === "sneakers") {
    return (
      <div className="pointer-events-none absolute left-[15%] bottom-[4%] flex flex-col items-center transition-all duration-300 drop-shadow-xl">
        <div className="flex items-center gap-1.5 border border-ink/40 bg-paper/95 px-2 py-1 text-[10px] font-bold uppercase tracking-wider text-ink shadow-md backdrop-blur-xs">
          <span>👟</span>
          <span>{accessory.name} On Feet</span>
        </div>
        <div className="mt-1 flex gap-2">
          <div className="h-8 w-16 rounded-full border-2 border-ink bg-white p-1 shadow-md flex items-center justify-center">
            <span className="text-[9px] font-bold tracking-tighter text-ink">COURT</span>
          </div>
        </div>
      </div>
    );
  }

  return null;
}
