import React from 'react';

interface HealthGaugeProps {
  score: number;
  size?: 'sm' | 'md' | 'lg';
}

export const HealthGauge: React.FC<HealthGaugeProps> = ({ score, size = 'md' }) => {
  const getColor = (val: number) => {
    if (val >= 85) return 'text-emerald-400 border-emerald-500/30 bg-emerald-500/10';
    if (val >= 70) return 'text-amber-400 border-amber-500/30 bg-amber-500/10';
    return 'text-rose-400 border-rose-500/30 bg-rose-500/10';
  };

  const getLabel = (val: number) => {
    if (val >= 85) return 'Excellent';
    if (val >= 70) return 'Stable';
    return 'Attention Required';
  };

  const sizeClasses = {
    sm: 'text-xs px-2 py-0.5 border',
    md: 'text-sm px-3 py-1 border',
    lg: 'text-base px-4 py-2 border font-semibold',
  };

  return (
    <div className="inline-flex items-center gap-2">
      <span className={`rounded-full font-mono font-medium ${sizeClasses[size]} ${getColor(score)}`}>
        {score.toFixed(1)}%
      </span>
      {size !== 'sm' && (
        <span className="text-xs text-slate-400 font-medium">
          {getLabel(score)}
        </span>
      )}
    </div>
  );
};
