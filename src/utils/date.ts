/**
 * Timezone-safe local date utilities using YYYY-MM-DD keys.
 * Avoids UTC midnight shift issues by constructing local Date objects at noon.
 */

export function toDateKey(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getTodayKey(): string {
  return toDateKey(new Date());
}

export function parseDateKey(key: string): Date {
  const [y, m, d] = key.split('-').map(Number);
  return new Date(y, m - 1, d, 12, 0, 0, 0);
}

export function addDays(key: string, days: number): string {
  const date = parseDateKey(key);
  date.setDate(date.getDate() + days);
  return toDateKey(date);
}

export function diffDays(fromKey: string, toKey: string): number {
  const a = parseDateKey(fromKey);
  const b = parseDateKey(toKey);
  const msPerDay = 24 * 60 * 60 * 1000;
  return Math.round((b.getTime() - a.getTime()) / msPerDay);
}

export function formatShortDate(key: string): string {
  const date = parseDateKey(key);
  return date.toLocaleDateString('en-US', { month: 'short', day: 'numeric' });
}

export function formatLongDate(key: string): string {
  const date = parseDateKey(key);
  return date.toLocaleDateString('en-US', {
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    year: 'numeric',
  });
}

export function formatMonthYear(year: number, monthIndex: number): string {
  const date = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  return date.toLocaleDateString('en-US', { month: 'long', year: 'numeric' });
}

export interface CalendarCell {
  dateKey: string;
  dayNumber: number;
  inCurrentMonth: boolean;
}

export function getMonthGrid(
  year: number,
  monthIndex: number,
  weekStartsOn: 'monday' | 'sunday'
): CalendarCell[] {
  const firstOfMonth = new Date(year, monthIndex, 1, 12, 0, 0, 0);
  const lastOfMonth = new Date(year, monthIndex + 1, 0, 12, 0, 0, 0);
  const daysInMonth = lastOfMonth.getDate();

  const startDow = firstOfMonth.getDay(); // 0 = Sun, 1 = Mon, ...
  const leadingDays =
    weekStartsOn === 'monday' ? (startDow === 0 ? 6 : startDow - 1) : startDow;

  const cells: CalendarCell[] = [];

  for (let i = leadingDays; i > 0; i--) {
    const d = new Date(year, monthIndex, 1 - i, 12, 0, 0, 0);
    cells.push({
      dateKey: toDateKey(d),
      dayNumber: d.getDate(),
      inCurrentMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndex, day, 12, 0, 0, 0);
    cells.push({
      dateKey: toDateKey(d),
      dayNumber: day,
      inCurrentMonth: true,
    });
  }

  const remainder = cells.length % 7;
  const trailingDays = remainder === 0 ? 0 : 7 - remainder;
  for (let i = 1; i <= trailingDays; i++) {
    const d = new Date(year, monthIndex + 1, i, 12, 0, 0, 0);
    cells.push({
      dateKey: toDateKey(d),
      dayNumber: d.getDate(),
      inCurrentMonth: false,
    });
  }

  return cells;
}

export function getWeekdayLabels(weekStartsOn: 'monday' | 'sunday'): string[] {
  return weekStartsOn === 'monday'
    ? ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun']
    : ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];
}
