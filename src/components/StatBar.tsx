import { memo } from 'react';

type Props = {
  label: string;
  value: number;
};

const colorFor = (value: number) => {
  if (value > 70) return 'var(--good)';
  if (value > 40) return 'var(--warn)';
  return 'var(--bad)';
};

export const StatBar = memo(({ label, value }: Props) => {
  return (
    <div className="stat">
      <div className="stat-label">{label}</div>
      <div className="bar">
        <div className="bar-fill" style={{ width: `${value}%`, background: colorFor(value) }} />
      </div>
    </div>
  );
});

StatBar.displayName = 'StatBar';
