import React, { useState } from 'react';
import { EyeOff, Lock, Moon, Sparkles, Sun } from 'lucide-react';
import { UserSettings } from '../types/cycle';
import { hashPin } from '../utils/storage';

interface SettingsViewProps {
  settings: UserSettings;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
}

export const SettingsView: React.FC<SettingsViewProps> = ({
  settings,
  onUpdateSettings,
}) => {
  const [pinDraft, setPinDraft] = useState('');
  const [statusMsg, setStatusMsg] = useState<string | null>(null);

  const showStatus = (msg: string) => {
    setStatusMsg(msg);
    setTimeout(() => setStatusMsg(null), 3500);
  };

  const handleSetPin = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!/^\d{4}$/.test(pinDraft)) {
      showStatus('Please enter a 4-digit numeric PIN.');
      return;
    }
    const hashed = await hashPin(pinDraft);
    onUpdateSettings({ pinHash: hashed });
    setPinDraft('');
    showStatus('4-digit PIN lock enabled.');
  };

  return (
    <div className="space-y-6 max-w-3xl">
      <header>
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
          Preferences
        </p>
        <h1 className="font-display text-3xl font-medium tracking-tight mt-0.5">
          Settings
        </h1>
      </header>

      {statusMsg && (
        <div
          className="px-4 py-3 rounded-2xl border text-sm font-medium"
          style={{
            backgroundColor: 'var(--accent-sage-soft)',
            borderColor: 'var(--accent-sage)',
          }}
        >
          {statusMsg}
        </div>
      )}

      {/* Personalization */}
      <section
        className="rounded-3xl border p-6 space-y-5"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
      >
        <h2 className="font-display text-lg font-medium">Personalization &amp; Cycle Defaults</h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Your Name
            </label>
            <input
              type="text"
              placeholder="e.g. Elena"
              value={settings.name}
              onChange={(e) => onUpdateSettings({ name: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-rose)]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-soft)',
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Appearance
            </label>
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'light' })}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  settings.theme === 'light' ? 'ring-2 ring-[var(--accent-rose)]' : ''
                }`}
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-soft)',
                }}
              >
                <Sun className="w-3.5 h-3.5" />
                Light
              </button>
              <button
                type="button"
                onClick={() => onUpdateSettings({ theme: 'dark' })}
                className={`flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-semibold cursor-pointer ${
                  settings.theme === 'dark' ? 'ring-2 ring-[var(--accent-rose)]' : ''
                }`}
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-soft)',
                }}
              >
                <Moon className="w-3.5 h-3.5" />
                Dark
              </button>
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Typical Cycle Length ({settings.defaultCycleLength} days)
            </label>
            <input
              type="range"
              min={21}
              max={42}
              value={settings.defaultCycleLength}
              onChange={(e) =>
                onUpdateSettings({ defaultCycleLength: Number(e.target.value) })
              }
              className="w-full accent-[var(--accent-rose)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Typical Period Length ({settings.defaultPeriodLength} days)
            </label>
            <input
              type="range"
              min={2}
              max={10}
              value={settings.defaultPeriodLength}
              onChange={(e) =>
                onUpdateSettings({ defaultPeriodLength: Number(e.target.value) })
              }
              className="w-full accent-[var(--accent-rose)]"
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Temperature Unit
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['C', 'F'] as const).map((unit) => (
                <button
                  key={unit}
                  type="button"
                  onClick={() => onUpdateSettings({ temperatureUnit: unit })}
                  className={`py-2 rounded-xl border text-xs font-semibold cursor-pointer ${
                    settings.temperatureUnit === unit
                      ? 'ring-2 ring-[var(--accent-rose)]'
                      : ''
                  }`}
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-soft)',
                  }}
                >
                  °{unit}
                </button>
              ))}
            </div>
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Week Starts On
            </label>
            <div className="grid grid-cols-2 gap-2">
              {(['monday', 'sunday'] as const).map((day) => (
                <button
                  key={day}
                  type="button"
                  onClick={() => onUpdateSettings({ weekStartsOn: day })}
                  className={`py-2 rounded-xl border text-xs font-semibold capitalize cursor-pointer ${
                    settings.weekStartsOn === day
                      ? 'ring-2 ring-[var(--accent-rose)]'
                      : ''
                  }`}
                  style={{
                    backgroundColor: 'var(--bg-subtle)',
                    borderColor: 'var(--border-soft)',
                  }}
                >
                  {day}
                </button>
              ))}
            </div>
          </div>
        </div>

        {/* Toggles */}
        <div className="space-y-3 pt-2">
          <label
            className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <div className="flex items-center gap-3">
              <Sparkles className="w-4 h-4 text-[var(--accent-amber)]" />
              <div>
                <div className="text-sm font-semibold">Fertility &amp; Ovulation Estimates</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Show fertile window, ovulation estimates, and cervical mucus logging
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.showFertilityPredictions}
              onChange={(e) =>
                onUpdateSettings({ showFertilityPredictions: e.target.checked })
              }
              className="w-4 h-4 accent-[var(--accent-rose)]"
            />
          </label>

          <label
            className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <div className="flex items-center gap-3">
              <EyeOff className="w-4 h-4 text-[var(--accent-plum)]" />
              <div>
                <div className="text-sm font-semibold">Discreet Mode</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  Uses neutral wellness phrasing on the dashboard &amp; calendar legend
                </div>
              </div>
            </div>
            <input
              type="checkbox"
              checked={settings.discreetMode}
              onChange={(e) => onUpdateSettings({ discreetMode: e.target.checked })}
              className="w-4 h-4 accent-[var(--accent-rose)]"
            />
          </label>
        </div>
      </section>

      {/* App PIN Lock */}
      <section
        className="rounded-3xl border p-6 space-y-4"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
      >
        <div className="flex items-center gap-2">
          <Lock className="w-4 h-4 text-[var(--accent-rose)]" />
          <h2 className="font-display text-lg font-medium">App PIN Lock</h2>
        </div>

        {settings.pinHash ? (
          <div className="flex items-center justify-between gap-4">
            <p className="text-sm text-[var(--text-secondary)]">
              4-digit PIN lock is currently active.
            </p>
            <button
              type="button"
              onClick={() => {
                onUpdateSettings({ pinHash: null });
                showStatus('PIN lock removed.');
              }}
              className="px-4 py-2 rounded-xl text-xs font-semibold border hover:bg-[var(--bg-subtle)] cursor-pointer"
              style={{ borderColor: 'var(--border-soft)' }}
            >
              Disable PIN
            </button>
          </div>
        ) : (
          <form onSubmit={handleSetPin} className="flex flex-wrap items-center gap-3">
            <input
              type="password"
              inputMode="numeric"
              maxLength={4}
              placeholder="4-digit PIN"
              value={pinDraft}
              onChange={(e) => setPinDraft(e.target.value.replace(/\D/g, ''))}
              className="w-36 px-3.5 py-2 rounded-xl border text-sm tracking-widest focus:outline-none focus:ring-2 focus:ring-[var(--accent-rose)]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-soft)',
              }}
            />
            <button
              type="submit"
              className="px-4 py-2 rounded-xl text-xs font-semibold text-white cursor-pointer"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              Enable PIN Lock
            </button>
          </form>
        )}
      </section>
    </div>
  );
};
