export function Ornament({ className = "" }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 240 16"
      aria-hidden="true"
      className={`h-4 w-48 text-mocha ${className}`}
      fill="none"
      stroke="currentColor"
    >
      <path d="M0 8h96" strokeWidth="1" />
      <path d="M144 8h96" strokeWidth="1" />
      <path d="M120 1l7 7-7 7-7-7z" strokeWidth="1.25" />
      <circle cx="104" cy="8" r="1.5" fill="currentColor" stroke="none" />
      <circle cx="136" cy="8" r="1.5" fill="currentColor" stroke="none" />
    </svg>
  );
}
