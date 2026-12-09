export function SemCacheMark({ size = 40, className = "" }) {
  return (
    <svg
      aria-hidden="true"
      className={className}
      width={size}
      height={size}
      viewBox="0 0 40 40"
      fill="none"
    >
      <path
        d="M12 7.5H8.5v4.25M28 7.5h3.5v4.25M12 32.5H8.5v-4.25M28 32.5h3.5v-4.25"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M14.1 16.4a6.55 6.55 0 0 1 11.8 3.9v.3M25.9 23.6a6.55 6.55 0 0 1-11.8-3.9v-.3"
        stroke="currentColor"
        strokeWidth="1.8"
        strokeLinecap="round"
      />
      <path
        d="m17.4 20 2.6-2.6 2.6 2.6-2.6 2.6-2.6-2.6Z"
        fill="var(--semcache-mark-accent, #a94328)"
      />
      <circle cx="14" cy="16.5" r="1.35" fill="var(--semcache-mark-accent, #a94328)" />
      <circle cx="26" cy="23.5" r="1.35" fill="var(--semcache-mark-accent, #a94328)" />
    </svg>
  );
}

export default function SemCacheLogo({
  iconSize = 40,
  className = "",
  wordmarkClassName = "",
  compact = false,
}) {
  return (
    <span className={["semcache-logo", className].filter(Boolean).join(" ")} aria-label="SemCache">
      <span className="semcache-logo-mark">
        <SemCacheMark size={iconSize} />
      </span>
      {!compact && (
        <span className={["semcache-logo-wordmark", wordmarkClassName].filter(Boolean).join(" ")}>
          SemCache
        </span>
      )}
    </span>
  );
}
