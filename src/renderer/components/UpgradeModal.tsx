import React from 'react';

interface UpgradeModalProps {
  feature: string;
  onClose: () => void;
  onLearnMore: () => void;
}

export const UpgradeModal: React.FC<UpgradeModalProps> = ({ feature, onClose, onLearnMore }) => {
  const handleBackdropClick = (e: React.MouseEvent) => {
    if (e.target === e.currentTarget) onClose();
  };

  return (
    <div
      style={{
        position: 'fixed',
        top: 0, left: 0, right: 0, bottom: 0,
        background: 'rgba(0,0,0,0.6)',
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        zIndex: 200,
      }}
      onClick={handleBackdropClick}
    >
      <div
        style={{
          background: 'var(--bg-secondary)',
          border: '1px solid var(--border-color)',
          borderRadius: 'var(--radius-lg)',
          padding: 32,
          width: 420,
          boxShadow: 'var(--shadow-lg)',
          textAlign: 'center',
        }}
      >
        <div style={{ fontSize: 40, marginBottom: 12 }}>⚡</div>
        <h2 style={{ fontSize: 20, fontWeight: 700, marginBottom: 8, color: 'var(--text-primary)' }}>
          Upgrade to Pro
        </h2>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 4 }}>
          <strong>{feature}</strong> is a Pro feature.
        </p>
        <p style={{ fontSize: 14, color: 'var(--text-secondary)', lineHeight: 1.6, marginBottom: 24 }}>
          Get unlimited fallback chains, custom model catalogs, full usage history, and more — <strong>$9/mo</strong>.
        </p>

        <div style={{ display: 'flex', flexDirection: 'column', gap: 10 }}>
          <button
            onClick={onLearnMore}
            style={{
              padding: '10px 20px',
              background: 'linear-gradient(135deg, #f5af19, #f12711)',
              color: '#fff',
              border: 'none',
              borderRadius: 'var(--radius)',
              fontSize: 14,
              fontWeight: 600,
              cursor: 'pointer',
            }}
          >
            Learn More
          </button>
          <button
            onClick={onClose}
            style={{
              padding: '8px 16px',
              background: 'none',
              color: 'var(--text-muted)',
              border: 'none',
              fontSize: 13,
              cursor: 'pointer',
            }}
          >
            Not now
          </button>
        </div>
      </div>
    </div>
  );
};