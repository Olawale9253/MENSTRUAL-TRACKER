import React, { useCallback, useEffect, useMemo, useState } from 'react';
import {
  BarChart2,
  CalendarDays,
  HeartHandshake,
  Lock,
  Moon,
  Settings,
  Sparkles,
  Sun,
} from 'lucide-react';
import { CalendarView } from './components/CalendarView';
import { CareView } from './components/CareView';
import { DailyLogModal } from './components/DailyLogModal';
import { DashboardView } from './components/DashboardView';
import { InsightsView } from './components/InsightsView';
import { OnboardingFlow } from './components/OnboardingFlow';
import { PartnerView } from './components/PartnerView';
import { PinLockScreen } from './components/PinLockScreen';
import { SettingsView } from './components/SettingsView';
import { SplashScreen } from './components/SplashScreen';
import {
  AppTab,
  DailyLog,
  PartnerFeedback,
  PartnerSnapshot,
  UserSettings,
} from './types/cycle';
import { analyzeCycles } from './utils/cycleEngine';
import { addDays, getTodayKey } from './utils/date';
import {
  buildPartnerSnapshot,
  parsePartnerFeedbackFromUrl,
  parsePartnerSnapshotFromUrl,
} from './utils/partnerLink';
import { fetchPartnerEvents } from './utils/partnerRelay';
import {
  loadLogs,
  loadPartnerFeedback,
  loadSettings,
  saveLogs,
  savePartnerFeedback,
  saveSettings,
} from './utils/storage';

const NAV_ITEMS: { id: AppTab; label: string; icon: React.ComponentType<{ className?: string }> }[] = [
  { id: 'today', label: 'Today', icon: Sparkles },
  { id: 'calendar', label: 'Calendar', icon: CalendarDays },
  { id: 'insights', label: 'Insights', icon: BarChart2 },
  { id: 'care', label: 'Care', icon: HeartHandshake },
  { id: 'settings', label: 'Settings', icon: Settings },
];

