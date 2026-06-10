import React from 'react';

interface OfflineBannerProps {
  message: string;
  onRetry: () => void;
  isOffline: boolean;
}

export const OfflineBanner: React.FC<OfflineBannerProps> = ({ message, onRetry, isOffline }) => {
  if (!isOffline) return null;

  return (
    <div
      style={{
        display: 'flex',
        alignItems: 'center',
        justifyContent: 'center',
        gap: 12,
        padding: '8px 16px',
        background: 'var(--accent-yellow)',
        color: '#000',
        fontSize: 13,
        fontWeight: 500,
        flexShrink: 0,
      }}
    >
      <span>⚠️</span>
      <span>{message}</span>
      <button
        onClick={onRetry}
        style={{
          padding: '4px 12px',
          background: 'rgba(0,0,0,0.15)',
          borderRadius: 'var(--radius-sm)',
          border: 'none',
          color: '#000',
          fontSize: 12,
          fontWeight: 600,
          cursor: 'pointer',
        }}
      >
        Retry
      </button>
    </div>
  );
};