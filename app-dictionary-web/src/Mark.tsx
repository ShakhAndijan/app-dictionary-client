/** The Qadam mark: a Q whose tail is a flight of steps. The ring takes the text colour, the steps `--mark-step`. */
export function Mark({ className }: { className?: string }) {
  return (
    <svg className={className ? `qd-mark ${className}` : 'qd-mark'} viewBox="0 0 72 72" aria-hidden="true">
      <path className="qd-steps" d="M36 72V48H48V36H60.5V35.5H72V72Z" />
      <path fill="currentColor" d="M72 36A36 36 0 1 0 36 72V60A24 24 0 1 1 60 36Z" />
    </svg>
  );
}
