import { getAssignment } from './assignments';
import { enrolledCourses } from './courses';
import { demoNow } from './dashboard';
import { formatMonthDay } from '../lib/format';

export type Contact = {
  id: string;
  name: string;
  short: string;
  initials: string;
  course?: (typeof enrolledCourses)[number];
  tone: 'cyan' | 'orange' | 'pink' | 'violet' | 'neutral';
};

const instructorDetails = {
  'data-visualization-tableau': ['rina', 'Rina', 'RP', 'cyan'],
  'business-writing-essentials': ['budi', 'Budi', 'BS', 'orange'],
  'sql-for-analysts': ['maya', 'Maya', 'ML', 'cyan'],
  'leadership-basics': ['sari', 'Sari', 'SD', 'violet'],
  'spanish-for-travelers': ['elena', 'Elena', 'EG', 'cyan'],
  'ux-research-fundamentals': ['adi', 'Adi', 'AN', 'pink'],
} as const;

export const supportContact: Contact = { id: 'support', name: 'Naluree Support', short: 'Support', initials: '', tone: 'neutral' };
export const messageContacts: Contact[] = [
  ...Object.entries(instructorDetails).flatMap(([courseId, [id, short, initials, tone]]) => {
    const course = enrolledCourses.find(({ id }) => id === courseId);
    return course ? [{ id, name: course.instructor, short, initials, tone, course }] : [];
  }),
  supportContact,
];

export type ChatFile = { name: string; size: number };
export type ChatMessage = {
  id: string;
  sender: 'me' | 'them';
  text: string;
  at: number;
  seen?: boolean;
  assignmentId?: string;
  file?: ChatFile;
};

const oct = (day: number, hour: number, minute: number) => new Date(2026, 9, day, hour, minute).getTime();
const memo = getAssignment('memo-rewrite');

const seed: Record<string, { unread?: boolean; messages: ChatMessage[] }> = {
  rina: { unread: true, messages: [
    { id: 'rina-1', sender: 'them', at: oct(23, 8, 12), text: 'See you at 15:00! Bring one dashboard you want feedback on.' },
  ] },
  maya: { unread: true, messages: [
    { id: 'maya-1', sender: 'them', at: oct(22, 16, 40), text: 'Yes, a CTE is fine for question 4. Just name it clearly.' },
  ] },
  budi: { messages: [
    { id: 'budi-1', sender: 'me', at: oct(21, 14, 40), assignmentId: memo?.id, text: 'Hi Pak Budi, I just sent my memo rewrite. Does the word list count toward the 250-word limit?' },
    { id: 'budi-2', sender: 'them', at: oct(22, 9, 5), text: "Hi Rafael, the word list doesn't count, only the memo itself. You're at 240, so you're fine." },
    { id: 'budi-3', sender: 'them', at: oct(22, 9, 5), text: "I'll post grades for this one by Saturday, Oct 24." },
    { id: 'budi-4', sender: 'me', at: oct(22, 9, 30), seen: true, text: 'Great, thank you, Pak Budi!' },
  ] },
  adi: { messages: [
    { id: 'adi-1', sender: 'them', at: oct(15, 16, 10), text: 'Congrats on finishing! Your certificate is ready.' },
  ] },
  support: { messages: [
    { id: 'support-1', sender: 'them', at: oct(1, 9, 0), text: 'Welcome to Naluree! Reply here any time you need help.' },
  ] },
};

export function inboxConversations(
  courseIds: Set<string>,
  outbox: Record<string, ChatMessage[]>,
  read: Record<string, boolean>,
) {
  return messageContacts.flatMap((contact) => {
    const original = (contact.course ? courseIds.has(contact.course.id) : courseIds.size > 0) ? seed[contact.id] : undefined;
    const messages = [...(original?.messages ?? []), ...(outbox[contact.id] ?? [])];
    const last = messages.at(-1);
    return last ? [{ contact, messages, last, unread: Boolean(original?.unread && !read[contact.id]) }] : [];
  }).sort((a, b) => b.last.at - a.last.at);
}

export const messageTime = (at: number) => new Date(at).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });

export function conversationTime(at: number) {
  const date = new Date(at);
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate());
  const today = new Date(demoNow.getFullYear(), demoNow.getMonth(), demoNow.getDate());
  if (day.getTime() === today.getTime()) return messageTime(at);
  const lastWeek = new Date(today);
  lastWeek.setDate(lastWeek.getDate() - 6);
  return day >= lastWeek && day < today ? date.toLocaleDateString('en-US', { weekday: 'short' }) : formatMonthDay(date);
}

