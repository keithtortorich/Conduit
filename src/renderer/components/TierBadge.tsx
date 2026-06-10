import React from 'react';

interface TierBadgeProps {
  tier: 'free' | 'pro';
}

export const TierBadge: React.FC<TierBadgeProps> = ({ tier }) => {
  if (tier === 'pro') {
    return (
      <span
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 3,
          padding: '1px 8px',
          background: 'linear-gradient(135deg, #f5af19, #f12711)',
          color: '#fff',
          borderRadius: 10,
          fontSize: 10,
          fontWeight: 700,
          letterSpacing: '0.03em',
          textTransform: 'uppercase',
        }}
      >
        ⚡ PRO
      </span>
    );
  }

  return (
    <span
      style={{
        display: 'inline-flex',
        alignItems: 'center',
        gap: 3,
        padding: '1px 8px',
        background: 'var(--bg-hover)',
        color: 'var(--text-secondary)',
        borderRadius: 10,
        fontSize: 10,
        fontWeight: 600,
        letterSpacing: '0.03em',
        textTransform: 'uppercase',
      }}
    >
      Free
    </span>
  );
};