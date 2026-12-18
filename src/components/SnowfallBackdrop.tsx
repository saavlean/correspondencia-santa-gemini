"use client";

interface SnowfallBackdropProps {
  enabled: boolean;
}

const FLAKES = [
  { left: "4%", size: 4, duration: "13s", delay: "0s" },
  { left: "10%", size: 6, duration: "16s", delay: "-4s" },
  { left: "16%", size: 3, duration: "12s", delay: "-2s" },
  { left: "22%", size: 5, duration: "18s", delay: "-7s" },
  { left: "28%", size: 4, duration: "14s", delay: "-1s" },
  { left: "34%", size: 6, duration: "19s", delay: "-9s" },
  { left: "41%", size: 3, duration: "13s", delay: "-5s" },
  { left: "47%", size: 5, duration: "15s", delay: "-3s" },
  { left: "53%", size: 4, duration: "17s", delay: "-11s" },
  { left: "60%", size: 6, duration: "20s", delay: "-6s" },
  { left: "66%", size: 3, duration: "12s", delay: "-8s" },
  { left: "72%", size: 5, duration: "16s", delay: "-2s" },
  { left: "78%", size: 4, duration: "14s", delay: "-10s" },
  { left: "84%", size: 6, duration: "18s", delay: "-4s" },
  { left: "90%", size: 3, duration: "13s", delay: "-7s" },
  { left: "95%", size: 5, duration: "15s", delay: "-1s" },
];

export function SnowfallBackdrop({ enabled }: SnowfallBackdropProps) {
  if (!enabled) return null;

  return (
    <div
      aria-hidden="true"
      className="no-print pointer-events-none fixed inset-0 z-10 overflow-hidden"
    >
      {FLAKES.map((flake, idx) => (
        <span
          key={idx}
          className="snowflake absolute -top-4 rounded-full bg-[#F5E8D0]/70 shadow-[0_0_6px_rgba(245,232,208,0.5)]"
          style={{
            left: flake.left,
            width: `${flake.size}px`,
            height: `${flake.size}px`,
            animationDuration: flake.duration,
            animationDelay: flake.delay,
          }}
        />
      ))}
    </div>
  );
}
