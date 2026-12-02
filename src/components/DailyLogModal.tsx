import React, { useEffect, useState } from 'react';
import {
  Check,
  Droplets,
  Heart,
  Moon,
  Sparkles,
  Thermometer,
  Trash2,
  X,
} from 'lucide-react';
import {
  CervicalMucus,
  DailyLog,
  FlowIntensity,
  MoodId,
  SymptomId,
  UserSettings,
} from '../types/cycle';
import {
  CERVICAL_MUCUS_OPTIONS,
  FLOW_OPTIONS,
  MOOD_OPTIONS,
  SYMPTOM_OPTIONS,
} from '../utils/constants';
import { formatLongDate } from '../utils/date';

interface DailyLogModalProps {
  dateKey: string;
  existingLog?: DailyLog;
  settings: UserSettings;
  onSave: (log: DailyLog) => void;
  onDelete: (dateKey: string) => void;
  onClose: () => void;
}

function cToF(c: number): number {
  return Number(((c * 9) / 5 + 32).toFixed(1));
}

function fToC(f: number): number {
  return Number((((f - 32) * 5) / 9).toFixed(2));
}

export const DailyLogModal: React.FC<DailyLogModalProps> = ({
  dateKey,
  existingLog,
  settings,
  onSave,
  onDelete,
  onClose,
}) => {
  const [flow, setFlow] = useState<FlowIntensity>(existingLog?.flow ?? 'none');
  const [symptoms, setSymptoms] = useState<SymptomId[]>(existingLog?.symptoms ?? []);
  const [moods, setMoods] = useState<MoodId[]>(existingLog?.moods ?? []);
  const [painLevel, setPainLevel] = useState<number>(existingLog?.painLevel ?? 0);
  const [energyLevel, setEnergyLevel] = useState<number>(existingLog?.energyLevel ?? 3);
  const [sleepHours, setSleepHours] = useState<string>(
    existingLog?.sleepHours !== undefined ? String(existingLog.sleepHours) : ''
  );
  const [bbtInput, setBbtInput] = useState<string>(() => {
    if (existingLog?.bbtCelsius === undefined) return '';
    return settings.temperatureUnit === 'F'
      ? String(cToF(existingLog.bbtCelsius))
      : String(existingLog.bbtCelsius);
  });
  const [cervicalMucus, setCervicalMucus] = useState<CervicalMucus | undefined>(
    existingLog?.cervicalMucus
  );
  const [intimacy, setIntimacy] = useState<boolean>(existingLog?.intimacy ?? false);
  const [notes, setNotes] = useState<string>(existingLog?.notes ?? '');

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [onClose]);

  const toggleSymptom = (id: SymptomId) => {
    setSymptoms((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const toggleMood = (id: MoodId) => {
    setMoods((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const parsedSleep = sleepHours.trim() !== '' ? Number(sleepHours) : undefined;
    let parsedBbtC: number | undefined;
    if (bbtInput.trim() !== '' && !Number.isNaN(Number(bbtInput))) {
      const val = Number(bbtInput);
      parsedBbtC = settings.temperatureUnit === 'F' ? fToC(val) : val;
    }

    onSave({
      date: dateKey,
      flow,
      symptoms,
      moods,
      painLevel,
      energyLevel,
      sleepHours:
        parsedSleep !== undefined && !Number.isNaN(parsedSleep) ? parsedSleep : undefined,
      bbtCelsius: parsedBbtC,
      cervicalMucus,
      intimacy,
      notes: notes.trim(),
      updatedAt: new Date().toISOString(),
    });
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/45 backdrop-blur-xs p-0 sm:p-4"
      onClick={(e) => {
        if (e.target === e.currentTarget) onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={`Log for ${formatLongDate(dateKey)}`}
    >
      <div
        className="w-full sm:max-w-xl max-h-[90dvh] overflow-y-auto rounded-t-3xl sm:rounded-3xl border shadow-2xl pb-6 sm:pb-0"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-soft)',
        }}
      >
        {/* Header */}
        <div
          className="sticky top-0 z-10 flex items-center justify-between px-6 py-4 border-b backdrop-blur-md"
          style={{
            backgroundColor: 'var(--bg-card)',
            borderColor: 'var(--border-soft)',
          }}
        >
          <div>
            <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
              Daily Check-In
            </p>
            <h2 className="font-display text-xl font-medium">{formatLongDate(dateKey)}</h2>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-2 rounded-full hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
            aria-label="Close modal"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <form onSubmit={handleSubmit} className="p-4 sm:p-6 space-y-6">
          {/* Flow */}
          <section>
            <div className="flex items-center gap-2 mb-3">
              <Droplets className="w-4 h-4 text-[var(--accent-rose)]" />
              <h3 className="text-sm font-semibold">
                {settings.discreetMode ? 'Cycle Flow' : 'Menstrual Flow'}
              </h3>
            </div>
            <div className="grid grid-cols-3 sm:grid-cols-5 gap-2">
              {FLOW_OPTIONS.map((opt) => {
                const active = flow === opt.value;
                return (
                  <button
                    key={opt.value}
                    type="button"
                    onClick={() => setFlow(opt.value)}
                    className={`flex flex-col items-center justify-center py-2.5 px-1 rounded-2xl border text-xs font-medium transition-all cursor-pointer ${
                      active ? 'ring-2 ring-[var(--accent-rose)] border-transparent' : ''
                    }`}
                    style={{
                      backgroundColor: active ? 'var(--accent-rose-soft)' : 'var(--bg-subtle)',
                      borderColor: active ? 'var(--accent-rose)' : 'var(--border-soft)',
                    }}
                  >
                    <div className="flex gap-0.5 h-3 items-center mb-1">
                      {opt.dots === 0 ? (
                        <span className="w-2 h-0.5 rounded-full bg-[var(--text-secondary)] opacity-50" />
                      ) : (
                        Array.from({ length: opt.dots }).map((_, idx) => (
                          <span
                            key={idx}
                            className="w-1.5 h-1.5 rounded-full"
                            style={{ backgroundColor: 'var(--accent-rose)' }}
                          />
                        ))
                      )}
                    </div>
                    <span>{opt.label}</span>
                  </button>
                );
              })}
            </div>
          </section>

          {/* Pain & Energy */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div
              className="p-4 rounded-2xl border"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-soft)' }}
            >
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Discomfort / Pain
                </span>
                <span className="text-xs font-semibold">{painLevel} / 5</span>
              </div>
              <div className="grid grid-cols-6 gap-1.5">
                {[0, 1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setPainLevel(lvl)}
                    className={`py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      painLevel === lvl
                        ? 'text-white shadow-xs'
                        : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
                    }`}
                    style={
                      painLevel === lvl ? { backgroundColor: 'var(--accent-rose)' } : undefined
                    }
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>

            <div
              className="p-4 rounded-2xl border"
              style={{ backgroundColor: 'var(--bg-subtle)', borderColor: 'var(--border-soft)' }}
            >
              <div className="flex justify-between items-center mb-2">
                <span className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
                  Energy Level
                </span>
                <span className="text-xs font-semibold">{energyLevel} / 5</span>
              </div>
              <div className="grid grid-cols-5 gap-1.5">
                {[1, 2, 3, 4, 5].map((lvl) => (
                  <button
                    key={lvl}
                    type="button"
                    onClick={() => setEnergyLevel(lvl)}
                    className={`py-1.5 rounded-xl text-xs font-semibold transition-all cursor-pointer ${
                      energyLevel === lvl
                        ? 'text-white shadow-xs'
                        : 'bg-[var(--bg-card)] text-[var(--text-secondary)]'
                    }`}
                    style={
                      energyLevel === lvl ? { backgroundColor: 'var(--accent-sage)' } : undefined
                    }
                  >
                    {lvl}
                  </button>
                ))}
              </div>
            </div>
          </section>

          {/* Physical Symptoms */}
          <section>
            <h3 className="text-sm font-semibold mb-2.5">Physical Symptoms</h3>
            <div className="flex flex-wrap gap-2">
              {SYMPTOM_OPTIONS.map((sym) => {
                const active = symptoms.includes(sym.id);
                return (
                  <button
                    key={sym.id}
                    type="button"
                    onClick={() => toggleSymptom(sym.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
                      active ? 'text-white border-transparent' : ''
                    }`}
                    style={{
                      backgroundColor: active ? 'var(--accent-rose)' : 'var(--bg-subtle)',
                      borderColor: active ? 'transparent' : 'var(--border-soft)',
                    }}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {sym.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Moods */}
          <section>
            <div className="flex items-center gap-2 mb-2.5">
              <Sparkles className="w-4 h-4 text-[var(--accent-plum)]" />
              <h3 className="text-sm font-semibold">Mood &amp; Focus</h3>
            </div>
            <div className="flex flex-wrap gap-2">
              {MOOD_OPTIONS.map((m) => {
                const active = moods.includes(m.id);
                return (
                  <button
                    key={m.id}
                    type="button"
                    onClick={() => toggleMood(m.id)}
                    className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer flex items-center gap-1.5 ${
                      active ? 'text-white border-transparent' : ''
                    }`}
                    style={{
                      backgroundColor: active ? 'var(--accent-plum)' : 'var(--bg-subtle)',
                      borderColor: active ? 'transparent' : 'var(--border-soft)',
                    }}
                  >
                    {active && <Check className="w-3 h-3" />}
                    {m.label}
                  </button>
                );
              })}
            </div>
          </section>

          {/* Vitals & Optional Fertility */}
          <section className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                <Moon className="w-3.5 h-3.5" />
                Sleep (hours)
              </label>
              <input
                type="number"
                step="0.5"
                min="0"
                max="24"
                placeholder="e.g. 7.5"
                value={sleepHours}
                onChange={(e) => setSleepHours(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-rose)]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-soft)',
                }}
              />
            </div>

            <div>
              <label className="flex items-center gap-1.5 text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
                <Thermometer className="w-3.5 h-3.5" />
                Basal Temp (°{settings.temperatureUnit})
              </label>
              <input
                type="number"
                step="0.05"
                placeholder={settings.temperatureUnit === 'F' ? 'e.g. 97.6' : 'e.g. 36.45'}
                value={bbtInput}
                onChange={(e) => setBbtInput(e.target.value)}
                className="w-full px-3.5 py-2 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-rose)]"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-soft)',
                }}
              />
            </div>
          </section>

          {settings.showFertilityPredictions && (
            <section className="space-y-3">
              <div>
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)] mb-2">
                  Cervical Mucus (Optional)
                </h3>
                <div className="flex flex-wrap gap-2">
                  {CERVICAL_MUCUS_OPTIONS.map((cm) => {
                    const active = cervicalMucus === cm.value;
                    return (
                      <button
                        key={cm.value}
                        type="button"
                        onClick={() =>
                          setCervicalMucus(active ? undefined : cm.value)
                        }
                        className={`px-3 py-1.5 rounded-full text-xs font-medium border transition-all cursor-pointer ${
                          active ? 'text-white border-transparent' : ''
                        }`}
                        style={{
                          backgroundColor: active
                            ? 'var(--accent-amber)'
                            : 'var(--bg-subtle)',
                          borderColor: active ? 'transparent' : 'var(--border-soft)',
                        }}
                      >
                        {cm.label}
                      </button>
                    );
                  })}
                </div>
              </div>

              <button
                type="button"
                onClick={() => setIntimacy((v) => !v)}
                className="flex items-center gap-2 px-3.5 py-2 rounded-xl border text-xs font-medium cursor-pointer transition-colors"
                style={{
                  backgroundColor: intimacy
                    ? 'var(--accent-rose-soft)'
                    : 'var(--bg-subtle)',
                  borderColor: intimacy ? 'var(--accent-rose)' : 'var(--border-soft)',
                }}
              >
                <Heart
                  className={`w-3.5 h-3.5 ${
                    intimacy ? 'fill-[var(--accent-rose)] text-[var(--accent-rose)]' : ''
                  }`}
                />
                <span>{intimacy ? 'Intimacy logged' : 'Log intimacy'}</span>
              </button>
            </section>
          )}

          {/* Notes */}
          <section>
            <label className="block text-sm font-semibold mb-1.5">Notes</label>
            <textarea
              rows={3}
              placeholder="How are you feeling today? Any triggers, medications, or reminders..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
              className="w-full px-3.5 py-2.5 rounded-2xl border text-sm resize-none focus:outline-none focus:ring-2 focus:ring-[var(--accent-rose)]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-soft)',
              }}
            />
          </section>

          {/* Footer Actions */}
          <div className="flex items-center justify-between gap-3 pt-2">
            {existingLog ? (
              <button
                type="button"
                onClick={() => onDelete(dateKey)}
                className="flex items-center gap-1.5 px-3.5 py-2.5 rounded-xl text-xs font-medium text-[var(--accent-rose)] hover:bg-[var(--accent-rose-soft)] transition-colors cursor-pointer"
              >
                <Trash2 className="w-4 h-4" />
                Delete Log
              </button>
            ) : (
              <div />
            )}

            <div className="flex items-center gap-2.5">
              <button
                type="button"
                onClick={onClose}
                className="px-4 py-2.5 rounded-xl text-sm font-medium hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="px-5 py-2.5 rounded-xl text-sm font-semibold text-white shadow-sm hover:opacity-95 transition-opacity cursor-pointer"
                style={{ backgroundColor: 'var(--accent-rose)' }}
              >
                Save Check-In
              </button>
            </div>
          </div>
        </form>
      </div>
    </div>
  );
};
