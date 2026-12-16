import { ActivityMotion } from "@bb/shared-ui/activity-motion";
import { cn } from "@bb/shared-ui/lib/utils";

const ORBIT_TONES = [
  "#3b82f6",
  "#ef4444",
  "#10b981",
  "#f59e0b",
  "#8b5cf6",
  "#ec4899",
  "#14b8a6",
  "#6366f1",
] as const;

function orbitTone(id: string): string {
  let hash = 0;
  for (const char of id) hash = (hash * 31 + char.charCodeAt(0)) | 0;
  return ORBIT_TONES[Math.abs(hash) % ORBIT_TONES.length] ?? ORBIT_TONES[0];
}

function Orbit({
  tone,
  spinning = false,
  dot = false,
  className,
}: {
  tone: string;
  spinning?: boolean;
  dot?: boolean;
  className?: string;
}) {
  return (
    <span className={cn("relative inline-grid size-4 shrink-0", className)}>
      <svg viewBox="0 0 16 16" fill="none" className="size-full" aria-hidden>
        <circle cx="8" cy="8" r="6.25" stroke={tone} strokeWidth="1.5" />
      </svg>
      <ActivityMotion
        motion="spin"
        active={spinning}
        aria-hidden
        className="absolute inset-0"
      >
        <svg viewBox="0 0 16 16" fill="none" className="size-full">
          <ellipse
            cx="8"
            cy="8"
            rx="6.25"
            ry="2.6"
            transform="rotate(-30 8 8)"
            stroke={tone}
            strokeWidth="1.1"
            opacity="0.55"
          />
          <circle cx="12.6" cy="5.4" r="1.6" fill={tone} />
        </svg>
      </ActivityMotion>
      {dot ? (
        <span className="absolute -right-0.5 -top-0.5 size-[7px] rounded-full bg-blue-500 ring-2 ring-sidebar" />
      ) : null}
    </span>
  );
}

export default { Orbit, orbitTone };
