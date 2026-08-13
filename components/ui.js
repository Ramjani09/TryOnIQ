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
