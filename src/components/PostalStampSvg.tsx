interface PostalStampSvgProps {
  className?: string;
}

export function PostalStampSvg({ className = "h-16 w-16" }: PostalStampSvgProps) {
  return (
    <svg
      viewBox="0 0 120 120"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      className={className}
      role="img"
      aria-label="Sello oficial North Pole Express"
    >
      <circle
        cx="60"
        cy="60"
        r="54"
        stroke="#D4AF37"
        strokeWidth="2.5"
        strokeDasharray="6 4"
      />
      <circle cx="60" cy="60" r="46" stroke="#A51D30" strokeWidth="2" />
      <circle
        cx="60"
        cy="60"
        r="34"
        fill="#A51D30"
        fillOpacity="0.14"
        stroke="#D4AF37"
        strokeWidth="1.2"
      />
      <path
        d="M60 32L64.2 42.5L75.5 43.2L66.8 50.5L69.5 61.5L60 55.4L50.5 61.5L53.2 50.5L44.5 43.2L55.8 42.5L60 32Z"
        fill="#D4AF37"
      />
      <text
        x="60"
        y="76"
        textAnchor="middle"
        fill="#D4AF37"
        fontSize="9"
        fontWeight="700"
        letterSpacing="1.4"
      >
        NORTH POLE
      </text>
      <text
        x="60"
        y="87"
        textAnchor="middle"
        fill="#F5E8D0"
        fontSize="7.5"
        fontWeight="600"
        letterSpacing="1.8"
      >
        EXPRESS
      </text>
    </svg>
  );
}
