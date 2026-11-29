type SpinnerProps = {
  className?: string;
  centered?: boolean;
  message?: string;
};

export default function Spinner({
  className = "h-6 w-6",
  centered = false,
  message,
}: SpinnerProps) {
  const spinner = (
    <svg
      viewBox="0 0 24 24"
      className={`${className} animate-spin`}
      style={{ animationTimingFunction: "steps(12)" }}
      aria-hidden="true"
    >
      {Array.from({ length: 12 }, (_, i) => (
        <rect
          key={i}
          x="11"
          y="1.5"
          width="2"
          height="6"
          rx="1"
          fill="currentColor"
          opacity={(i + 1) / 12}
          transform={`rotate(${i * 30} 12 12)`}
        />
      ))}
    </svg>
  );

  if (!centered) return spinner;

  return (
    <span
      aria-label={message ? undefined : "Loading"}
      className="flex min-h-[50vh] w-full flex-1 flex-col items-center justify-center gap-2 text-center"
      role="status"
    >
      {spinner}
      {message && <span>{message}</span>}
    </span>
  );
}
