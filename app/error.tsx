'use client';

import { useEffect } from 'react';

export default function Error({
  error,
  reset,
}: {
  error: Error & { digest?: string };
  reset: () => void;
}) {
  useEffect(() => {
    // Surface to the console; real reporting can hook in here later.
    console.error(error);
  }, [error]);

  return (
    <div
      role="alert"
      style={{
        minHeight: '100vh',
        display: 'flex',
        flexDirection: 'column',
        alignItems: 'center',
        justifyContent: 'center',
        gap: '1rem',
        padding: '2rem',
        textAlign: 'center',
        backgroundColor: '#E2F4F3',
        color: '#0c282d',
      }}
    >
      <h1 style={{ fontSize: '1.5rem', fontWeight: 500 }}>Something went wrong</h1>
      <p style={{ maxWidth: '32rem', color: '#2d5f68', lineHeight: 1.6 }}>
        An unexpected error occurred while loading this page. You can try again.
      </p>
      <button
        type="button"
        onClick={reset}
        style={{
          marginTop: '0.5rem',
          padding: '0.625rem 1.25rem',
          borderRadius: '0.5rem',
          border: 'none',
          backgroundColor: '#0c282d',
          color: '#ffffff',
          fontWeight: 500,
          cursor: 'pointer',
        }}
      >
        Try again
      </button>
    </div>
  );
}
