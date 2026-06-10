import React from 'react';

interface SetupScreenProps {
  onComplete: (apiKey: string) => void;
}

export const SetupScreen: React.FC<SetupScreenProps> = ({ onComplete }) => {
  const [apiKey, setApiKey] = React.useState('');
  const [isSubmitting, setIsSubmitting] = React.useState(false);
  const [error, setError] = React.useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!apiKey.trim()) {
      setError('Please enter an API key');
      return;
    }
    setIsSubmitting(true);
    setError(null);
    try {
      await onComplete(apiKey.trim());
    } catch (err: any) {
      setError(err.message || 'Failed to save API key');
      setIsSubmitting(false);
    }
  };

  return (
    <div className="setup-screen">
      <div className="setup-card">
        <div className="setup-logo">⚡</div>
        <h1 className="setup-title">Conduit</h1>
        <p className="setup-subtitle">Zero-setup access to 80+ NVIDIA NIM models</p>

        <form onSubmit={handleSubmit}>
          <div className="setup-field">
            <label className="setup-label" htmlFor="nim-api-key">
              NVIDIA NIM API Key
            </label>
            <input
              id="nim-api-key"
              type="password"
              className="setup-input"
              placeholder="nvapi-..."
              value={apiKey}
              onChange={(e) => {
                setApiKey(e.target.value);
                setError(null);
              }}
              autoFocus
            />
            <p className="setup-hint">
              Get your free API key from{' '}
              <a
                href="https://build.nvidia.com/"
                target="_blank"
                rel="noopener noreferrer"
                style={{ color: 'var(--accent)' }}
              >
                build.nvidia.com
              </a>
            </p>
          </div>

          {error && (
            <div style={{ color: 'var(--accent-red)', fontSize: 13, marginBottom: 12 }}>
              {error}
            </div>
          )}

          <button
            type="submit"
            className="setup-button"
            disabled={isSubmitting || !apiKey.trim()}
          >
            {isSubmitting ? 'Connecting...' : 'Get Started'}
          </button>
        </form>

        <button
          className="setup-skip"
          onClick={() => onComplete('')}
        >
          Skip for now — I'll configure later
        </button>
      </div>
    </div>
  );
};