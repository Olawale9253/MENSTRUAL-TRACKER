import React, { useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  Copy,
  HeartHandshake,
  RefreshCw,
  Share2,
  Sparkles,
} from 'lucide-react';
import { CycleAnalysis, DailyLog, UserSettings } from '../types/cycle';
import { MOOD_OPTIONS, PHASE_INFO } from '../utils/constants';

interface CareViewProps {
  todayLog?: DailyLog;
  analysis: CycleAnalysis;
  settings: UserSettings;
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
}

function generatePartnerCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let code = '';
  for (let i = 0; i < 4; i++) {
    code += chars[Math.floor(Math.random() * chars.length)];
  }
  return `LUNA-${code}`;
}

export const CareView: React.FC<CareViewProps> = ({
  todayLog,
  analysis,
  settings,
  onUpdateSettings,
}) => {
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );

  const activeCode = settings.partnerCode || 'LUNA-4829';
  const phaseInfo = analysis.currentPhase ? PHASE_INFO[analysis.currentPhase] : null;
  const moodLabels = (todayLog?.moods ?? [])
    .map((id) => MOOD_OPTIONS.find((m) => m.id === id)?.label ?? id)
    .join(', ');

  const showToast = (msg: string) => {
    setCopiedMsg(msg);
    setTimeout(() => setCopiedMsg(null), 3000);
  };

  const buildPartnerMessage = () => {
    const partnerGreeting = settings.partnerName.trim()
      ? `Hey ${settings.partnerName.trim()}, `
      : 'Hey love, ';
    const lines: string[] = [`${partnerGreeting}here is my Luna care update for today:`];

    if (settings.partnerSharePhase && phaseInfo) {
      const phaseName = settings.discreetMode ? phaseInfo.discreetLabel : phaseInfo.label;
      lines.push(`Cycle phase: ${phaseName}${analysis.currentCycleDay ? ` (Day ${analysis.currentCycleDay})` : ''}`);
      lines.push(`What helps right now: ${phaseInfo.selfCareTip}`);
    }

    if (settings.partnerShareMood && todayLog) {
      lines.push(`Energy today: ${todayLog.energyLevel}/5`);
      if (moodLabels) {
        lines.push(`Mood: ${moodLabels}`);
      }
    }

    if (lines.length === 1) {
      lines.push('Thinking of you today. Sending love!');
    }

    return lines.join('\n');
  };

  const handleShareWithPartner = async () => {
    const message = buildPartnerMessage();
    if (navigator.share) {
      try {
        await navigator.share({
          title: 'Luna Care Update',
          text: message,
        });
        return;
      } catch {
        // User cancelled or share failed; fall back to clipboard
      }
    }
    try {
      await navigator.clipboard.writeText(message);
      showToast('Care update copied to clipboard!');
    } catch {
      showToast('Could not copy automatically.');
    }
  };

  const handleCopyCode = async () => {
    if (!settings.partnerCode) {
      onUpdateSettings({ partnerCode: activeCode });
    }
    try {
      await navigator.clipboard.writeText(
        `Join me on Luna with pairing code: ${activeCode}`
      );
      showToast('Pairing code copied!');
    } catch {
      showToast('Pairing code ready.');
    }
  };

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') {
      showToast('Notifications are not supported on this browser.');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      new Notification('Luna Reminders Active', {
        body: 'You will receive gentle cycle and check-in reminders.',
      });
      showToast('Notifications enabled!');
    } else if (perm === 'denied') {
      showToast('Notifications were blocked in browser settings.');
    }
  };

  return (
    <div className="space-y-6 max-w-4xl">
      <header>
        <p className="text-xs font-medium uppercase tracking-wider text-[var(--text-secondary)]">
          Support &amp; Reminders
        </p>
        <h1 className="font-display text-3xl font-medium tracking-tight mt-0.5">
          Partner &amp; Care
        </h1>
      </header>

      {copiedMsg && (
        <div
          className="px-4 py-3 rounded-2xl border text-sm font-medium flex items-center gap-2"
          style={{
            backgroundColor: 'var(--accent-sage-soft)',
            borderColor: 'var(--accent-sage)',
          }}
        >
          <Check className="w-4 h-4 text-[var(--accent-sage)]" />
          {copiedMsg}
        </div>
      )}

      {/* Partner Pairing Section */}
      <section
        className="rounded-3xl border p-5 sm:p-6 space-y-5"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
      >
        <div className="flex items-start justify-between gap-4">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-rose-soft)',
                color: 'var(--accent-rose)',
              }}
            >
              <HeartHandshake className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-medium">Partner Pairing</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Let someone you trust know how to support you, on your terms.
              </p>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Partner&apos;s Name
            </label>
            <input
              type="text"
              placeholder="e.g. Daniel"
              value={settings.partnerName}
              onChange={(e) => onUpdateSettings({ partnerName: e.target.value })}
              className="w-full px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-rose)]"
              style={{
                backgroundColor: 'var(--bg-subtle)',
                borderColor: 'var(--border-soft)',
              }}
            />
          </div>

          <div>
            <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
              Your Pairing Code
            </label>
            <div className="flex items-center gap-2">
              <div
                className="flex-1 px-3.5 py-2.5 rounded-xl border text-sm font-mono font-semibold tracking-wider"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-soft)',
                }}
              >
                {activeCode}
              </div>
              <button
                type="button"
                onClick={handleCopyCode}
                className="p-2.5 rounded-xl border hover:bg-[var(--bg-subtle)] cursor-pointer"
                style={{ borderColor: 'var(--border-soft)' }}
                title="Copy pairing code"
                aria-label="Copy pairing code"
              >
                <Copy className="w-4 h-4" />
              </button>
              <button
                type="button"
                onClick={() =>
                  onUpdateSettings({ partnerCode: generatePartnerCode() })
                }
                className="p-2.5 rounded-xl border hover:bg-[var(--bg-subtle)] cursor-pointer"
                style={{ borderColor: 'var(--border-soft)' }}
                title="Generate new code"
                aria-label="Generate new code"
              >
                <RefreshCw className="w-4 h-4" />
              </button>
            </div>
          </div>
        </div>

        {/* Share Permissions */}
        <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
          <label
            className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <span className="text-xs font-medium">Share current phase &amp; care tips</span>
            <input
              type="checkbox"
              checked={settings.partnerSharePhase}
              onChange={(e) =>
                onUpdateSettings({ partnerSharePhase: e.target.checked })
              }
              className="w-4 h-4 accent-[var(--accent-rose)]"
            />
          </label>

          <label
            className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <span className="text-xs font-medium">Share today&apos;s energy &amp; mood</span>
            <input
              type="checkbox"
              checked={settings.partnerShareMood}
              onChange={(e) =>
                onUpdateSettings({ partnerShareMood: e.target.checked })
              }
              className="w-4 h-4 accent-[var(--accent-rose)]"
            />
          </label>
        </div>

        {/* Live Partner Preview & Share Action */}
        <div
          className="p-4 rounded-2xl border space-y-3"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-soft)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <Sparkles className="w-3.5 h-3.5 text-[var(--accent-rose)]" />
            Partner Update Preview
          </div>
          <pre className="whitespace-pre-wrap font-sans text-xs leading-relaxed text-[var(--text-primary)]">
            {buildPartnerMessage()}
          </pre>
          <button
            type="button"
            onClick={handleShareWithPartner}
            className="w-full sm:w-auto flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-white shadow-xs hover:opacity-95 transition-opacity cursor-pointer"
            style={{ backgroundColor: 'var(--accent-rose)' }}
          >
            <Share2 className="w-3.5 h-3.5" />
            Send Care Update
          </button>
        </div>
      </section>

      {/* Cycle Reminders Section */}
      <section
        className="rounded-3xl border p-5 sm:p-6 space-y-5"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-plum-soft)',
                color: 'var(--accent-plum)',
              }}
            >
              <Bell className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-medium">Cycle Reminders</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Gentle heads-ups before your next period and daily check-in nudges.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleEnableNotifications}
            className="flex items-center justify-center gap-2 px-4 py-2 rounded-full border text-xs font-semibold hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <BellRing className="w-3.5 h-3.5 text-[var(--accent-plum)]" />
            {notifPermission === 'granted'
              ? 'Alerts Enabled'
              : 'Enable Device Alerts'}
          </button>
        </div>

        <div className="space-y-4">
          <div>
            <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
              Remind me before my predicted period
            </div>
            <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
              {[
                { val: 0, label: 'Off' },
                { val: 1, label: '1 day before' },
                { val: 2, label: '2 days before' },
                { val: 3, label: '3 days before' },
              ].map((opt) => {
                const active = settings.periodReminderDays === opt.val;
                return (
                  <button
                    key={opt.val}
                    type="button"
                    onClick={() =>
                      onUpdateSettings({ periodReminderDays: opt.val })
                    }
                    className={`py-2.5 px-3 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                      active ? 'ring-2 ring-[var(--accent-plum)] border-transparent' : ''
                    }`}
                    style={{
                      backgroundColor: active
                        ? 'var(--accent-plum-soft)'
                        : 'var(--bg-subtle)',
                      borderColor: active ? 'var(--accent-plum)' : 'var(--border-soft)',
                    }}
                  >
                    {opt.label}
                  </button>
                );
              })}
            </div>
          </div>

          <div
            className="p-4 rounded-2xl flex flex-col sm:flex-row sm:items-center justify-between gap-3"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            <label className="flex items-center gap-3 cursor-pointer">
              <input
                type="checkbox"
                checked={settings.dailyCheckInReminder}
                onChange={(e) =>
                  onUpdateSettings({ dailyCheckInReminder: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--accent-plum)]"
              />
              <div>
                <div className="text-sm font-semibold">Daily Check-In Reminder</div>
                <div className="text-xs text-[var(--text-secondary)]">
                  A gentle evening prompt to log how you feel
                </div>
              </div>
            </label>

            {settings.dailyCheckInReminder && (
              <input
                type="time"
                value={settings.dailyReminderTime}
                onChange={(e) =>
                  onUpdateSettings({ dailyReminderTime: e.target.value })
                }
                className="px-3 py-2 rounded-xl border text-xs font-semibold"
                style={{
                  backgroundColor: 'var(--bg-card)',
                  borderColor: 'var(--border-soft)',
                }}
              />
            )}
          </div>
        </div>
      </section>
    </div>
  );
};
