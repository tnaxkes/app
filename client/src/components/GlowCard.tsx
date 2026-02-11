import { clsx } from "clsx";

const GLOW_COLORS: Record<string, string> = {
  green: "rgba(34, 197, 94, 0.22)",
  blue: "rgba(56, 189, 248, 0.22)",
  orange: "rgba(251, 146, 60, 0.22)",
  purple: "rgba(168, 85, 247, 0.22)",
  red: "rgba(239, 68, 68, 0.2)",
  gray: "rgba(160, 160, 180, 0.1)",
  emerald: "rgba(16, 185, 129, 0.22)",
};

type GlowVariant = keyof typeof GLOW_COLORS;

interface GlowCardProps {
  children: React.ReactNode;
  glow?: GlowVariant;
  glowPosition?: string;
  className?: string;
  as?: "div" | "button";
  onClick?: (e: React.MouseEvent) => void;
  style?: React.CSSProperties;
  "data-testid"?: string;
}

export function GlowCard({
  children,
  glow = "green",
  glowPosition = "70% 20%",
  className,
  as: Tag = "div",
  onClick,
  style,
  ...rest
}: GlowCardProps) {
  const color = GLOW_COLORS[glow] || GLOW_COLORS.green;

  const radialBg = `radial-gradient(ellipse at ${glowPosition}, ${color} 0%, transparent 65%)`;

  return (
    <Tag
      onClick={onClick}
      className={clsx(
        "glow-card relative rounded-[1.5rem]",
        className
      )}
      style={style}
      data-testid={rest["data-testid"]}
    >
      <div
        className="absolute inset-0 rounded-[inherit] pointer-events-none"
        style={{ background: radialBg, zIndex: 1 }}
      />
      <div className="relative" style={{ zIndex: 2 }}>
        {children}
      </div>
    </Tag>
  );
}
