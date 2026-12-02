import React, { useMemo, useState } from 'react';
import {
  Bell,
  BellRing,
  Check,
  Copy,
  Eye,
  Heart,
  HeartHandshake,
  Link2,
  RefreshCw,
  Share2,
} from 'lucide-react';
import { CycleAnalysis, DailyLog, PartnerFeedback, UserSettings } from '../types/cycle';
import { buildPartnerShareUrl, buildPartnerSnapshot } from '../utils/partnerLink';

interface CareViewProps {
  todayKey: string;
  logs: Record<string, DailyLog>;
  analysis: CycleAnalysis;
  settings: UserSettings;
  partnerFeedback: PartnerFeedback[];
  onUpdateSettings: (partial: Partial<UserSettings>) => void;
  onPreviewPartnerView: () => void;
  onRefreshFeedback: () => Promise<void>;
}

export const CareView: React.FC<CareViewProps> = ({
  todayKey,
  logs,
  analysis,
  settings,
  partnerFeedback,
  onUpdateSettings,
  onPreviewPartnerView,
  onRefreshFeedback,
}) => {
  const [copiedMsg, setCopiedMsg] = useState<string | null>(null);
  const [refreshing, setRefreshing] = useState(false);
  const [notifPermission, setNotifPermission] = useState<NotificationPermission>(
    typeof Notification !== 'undefined' ? Notification.permission : 'default'
  );

  const partnerUrl = useMemo(() => {
    const snapshot = buildPartnerSnapshot(logs, analysis, settings, todayKey);
    return buildPartnerShareUrl(snapshot);
  }, [logs, analysis, settings, todayKey]);

  const showToast = (msg: string) => {
    setCopiedMsg(msg);
    setTimeout(() => setCopiedMsg(null), 3000);
  };

  const handleCopyLink = async () => {
    try {
      await navigator.clipboard.writeText(partnerUrl);
      showToast('Partner link copied! Send it to your partner anytime.');
    } catch {
      showToast('Could not copy automatically.');
    }
  };

  const handleShareLink = async () => {
    const partnerGreeting = settings.partnerName.trim()
      ? `Hey ${settings.partnerName.trim()}, `
      : 'Hey love, ';
    const shareText = `${partnerGreeting}open my HerFlow Partner Link to see my cycle calendar, moods, symptoms, and how to support me today.`;

    if (navigator.share) {
      try {
        await navigator.share({
          title: 'HerFlow Partner Companion',
          text: shareText,
          url: partnerUrl,
        });
        return;
      } catch {
        // Fallback to clipboard
      }
    }
    await handleCopyLink();
  };

  const handleEnableNotifications = async () => {
    if (typeof Notification === 'undefined') {
      showToast('Notifications are not supported on this browser.');
      return;
    }
    const perm = await Notification.requestPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      new Notification('HerFlow Reminders Active', {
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
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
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
              <h2 className="font-display text-lg font-medium">Partner Pairing Link</h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Send your personal link so your partner can open HerFlow and see your cycle calendar, moods, symptoms, and pregnancy chance.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={onPreviewPartnerView}
            className="flex items-center justify-center gap-1.5 px-4 py-2 rounded-full border text-xs font-semibold hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <Eye className="w-3.5 h-3.5" />
            Preview Partner View
          </button>
        </div>

        <div>
          <label className="block text-xs font-semibold text-[var(--text-secondary)] mb-1.5">
            Partner&apos;s Name (optional)
          </label>
          <input
            type="text"
            placeholder="e.g. Daniel"
            value={settings.partnerName}
            onChange={(e) => onUpdateSettings({ partnerName: e.target.value })}
            className="w-full sm:max-w-xs px-3.5 py-2.5 rounded-xl border text-sm focus:outline-none focus:ring-2 focus:ring-[var(--accent-rose)]"
            style={{
              backgroundColor: 'var(--bg-subtle)',
              borderColor: 'var(--border-soft)',
            }}
          />
        </div>

        {/* Share Permissions */}
        <div>
          <div className="text-xs font-semibold text-[var(--text-secondary)] mb-2">
            Choose what your partner sees when opening your link
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3">
            <label
              className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <span className="text-xs font-medium">Cycle calendar &amp; current phase</span>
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
              <span className="text-xs font-medium">Pregnancy chance &amp; fertile days</span>
              <input
                type="checkbox"
                checked={settings.partnerSharePregnancy}
                onChange={(e) =>
                  onUpdateSettings({ partnerSharePregnancy: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--accent-rose)]"
              />
            </label>

            <label
              className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <span className="text-xs font-medium">Today&apos;s moods &amp; energy</span>
              <input
                type="checkbox"
                checked={settings.partnerShareMood}
                onChange={(e) =>
                  onUpdateSettings({ partnerShareMood: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--accent-rose)]"
              />
            </label>

            <label
              className="flex items-center justify-between p-3.5 rounded-2xl cursor-pointer"
              style={{ backgroundColor: 'var(--bg-subtle)' }}
            >
              <span className="text-xs font-medium">Physical symptoms &amp; care tips</span>
              <input
                type="checkbox"
                checked={settings.partnerShareSymptoms}
                onChange={(e) =>
                  onUpdateSettings({ partnerShareSymptoms: e.target.checked })
                }
                className="w-4 h-4 accent-[var(--accent-rose)]"
              />
            </label>
          </div>
        </div>

        {/* Shareable Partner Link Box */}
        <div
          className="p-4 rounded-2xl border space-y-3"
          style={{
            backgroundColor: 'var(--bg-subtle)',
            borderColor: 'var(--border-soft)',
          }}
        >
          <div className="flex items-center gap-2 text-xs font-semibold uppercase tracking-wider text-[var(--text-secondary)]">
            <Link2 className="w-3.5 h-3.5 text-[var(--accent-rose)]" />
            Your Partner Companion Link
          </div>
          <div
            className="px-3 py-2 rounded-xl border text-xs font-mono truncate select-all"
            style={{
              backgroundColor: 'var(--bg-card)',
              borderColor: 'var(--border-soft)',
            }}
          >
            {partnerUrl}
          </div>
          <div className="flex flex-wrap gap-2.5">
            <button
              type="button"
              onClick={handleShareLink}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-5 py-2.5 rounded-full text-xs font-semibold text-white shadow-xs hover:opacity-95 transition-opacity cursor-pointer"
              style={{ backgroundColor: 'var(--accent-rose)' }}
            >
              <Share2 className="w-3.5 h-3.5" />
              Send Link to Partner
            </button>
            <button
              type="button"
              onClick={handleCopyLink}
              className="flex-1 sm:flex-none flex items-center justify-center gap-2 px-4 py-2.5 rounded-full border text-xs font-semibold hover:bg-[var(--bg-card)] transition-colors cursor-pointer"
              style={{ borderColor: 'var(--border-soft)' }}
            >
              <Copy className="w-3.5 h-3.5" />
              Copy Link
            </button>
          </div>
        </div>
      </section>

      {/* Partner Views & Caring Feedback */}
      <section
        className="rounded-3xl border p-5 sm:p-6 space-y-4"
        style={{ backgroundColor: 'var(--bg-card)', borderColor: 'var(--border-soft)' }}
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div className="flex items-center gap-3">
            <div
              className="w-10 h-10 rounded-2xl flex items-center justify-center shrink-0"
              style={{
                backgroundColor: 'var(--accent-rose-soft)',
                color: 'var(--accent-rose)',
              }}
            >
              <Heart className="w-5 h-5" />
            </div>
            <div>
              <h2 className="font-display text-lg font-medium">
                Partner Activity &amp; Caring Feedback
              </h2>
              <p className="text-xs text-[var(--text-secondary)]">
                Automatically notifies you when your partner views your cycle or sends caring feedback.
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={async () => {
              setRefreshing(true);
              await onRefreshFeedback();
              setRefreshing(false);
            }}
            className="self-start sm:self-auto flex items-center gap-1.5 px-3.5 py-2 rounded-full border text-xs font-semibold hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer shrink-0"
            style={{ borderColor: 'var(--border-soft)' }}
          >
            <RefreshCw className={`w-3.5 h-3.5 ${refreshing ? 'animate-spin' : ''}`} />
            {refreshing ? 'Checking...' : 'Check Now'}
          </button>
        </div>

        {partnerFeedback.length === 0 ? (
          <p
            className="text-xs text-[var(--text-secondary)] p-4 rounded-2xl"
            style={{ backgroundColor: 'var(--bg-subtle)' }}
          >
            No partner activity yet. Once he opens your Partner Companion Link or sends caring feedback, it will arrive here automatically.
          </p>
        ) : (
          <div className="space-y-2.5">
            {partnerFeedback.map((item) => (
              <div
                key={item.id}
                className="p-4 rounded-2xl border space-y-1"
                style={{
                  backgroundColor: 'var(--bg-subtle)',
                  borderColor: 'var(--border-soft)',
                }}
              >
                <div className="flex items-center justify-between gap-2 text-xs">
                  <span className="font-semibold text-[var(--accent-rose)]">
                    {item.type === 'viewed'
                      ? `${item.partnerName} opened and viewed your cycle`
                      : `${item.partnerName} sent caring feedback`}
                  </span>
                  <span className="text-[var(--text-secondary)]">
                    {new Date(item.viewedAt).toLocaleDateString('en-US', {
                      month: 'short',
                      day: 'numeric',
                      hour: 'numeric',
                      minute: '2-digit',
                    })}
                  </span>
                </div>
                {item.type === 'feedback' && item.message && (
                  <p className="text-sm font-medium">&ldquo;{item.message}&rdquo;</p>
                )}
              </div>
            ))}
          </div>
        )}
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