export function App() {
  const [logs, setLogs] = useState<Record<string, DailyLog>>(() => loadLogs());
  const [settings, setSettings] = useState<UserSettings>(() => loadSettings());
  const [activeTab, setActiveTab] = useState<AppTab>('today');
  const [editingDateKey, setEditingDateKey] = useState<string | null>(null);
  const [showSplash, setShowSplash] = useState<boolean>(true);
  const [unlocked, setUnlocked] = useState<boolean>(() => loadSettings().pinHash === null);
  const [urlPartnerSnapshot, setUrlPartnerSnapshot] = useState<PartnerSnapshot | null>(
    () => parsePartnerSnapshotFromUrl()
  );
  const [previewPartner, setPreviewPartner] = useState<boolean>(false);
  const [partnerFeedback, setPartnerFeedback] = useState<PartnerFeedback[]>(() => {
    // Mark previously-seen notifications as read on browser refresh so Today banners clear automatically
    const existing = loadPartnerFeedback().map((item) => ({ ...item, read: true }));
    const fromUrl = parsePartnerFeedbackFromUrl();
    if (fromUrl && !existing.some((item) => item.id === fromUrl.id)) {
      if (typeof window !== 'undefined') {
        window.history.replaceState({}, '', window.location.pathname);
      }
      return [fromUrl, ...existing];
    }
    return existing;
  });

  const todayKey = getTodayKey();

  useEffect(() => {
    saveLogs(logs);
  }, [logs]);

  useEffect(() => {
    savePartnerFeedback(partnerFeedback);
  }, [partnerFeedback]);

  const syncPartnerFeedback = useCallback(async () => {
    if (!settings.partnerChannelId || urlPartnerSnapshot || previewPartner) return;
    const remoteItems = await fetchPartnerEvents(settings.partnerChannelId);
    if (remoteItems.length === 0) return;

    setPartnerFeedback((prev) => {
      const existingIds = new Set(prev.map((item) => item.id));
      const newOnes = remoteItems.filter((item) => !existingIds.has(item.id));
      if (newOnes.length === 0) return prev;

      // Notify user on device / installed PWA when partner views or sends feedback
      if (typeof Notification !== 'undefined' && Notification.permission === 'granted') {
        const latest = newOnes[0];
        const title =
          latest.type === 'viewed'
            ? `HerFlow: ${latest.partnerName} viewed your cycle`
            : `HerFlow: Caring note from ${latest.partnerName}`;
        const body =
          latest.type === 'feedback' && latest.message
            ? `"${latest.message}"`
            : 'Open Care in HerFlow to view activity.';

        if ('serviceWorker' in navigator) {
          navigator.serviceWorker.ready
            .then((reg) => reg.showNotification(title, { body, icon: '/icon.svg', badge: '/icon.svg' }))
            .catch(() => {
              try {
                new Notification(title, { body, icon: '/icon.svg' });
              } catch {
                // Ignore notification errors on restricted browsers
              }
            });
        } else {
          try {
            new Notification(title, { body, icon: '/icon.svg' });
          } catch {
            // Ignore
          }
        }
      }

      return [...newOnes, ...prev].sort((a, b) =>
        b.viewedAt.localeCompare(a.viewedAt)
      );
    });
  }, [settings.partnerChannelId, urlPartnerSnapshot, previewPartner]);

  useEffect(() => {
    void syncPartnerFeedback();
    const interval = setInterval(() => {
      void syncPartnerFeedback();
    }, 20000);
    const onFocus = () => {
      void syncPartnerFeedback();
    };
    window.addEventListener('focus', onFocus);
    return () => {
      clearInterval(interval);
      window.removeEventListener('focus', onFocus);
    };
  }, [syncPartnerFeedback]);

  useEffect(() => {
    saveSettings(settings);
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings]);

  const analysis = useMemo(
    () => analyzeCycles(logs, settings, todayKey),
    [logs, settings, todayKey]
  );

  const handleSaveLog = (log: DailyLog) => {
    setLogs((prev) => ({
      ...prev,
      [log.date]: log,
    }));
    setEditingDateKey(null);
  };

  const handleDeleteLog = (dateKey: string) => {
    setLogs((prev) => {
      const next = { ...prev };
      delete next[dateKey];
      return next;
    });
    setEditingDateKey(null);
  };

  const handleQuickTogglePeriodToday = () => {
    setLogs((prev) => {
      const existing = prev[todayKey];
      const currentlyHasFlow =
        existing &&
        (existing.flow === 'light' ||
          existing.flow === 'medium' ||
          existing.flow === 'heavy');

      if (currentlyHasFlow) {
        const updated: DailyLog = {
          ...existing,
          flow: 'none',
          updatedAt: new Date().toISOString(),
        };
        return { ...prev, [todayKey]: updated };
      }

      const updated: DailyLog = existing
        ? { ...existing, flow: 'medium', updatedAt: new Date().toISOString() }
        : {
            date: todayKey,
            flow: 'medium',
            symptoms: [],
            moods: [],
            painLevel: 0,
            energyLevel: 3,
            notes: '',
            updatedAt: new Date().toISOString(),
          };
      return { ...prev, [todayKey]: updated };
    });
  };

  const handleUpdateSettings = (partial: Partial<UserSettings>) => {
    setSettings((prev) => ({ ...prev, ...partial }));
  };

  const handleUpdateTodayWellness = (patch: {
    waterGlasses?: number;
    selfCare?: string[];
  }) => {
    setLogs((prev) => {
      const existing = prev[todayKey];
      const base: DailyLog = existing ?? {
        date: todayKey,
        flow: 'none',
        symptoms: [],
        moods: [],
        painLevel: 0,
        energyLevel: 3,
        notes: '',
        updatedAt: new Date().toISOString(),
      };
      return {
        ...prev,
        [todayKey]: {
          ...base,
          ...patch,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleOnboardingComplete = ({
    settings: newSettings,
    lastPeriodStart,
  }: {
    settings: Partial<UserSettings>;
    lastPeriodStart?: string;
  }) => {
    const mergedSettings = { ...settings, ...newSettings };
    setSettings(mergedSettings);

    if (lastPeriodStart) {
      const periodDays = mergedSettings.defaultPeriodLength;
      const newLogs: Record<string, DailyLog> = {};
      const nowIso = new Date().toISOString();
      for (let i = 0; i < periodDays; i++) {
        const dKey = addDays(lastPeriodStart, i);
        if (dKey > todayKey) break;
        newLogs[dKey] = {
          date: dKey,
          flow: i === 1 ? 'heavy' : i === 0 || i === 2 ? 'medium' : 'light',
          symptoms: [],
          moods: [],
          painLevel: 0,
          energyLevel: 3,
          notes: '',
          updatedAt: nowIso,
        };
      }
      setLogs((prev) => ({ ...newLogs, ...prev }));
    }
  };

  const handleAddFeedback = (fb: PartnerFeedback) => {
    setPartnerFeedback((prev) => [fb, ...prev]);
  };

  const unreadCareCount = useMemo(
    () => partnerFeedback.filter((item) => !item.read).length,
    [partnerFeedback]
  );

  // Sync unread count to the installed PWA app icon badge on phone/desktop
  useEffect(() => {
    const nav = navigator as Navigator & {
      setAppBadge?: (count?: number) => Promise<void>;
      clearAppBadge?: () => Promise<void>;
    };
    if (unreadCareCount > 0 && typeof nav.setAppBadge === 'function') {
      nav.setAppBadge(unreadCareCount).catch(() => {});
    } else if (unreadCareCount === 0 && typeof nav.clearAppBadge === 'function') {
      nav.clearAppBadge().catch(() => {});
    }
  }, [unreadCareCount]);

  // Send a once-per-day device/PWA notification when her predicted period is close
  useEffect(() => {
    if (
      urlPartnerSnapshot ||
      previewPartner ||
      showSplash ||
      analysis.isOnPeriodToday ||
      settings.periodReminderDays <= 0 ||
      analysis.daysUntilNextPeriod === null ||
      analysis.daysUntilNextPeriod < 0 ||
      analysis.daysUntilNextPeriod > settings.periodReminderDays
    ) {
      return;
    }

    if (typeof Notification === 'undefined' || Notification.permission !== 'granted') {
      return;
    }

    const lastSentKey = 'herflow_last_period_notif_date';
    if (localStorage.getItem(lastSentKey) === todayKey) {
      return;
    }

    localStorage.setItem(lastSentKey, todayKey);

    const days = analysis.daysUntilNextPeriod;
    const title = settings.discreetMode
      ? 'HerFlow Cycle Reminder'
      : days === 0
        ? 'HerFlow: Period Expected Today'
        : `HerFlow: Period Expected in ${days} Day${days === 1 ? '' : 's'}`;
    const body = settings.discreetMode
      ? 'Your next cycle phase is approaching. Take extra care of yourself.'
      : 'Take extra care of yourself and keep your cozy comforts ready.';

    if ('serviceWorker' in navigator) {
      navigator.serviceWorker.ready
        .then((reg) =>
          reg.showNotification(title, {
            body,
            icon: '/icon.svg',
            badge: '/icon.svg',
          })
        )
        .catch(() => {
          try {
            new Notification(title, { body, icon: '/icon.svg' });
          } catch {
            // Ignore
          }
        });
    } else {
      try {
        new Notification(title, { body, icon: '/icon.svg' });
      } catch {
        // Ignore
      }
    }
  }, [
    urlPartnerSnapshot,
    previewPartner,
    showSplash,
    analysis.isOnPeriodToday,
    analysis.daysUntilNextPeriod,
    settings.periodReminderDays,
    settings.discreetMode,
    todayKey,
  ]);

  const handleSelectTab = (tab: AppTab) => {
    setActiveTab(tab);
    if (tab === 'care' && unreadCareCount > 0) {
      setPartnerFeedback((prev) => prev.map((item) => ({ ...item, read: true })));
    }
  };

  if (showSplash) {
    return <SplashScreen onComplete={() => setShowSplash(false)} />;
  }

  if (urlPartnerSnapshot) {
    return (
      <PartnerView
        snapshot={urlPartnerSnapshot}
        onSendFeedback={handleAddFeedback}
        onExit={() => {
          setUrlPartnerSnapshot(null);
          if (typeof window !== 'undefined') {
            window.history.replaceState({}, '', window.location.pathname);
          }
        }}
      />
    );
  }

  if (previewPartner) {
    const snapshot = buildPartnerSnapshot(logs, analysis, settings, todayKey);
    return (
      <PartnerView
        snapshot={snapshot}
        isPreview
        onSendFeedback={handleAddFeedback}
        onExit={() => setPreviewPartner(false)}
      />
    );
  }

  if (settings.pinHash && !unlocked) {
    return (
      <PinLockScreen
        expectedHash={settings.pinHash}
        onUnlock={() => setUnlocked(true)}
      />
    );
  }

  if (!settings.onboardingCompleted) {
    return (
      <OnboardingFlow
        initialSettings={settings}
        onComplete={handleOnboardingComplete}
        onOpenPartnerLink={(snapshot) => setUrlPartnerSnapshot(snapshot)}
      />
    );
  }

  return (
    <div className="min-h-[100dvh] flex flex-col lg:flex-row overflow-x-hidden">
      {/* Desktop Sidebar */}
      <aside
        className="hidden lg:flex lg:flex-col lg:w-64 lg:shrink-0 border-r p-6 justify-between sticky top-0 h-screen"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-soft)',
        }}
      >
        <div className="space-y-8">
          {/* Brand */}
          <div className="flex items-center gap-3 px-2">
            <img src="/icon.svg" alt="HerFlow logo" className="w-9 h-9 rounded-xl shadow-xs" />
            <div>
              <div className="font-display text-xl font-semibold leading-none">HerFlow</div>
              <div className="text-[11px] text-[var(--text-secondary)] mt-0.5">
                Cycle &amp; Wellness
              </div>
            </div>
          </div>

          {/* Nav Links */}
          <nav className="space-y-1.5">
            {NAV_ITEMS.map((item) => {
              const Icon = item.icon;
              const active = activeTab === item.id;
              return (
                <button
                  key={item.id}
                  type="button"
                  onClick={() => handleSelectTab(item.id)}
                  className={`w-full flex items-center justify-between gap-3 px-4 py-3 rounded-2xl text-sm font-medium transition-all cursor-pointer ${
                    active ? 'font-semibold shadow-xs' : 'hover:bg-[var(--bg-subtle)]'
                  }`}
                  style={
                    active
                      ? {
                          backgroundColor: 'var(--accent-rose-soft)',
                          color: 'var(--accent-rose)',
                        }
                      : undefined
                  }
                >
                  <span className="flex items-center gap-3">
                    <Icon className="w-4 h-4" />
                    {item.label}
                  </span>
                  {item.id === 'care' && unreadCareCount > 0 && (
                    <span
                      className="min-w-[20px] h-5 px-1.5 rounded-full text-[11px] font-bold text-white flex items-center justify-center"
                      style={{ backgroundColor: 'var(--accent-rose)' }}
                    >
                      {unreadCareCount > 9 ? '9+' : unreadCareCount}
                    </span>
                  )}
                </button>
              );
            })}
          </nav>
        </div>

        {/* Bottom Controls */}
        <div className="space-y-3">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() =>
                handleUpdateSettings({
                  theme: settings.theme === 'dark' ? 'light' : 'dark',
                })
              }
              className="flex-1 flex items-center justify-center gap-2 py-2.5 rounded-xl border text-xs font-medium hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
              style={{ borderColor: 'var(--border-soft)' }}
            >
              {settings.theme === 'dark' ? (
                <>
                  <Sun className="w-3.5 h-3.5" /> Light
                </>
              ) : (
                <>
                  <Moon className="w-3.5 h-3.5" /> Dark
                </>
              )}
            </button>

            {settings.pinHash && (
              <button
                type="button"
                onClick={() => setUnlocked(false)}
                className="p-2.5 rounded-xl border hover:bg-[var(--bg-subtle)] transition-colors cursor-pointer"
                style={{ borderColor: 'var(--border-soft)' }}
                title="Lock App"
                aria-label="Lock App"
              >
                <Lock className="w-3.5 h-3.5" />
              </button>
            )}
          </div>
        </div>
      </aside>

      {/* Mobile Top Bar */}
      <div
        className="lg:hidden flex items-center justify-between px-5 py-3.5 border-b sticky top-0 z-30 backdrop-blur-md"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-soft)',
        }}
      >
        <div className="flex items-center gap-2.5">
          <img src="/icon.svg" alt="HerFlow logo" className="w-8 h-8 rounded-xl" />
          <span className="font-display text-lg font-semibold">HerFlow</span>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() =>
              handleUpdateSettings({
                theme: settings.theme === 'dark' ? 'light' : 'dark',
              })
            }
            className="p-2 rounded-full hover:bg-[var(--bg-subtle)] cursor-pointer"
            aria-label="Toggle theme"
          >
            {settings.theme === 'dark' ? (
              <Sun className="w-4 h-4" />
            ) : (
              <Moon className="w-4 h-4" />
            )}
          </button>
          {settings.pinHash && (
            <button
              type="button"
              onClick={() => setUnlocked(false)}
              className="p-2 rounded-full hover:bg-[var(--bg-subtle)] cursor-pointer"
              aria-label="Lock App"
            >
              <Lock className="w-4 h-4" />
            </button>
          )}
        </div>
      </div>

      {/* Main Content */}
      <main className="flex-1 min-w-0 px-4 sm:px-8 py-5 sm:py-8 pb-28 lg:pb-10 max-w-6xl w-full mx-auto">
        {activeTab === 'today' && (
          <DashboardView
            todayKey={todayKey}
            logs={logs}
            analysis={analysis}
            settings={settings}
            onOpenLogModal={(dateKey) => setEditingDateKey(dateKey)}
            onQuickTogglePeriodToday={handleQuickTogglePeriodToday}
            onUpdateTodayWellness={handleUpdateTodayWellness}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            todayKey={todayKey}
            logs={logs}
            analysis={analysis}
            settings={settings}
            onSelectDate={(dateKey) => setEditingDateKey(dateKey)}
          />
        )}

        {activeTab === 'insights' && (
          <InsightsView logs={logs} analysis={analysis} settings={settings} />
        )}

        {activeTab === 'care' && (
          <CareView
            todayKey={todayKey}
            logs={logs}
            analysis={analysis}
            settings={settings}
            partnerFeedback={partnerFeedback}
            onUpdateSettings={handleUpdateSettings}
            onPreviewPartnerView={() => setPreviewPartner(true)}
            onRefreshFeedback={syncPartnerFeedback}
          />
        )}

        {activeTab === 'settings' && (
          <SettingsView
            settings={settings}
            onUpdateSettings={handleUpdateSettings}
          />
        )}
      </main>

      {/* Mobile Bottom Nav */}
      <nav
        className="lg:hidden fixed bottom-0 inset-x-0 z-30 border-t grid grid-cols-5 px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] backdrop-blur-md"
        style={{
          backgroundColor: 'var(--bg-card)',
          borderColor: 'var(--border-soft)',
        }}
      >
        {NAV_ITEMS.map((item) => {
          const Icon = item.icon;
          const active = activeTab === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleSelectTab(item.id)}
              className="relative flex flex-col items-center justify-center py-1.5 rounded-xl text-[11px] font-medium cursor-pointer"
              style={{
                color: active ? 'var(--accent-rose)' : 'var(--text-secondary)',
              }}
            >
              <div className="relative">
                <Icon className="w-4 h-4 mb-0.5" />
                {item.id === 'care' && unreadCareCount > 0 && (
                  <span
                    className="absolute -top-1.5 -right-2.5 min-w-[16px] h-4 px-1 rounded-full text-[10px] font-bold text-white flex items-center justify-center"
                    style={{ backgroundColor: 'var(--accent-rose)' }}
                  >
                    {unreadCareCount > 9 ? '9+' : unreadCareCount}
                  </span>
                )}
              </div>
              {item.label}
            </button>
          );
        })}
      </nav>

      {/* Daily Log Modal */}
      {editingDateKey && (
        <DailyLogModal
          dateKey={editingDateKey}
          existingLog={logs[editingDateKey]}
          settings={settings}
          onSave={handleSaveLog}
          onDelete={handleDeleteLog}
          onClose={() => setEditingDateKey(null)}
        />
      )}
    </div>
  );
}

export default App;
