import { getSettingsSnapshot } from './progressStore';

export function formatMinutes(total: number) {
  const h = Math.floor(total / 60);
  const m = total % 60;
  if (h === 0) return `${m}m`;
  return m === 0 ? `${h}h` : `${h}h ${m}m`;
}

export function formatRupiahShort(amount: number) {
  if (amount >= 1_000_000) return `Rp ${+(amount / 1_000_000).toFixed(1)}M`;
  if (amount >= 1_000) return `Rp ${Math.round(amount / 1_000)}K`;
  return `Rp ${amount}`;
}

export function formatLongDate(d: Date) {
  return formatDate(d, { weekday: 'long', month: 'short', day: 'numeric', year: 'numeric' });
}

export function formatShortDate(d: Date) {
  return formatDate(d, { weekday: 'short', month: 'short', day: 'numeric' });
}

export function formatDate(d: Date, options: Intl.DateTimeFormatOptions) {
  const { language, dateFormat } = getSettingsSnapshot().learning;
  if (dateFormat === 'iso') {
    const year = d.getFullYear();
    const month = String(d.getMonth() + 1).padStart(2, '0');
    const day = String(d.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  }
  return d.toLocaleDateString(language === 'id' ? 'id-ID' : dateFormat === 'dmy' ? 'en-GB' : 'en-US', options);
}

export function greetingFor(d: Date) {
  const h = d.getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

const sameDay = (a: Date, b: Date) =>
  a.getFullYear() === b.getFullYear() && a.getMonth() === b.getMonth() && a.getDate() === b.getDate();

const time = (d: Date) => d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const monthDay = (d: Date) => formatDate(d, { month: 'short', day: 'numeric' });

/** "Today 08:40", "Yesterday 18:22", otherwise "Oct 20". */
export function formatRelativeDay(d: Date, now: Date) {
  const yesterday = new Date(now);
  yesterday.setDate(now.getDate() - 1);
  if (sameDay(d, now)) return `Today ${time(d)}`;
  if (sameDay(d, yesterday)) return `Yesterday ${time(d)}`;
  return monthDay(d);
}

/** "Oct 20 · 14:05" */
export function formatDayTime(d: Date) {
  return `${monthDay(d)} · ${time(d)}`;
}

export { monthDay as formatMonthDay };

