import { currentUser } from './dashboard';

export const timeZones = [
  { value: 'Asia/Jakarta', label: 'Asia/Jakarta (GMT+7)' },
  { value: 'Asia/Makassar', label: 'Asia/Makassar (GMT+8)' },
  { value: 'Asia/Jayapura', label: 'Asia/Jayapura (GMT+9)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (GMT+8)' },
  { value: 'UTC', label: 'UTC (GMT+0)' },
] as const;

export const notificationGroups = [
  { title: 'Learning', detail: 'Reminders and updates from your courses', rows: [
    { id: 'due', title: 'Assignment due soon', detail: '24 hours before the deadline', email: true },
    { id: 'grade', title: 'Grade posted', detail: 'When an instructor grades your work', email: true },
    { id: 'live', title: 'Live session starting', detail: '10 minutes before it starts', email: false },
    { id: 'lesson', title: 'New lesson in your courses', detail: 'When an instructor adds content', email: false },
  ] },
  { title: 'Community', detail: 'Messages and discussions', rows: [
    { id: 'message', title: 'New message', detail: 'From instructors and Naluree Support', email: true },
    { id: 'reply', title: 'Replies to my posts', detail: 'When someone replies to something you posted', email: false },
    { id: 'follow', title: 'Threads I follow', detail: 'New replies in discussions you follow', email: false },
  ] },
] as const;

export type NotificationId = (typeof notificationGroups)[number]['rows'][number]['id'];
export type NotificationChannel = 'inApp' | 'email';
export type ProfileSettings = {
  fullName: string;
  displayName: string;
  email: string;
  timeZone: (typeof timeZones)[number]['value'];
  bio: string;
  photo?: string;
};
export type LearningSettings = { speed: number; subtitles: 'en' | 'off'; autoplay: boolean; language: 'en' | 'id'; dateFormat: 'short' | 'dmy' | 'iso' };
export type PrivacySettings = { photo: boolean; helpers: boolean; studentMessages: boolean; personalized: boolean };
export type PaymentMethod = { id: string; name: string; detail: string };
export type BillingSettings = { methods: PaymentMethod[]; defaultMethod?: string; refunds: Record<string, { reason: string; notes: string; requestedAt: number }> };
export type SettingsPreferences = {
  profile: ProfileSettings;
  security: { passwordChangedAt: number; twoStep: boolean; signedOut: string[]; deleted?: boolean };
  notifications: Partial<Record<NotificationId, Partial<Record<NotificationChannel, boolean>>>>;
  reminderTime: string;
  learning: LearningSettings;
  privacy: PrivacySettings;
  billing: BillingSettings;
};

export const defaultSettings: SettingsPreferences = {
  profile: {
    fullName: currentUser.fullName, displayName: currentUser.firstName, email: currentUser.email,
    timeZone: 'Asia/Jakarta', bio: 'Learning data visualization and SQL to move into an analyst role.',
  },
  security: { passwordChangedAt: new Date(2026, 7, 12).getTime(), twoStep: true, signedOut: [] },
  notifications: {},
  reminderTime: '19:00',
  learning: { speed: 1.25, subtitles: 'en', autoplay: true, language: 'en', dateFormat: 'short' },
  privacy: { photo: true, helpers: true, studentMessages: false, personalized: true },
  billing: { methods: [{ id: 'gopay', name: 'GoPay', detail: 'Linked · 0812 •••• 7781' }], defaultMethod: 'gopay', refunds: {} },
};

export const devices = [
  { id: 'current', name: 'Chrome on macOS', detail: 'Jakarta, Indonesia · active now' },
  { id: 'iphone', name: 'Naluree app on iPhone', detail: 'Jakarta, Indonesia · today 07:55' },
  { id: 'ipad', name: 'Safari on iPad', detail: 'Jakarta, Indonesia · Oct 18' },
];

export const playbackSpeeds = [1, 1.25, 1.5, 2, 0.75];

export function notificationEnabled(settings: SettingsPreferences, id: NotificationId, channel: NotificationChannel) {
  return settings.notifications[id]?.[channel] ?? (channel === 'inApp' || notificationGroups.flatMap((group) => [...group.rows]).find((row) => row.id === id)?.email === true);
}

export type BillingPurchase = {
  id: string; courseId: string; date: Date; amount: number; method: string; methodDetail: string;
  buyer?: { name: string; email: string }; originalPrice?: number; promo?: string;
};
export const billingPurchases: BillingPurchase[] = [
  { id: 'NL-20261002-0088', courseId: 'sql-for-analysts', date: new Date(2026, 9, 2, 15, 35), amount: 179_000, method: 'GoPay', methodDetail: 'GoPay · 0812 •••• 7781' },
  { id: 'NL-20260921-0315', courseId: 'data-visualization-tableau', date: new Date(2026, 8, 21, 11, 10), amount: 299_000, method: 'BCA virtual account', methodDetail: 'BCA virtual account' },
  { id: 'NL-20260910-0027', courseId: 'ux-research-fundamentals', date: new Date(2026, 8, 10, 14, 20), amount: 349_000, method: 'BCA virtual account', methodDetail: 'BCA virtual account' },
];

export const refundDeadline = (date: Date) => new Date(date.getFullYear(), date.getMonth(), date.getDate() + 30, 23, 59, 59);

const indonesianNavigation: Record<string, string> = {
  'Ask AI': 'Tanya AI', Search: 'Cari', Notifications: 'Notifikasi', Learning: 'Pembelajaran',
  Dashboard: 'Dasbor', Courses: 'Kursus', Assignments: 'Tugas', Calendar: 'Kalender', Progress: 'Progres',
  Certificates: 'Sertifikat', Community: 'Komunitas', Messages: 'Pesan', Discussions: 'Diskusi', Support: 'Bantuan',
  Settings: 'Pengaturan', 'Help center': 'Pusat bantuan', 'Profile & settings': 'Profil & pengaturan',
  Billing: 'Pembayaran', 'Sign out': 'Keluar',
};

export function navigationLabel(label: string, language: LearningSettings['language']) {
  return language === 'id' ? indonesianNavigation[label] ?? label : label;
}
