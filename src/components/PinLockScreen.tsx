import React, { useState } from 'react';
import { Lock } from 'lucide-react';
import { hashPin } from '../utils/storage';

interface PinLockScreenProps {
  expectedHash: string;
  onUnlock: () => void;
}

export const PinLockScreen: React.FC<PinLockScreenProps> = ({
  expectedHash,
  onUnlock,
}) => {
  const [pin, setPin] = useState('');
  const [error, setError] = useState(false);

  const handleDigit = async (digit: string) => {
    if (pin.length >= 4) return;
    const next = pin + digit;
    setPin(next);
    setError(false);

    if (next.length === 4) {
      const hashed = await hashPin(next);
      if (hashed === expectedHash) {
        onUnlock();
      } else {
        setError(true);
        setTimeout(() => setPin(''), 400);
      }
    }
  };

  const handleBackspace = () => {
    setPin((p) => p.slice(0, -1));
    setError(false);
  };

  return (
    <div className="min-h-screen flex items-center justify-center p-6">
      <div
        className="w-full max-w-xs rounded-3xl border p-8 text-center shadow-xl"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-soft)',
        }}
      >
        <div
          className="w-12 h-12 rounded-2xl mx-auto flex items-center justify-center mb-4"
          style={{
            backgroundColor: 'var(--accent-rose-soft)',
            color: 'var(--accent-rose)',
          }}
        >
          <Lock className="w-5 h-5" />
        </div>
        <h1 className="font-display text-2xl font-medium">HerFlow</h1>
        <p className="text-xs text-[var(--text-secondary)] mt-1 mb-6">
          Enter your 4-digit PIN to unlock
        </p>

        {/* PIN Dots */}
        <div className="flex justify-center gap-3 mb-4">
          {[0, 1, 2, 3].map((i) => (
            <div
              key={i}
              className="w-3.5 h-3.5 rounded-full border transition-all"
              style={{
                backgroundColor:
                  i < pin.length ? 'var(--accent-rose)' : 'transparent',
                borderColor: error ? '#dc2626' : 'var(--accent-rose)',
              }}
            />
          ))}
        </div>

        <div className="h-5 mb-3">
          {error && (
            <span className="text-xs font-medium text-red-500">
              Incorrect PIN, try again
            </span>
          )}
        </div>

        {/* Keypad */}
        <div className="grid grid-cols-3 gap-2.5">
          {['1', '2', '3', '4', '5', '6', '7', '8', '9', '', '0', '⌫'].map(
            (key, idx) => {
              if (key === '') return <div key={idx} />;
              if (key === '⌫') {
                return (
                  <button
                    key={key}
                    type="button"
                    onClick={handleBackspace}
                    className="h-12 rounded-2xl text-sm font-semibold hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  >
                    ⌫
                  </button>
                );
              }
              return (
                <button
                  key={key}
                  type="button"
                  onClick={() => handleDigit(key)}
                  className="h-12 rounded-2xl text-lg font-medium border hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                  style={{ borderColor: 'var(--border-soft)' }}
                >
                  {key}
                </button>
              );
            }
          )}
        </div>
      </div>
    </div>
  );
};
