type BrandLogoProps = {
  iconOnly?: boolean;
  subtitle?: string;
  size?: "normal" | "large";
};

export function BrandLogo({ iconOnly = false, subtitle, size = "normal" }: BrandLogoProps) {
  const markSize = size === "large" ? "h-24 w-24 rounded-[28px]" : "h-12 w-12 rounded-2xl";
  const nameSize = size === "large" ? "text-3xl" : "text-sm";
  const subtitleSize = size === "large" ? "text-sm" : "text-xs";

  return (
    <div className={`flex items-center gap-3 ${size === "large" ? "gap-5" : ""}`}>
      <div
        className={`relative overflow-hidden ${markSize} border border-cyan-300/40 bg-slate-950/70 shadow-[0_0_44px_rgba(34,211,238,0.22)]`}
      >
        <img
          alt="Findora"
          className="h-full w-full object-cover"
          src="/findora-logo.png"
        />
      </div>
      {!iconOnly ? (
        <div>
          <p className={`${nameSize} font-black tracking-wide text-white`}>Findora</p>
          {subtitle ? <p className={`mt-1 ${subtitleSize} text-slate-400`}>{subtitle}</p> : null}
        </div>
      ) : null}
    </div>
  );
}
