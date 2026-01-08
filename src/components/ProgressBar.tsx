export default function ProgressBar({ value }: { value: number }) {
  const safe = Math.min(100, Math.max(0, value));
  return (
    <div className="progress">
      <div className="progress__fill" style={{ width: `${safe}%` }} />
      <span className="progress__label">{safe}%</span>
    </div>
  );
}
