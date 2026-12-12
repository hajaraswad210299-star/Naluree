import { useSyncExternalStore } from 'react';
import { getCourseDetail, type CourseDetail } from '../data/courseDetail';
import type { QuizAttempt, QuizResult } from '../data/quizzes';
import { assignments, type AssignmentState } from '../data/assignments';
import type { ChatMessage } from '../data/messages';
import { askAiLimit, askAiUsed, type AskAiState, type StudyChat, type StudyExchange } from '../data/askAi';
import { defaultDiscussionFollows, defaultDiscussionVotes, you, type DiscussionState, type NewDiscussion } from '../data/discussions';
import { enrolledCourses, savedCourses, weeklyGoal, type EnrolledCourse, type SavedCourse } from '../data/courses';
import { demoNow, thisWeek } from '../data/dashboard';
import { defaultOnboarding, setupChecklistTitles, type OnboardingState } from '../data/onboarding';
import { billingPurchases, defaultSettings, refundDeadline, type BillingPurchase, type NotificationChannel, type NotificationId, type SettingsPreferences } from '../data/settings';
import { catalogEnrollment, findCatalogCourse } from '../data/catalog';
import { catalogPromo, checkoutAmount, orderStatus, paymentName, paymentWindow, type CatalogOrder, type CheckoutContact, type PaymentOption } from '../data/catalogCheckout';

/**
 * Client-side learning progress, kept in localStorage until there is a backend:
 * lessons finished beyond the mock data, notes, and where each video was left off.
 */
const KEY = 'naluree.progress';

export type LessonNote = { id: string; at: number; text: string };
export type LearningGoal = { weeklyMinutes: number; dailyMinutes: number; reminder: boolean };
type LessonActivity = { courseId: string; minutes: number; at: number };
type CourseReview = { rating: number; text: string; postedAt: number };

type State = {
  completed: Record<string, number>; // courseId → lessons finished
  positions: Record<string, number>; // `${courseId}/${lesson}` → seconds
  notes: Record<string, LessonNote[]>; // `${courseId}/${lesson}` → notes
  /** Attempt in progress per quiz; null means it was submitted (do not fall back to the seed). */
  quizAttempts: Record<string, QuizAttempt | null>;
  /** Every submitted attempt per quiz, oldest first. */
  quizResults: Record<string, QuizResult[]>;
  /** Assignment drafts and submissions made in this browser, by assignment id. */
  assignments: Record<string, AssignmentState>;
  enrollment?: string[];
  savedCourseIds?: string[];
  learningGoal?: LearningGoal;
  publicCertificates: Record<string, boolean>;
  lessonActivity: Record<string, LessonActivity>;
  courseReviews: Record<string, CourseReview>;
  messageOutbox: Record<string, ChatMessage[]>;
  readConversations: Record<string, boolean>;
  discussions: DiscussionState;
  askAi: AskAiState;
  settings?: SettingsPreferences;
  catalog?: { orders: CatalogOrder[]; savedAt: Record<string, number> };
  onboarding?: OnboardingState;
};

const empty: State = {
  completed: {}, positions: {}, notes: {}, quizAttempts: {}, quizResults: {}, assignments: {}, lessonActivity: {}, publicCertificates: {}, courseReviews: {},
  messageOutbox: {}, readConversations: {},
  discussions: { posts: [], replies: {}, votes: {}, follows: {}, seen: {} },
  askAi: { chats: [] },
};

const defaultGoal: LearningGoal = { weeklyMinutes: weeklyGoal.minutesGoal, dailyMinutes: thisWeek.dailyTargetMinutes, reminder: true };
export const learningGoalOf = (s: State) => s.learningGoal ?? defaultGoal;
export const settingsOf = (s: State) => s.settings ?? defaultSettings;
export const onboardingOf = (s: State) => s.onboarding ?? defaultOnboarding;

function load(): State {
  try {
    return { ...empty, ...JSON.parse(localStorage.getItem(KEY) ?? '{}') };
  } catch {
    return empty;
  }
}

let state = load();
export const getSettingsSnapshot = () => settingsOf(state);
const listeners = new Set<() => void>();

function update(fn: (s: State) => State) {
  const next = fn(state);
  localStorage.setItem(KEY, JSON.stringify(next));
  state = next;
  listeners.forEach((l) => l());
}

const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => listeners.delete(l);
};

export function useProgressState() {
  return useSyncExternalStore(subscribe, () => state);
}

export const lessonKey = (courseId: string, lesson: number) => `${courseId}/${lesson}`;

export function enrolledCoursesOf(s: State): EnrolledCourse[] {
  if (!s.enrollment) return enrolledCourses;
  return s.enrollment.flatMap((id) => {
    const entry = [...catalogOf(s).orders].reverse().find((order) => order.courseId === id && (order.status === 'paid' || order.status === 'free') && !settingsOf(s).billing.refunds[order.id]);
    const catalogCourse = entry && findCatalogCourse(id);
    if (catalogCourse && entry) return [catalogEnrollment(catalogCourse, entry.confirmedAt ?? entry.placedAt)];
    const existing = enrolledCourses.find((course) => course.id === id);
    if (existing) return [existing];
    const saved = savedCourses.find((course) => course.id === id);
    const catalog = findCatalogCourse(id);
    return catalog ? [catalogEnrollment(catalog, demoNow.getTime())] : saved ? [courseFromSaved(saved)] : [];
  });
}

export function savedCoursesOf(s: State) {
  if (!s.savedCourseIds) return savedCourses;
  return s.savedCourseIds.flatMap((id): SavedCourse[] => {
    const old = savedCourses.find((course) => course.id === id);
    if (old) return [old];
    const course = findCatalogCourse(id);
    return course ? [{ id, title: course.title, category: course.category, cover: course.cover ?? null, savedAt: new Date(catalogOf(s).savedAt[id] ?? demoNow) }] : [];
  });
}

const emptyCatalog = { orders: [], savedAt: {} };
export const catalogOf = (s: State): NonNullable<State['catalog']> => s.catalog ?? emptyCatalog;

/** Has a paid or free catalog order that was not refunded (setup step 3). */
export const hasCatalogEnrollment = (s: State) =>
  catalogOf(s).orders.some((order) => (order.status === 'paid' || order.status === 'free') && !settingsOf(s).billing.refunds[order.id]);

export type SetupItem = { step: number; title: string; done: boolean };

/** Setup steps 1–5 for the Getting started checklist. */
export function setupChecklistOf(s: State): SetupItem[] {
  const onboarding = onboardingOf(s);
  const done = [true, onboarding.interests.length > 0, hasCatalogEnrollment(s), !!onboarding.liveJoinedAt, !!s.learningGoal];
  return setupChecklistTitles.map((title, i) => ({ step: i + 1, title, done: done[i] }));
}

/** Getting started replaces the dashboard after onboarding until all 5 setup steps are done. */
export const isGettingStarted = (s: State) => !!onboardingOf(s).completedAt && setupChecklistOf(s).some((item) => !item.done);

export function billingPurchasesOf(s: State): BillingPurchase[] {
  if (settingsOf(s).security.deleted) return [];
  return [...catalogOf(s).orders.filter(({ status }) => status === 'paid').map((order): BillingPurchase => ({
    id: order.id, courseId: order.courseId, date: new Date(order.confirmedAt ?? order.placedAt), amount: order.price - order.discount,
    originalPrice: order.price, promo: order.promo, method: paymentName(order.method), methodDetail: paymentName(order.method), buyer: order.contact,
  })), ...billingPurchases].sort((a, b) => b.date.getTime() - a.date.getTime());
}

function enrollCatalog(s: State, courseId: string) {
  return {
    enrollment: [...new Set([courseId, ...enrolledCoursesOf(s).map(({ id }) => id)])],
    savedCourseIds: savedCoursesOf(s).map(({ id }) => id).filter((id) => id !== courseId),
  };
}

function recordLesson(s: State, detail: CourseDetail, lesson: number, minutes: number): State {
  if (isLessonDone(detail, s, lesson)) return s;
  const { id } = detail.course;
  const lessonActivity = { ...s.lessonActivity, [lessonKey(id, lesson)]: { courseId: id, minutes, at: demoNow.getTime() } };
  let done = detail.completedLessons;
  const total = detail.sections.reduce((count, section) => count + section.lessons.length, 0);
  while (done < total && lessonActivity[lessonKey(id, done + 1)]) done++;
  return { ...s, lessonActivity, completed: { ...s.completed, [id]: done } };
}

function courseFromSaved(course: SavedCourse): EnrolledCourse {
  return { ...course, cover: course.cover ?? '', instructor: 'Naluree Academy', lessons: 12, progress: 0, lastOpened: demoNow };
}

export const progressActions = {
  updateOnboarding(change: Partial<OnboardingState>) {
    update((s) => ({ ...s, onboarding: { ...onboardingOf(s), ...change } }));
  },
  saveCatalogCourse(id: string) {
    if (!findCatalogCourse(id) || savedCoursesOf(state).some((course) => course.id === id)) return;
    update((s) => ({
      ...s, savedCourseIds: [id, ...savedCoursesOf(s).map((course) => course.id)],
      catalog: { ...catalogOf(s), savedAt: { ...catalogOf(s).savedAt, [id]: demoNow.getTime() } },
    }));
  },
  placeCatalogOrder(courseId: string, method: PaymentOption, contact: CheckoutContact, usePromo: boolean) {
    const course = findCatalogCourse(courseId);
    if (!course || settingsOf(state).security.deleted || (course.price === 0) !== (method.kind === 'free')) return;
    const catalog = catalogOf(state);
    const existing = [...catalog.orders].reverse().find((item) => item.courseId === courseId &&
      (item.status === 'paid' || item.status === 'free') && !settingsOf(state).billing.refunds[item.id]);
    if (existing) {
      if (!enrolledCoursesOf(state).some(({ id }) => id === courseId)) update((s) => ({ ...s, ...enrollCatalog(s, courseId) }));
      return existing;
    }
    if (enrolledCoursesOf(state).some(({ id }) => id === courseId)) return;
    const { price, discount } = checkoutAmount(course.price, usePromo);
    const placedAt = demoNow.getTime() + (68 + catalog.orders.length * 6) * 60_000;
    const confirmedAt = method.kind === 'free' ? demoNow.getTime() : method.kind === 'card' ? placedAt + 4 * 60_000 : undefined;
    const status = method.kind === 'free' ? 'free' : confirmedAt ? 'paid' : 'pending';
    const order: CatalogOrder = {
      id: `NL-20261023-${String(142 + catalog.orders.length).padStart(4, '0')}`,
      courseId, method, contact, price, discount, placedAt, confirmedAt, status,
      promo: discount ? catalogPromo.code : undefined, endsAt: Date.now() + paymentWindow,
    };
    update((s) => ({
      ...s,
      ...(status !== 'pending' ? enrollCatalog(s, courseId) : {}),
      catalog: { ...catalog, orders: [...catalog.orders.map((item) =>
        item.courseId === courseId && item.status === 'pending' ? { ...item, status: 'canceled' as const } : item), order] },
    }));
    return order;
  },
  confirmCatalogPayment(id: string) {
    const catalog = catalogOf(state);
    const order = catalog.orders.find((item) => item.id === id);
    if (!order) return false;
    if (order.status === 'paid') return !settingsOf(state).billing.refunds[id];
    if (orderStatus(order) !== 'pending') return false;
    update((s) => ({
      ...s, ...enrollCatalog(s, order.courseId),
      catalog: { ...catalog, orders: catalog.orders.map((item) =>
        item.id === id ? { ...item, status: 'paid', confirmedAt: item.placedAt + 4 * 60_000 } : item) },
    }));
    return true;
  },
  updateSettings(change: (settings: SettingsPreferences) => SettingsPreferences) {
    update((s) => ({ ...s, settings: change(settingsOf(s)) }));
  },
  setNotification(id: NotificationId, channel: NotificationChannel, enabled: boolean) {
    progressActions.updateSettings((settings) => ({
      ...settings, notifications: { ...settings.notifications, [id]: { ...settings.notifications[id], [channel]: enabled } },
    }));
  },
  setCertificatePages(ids: string[], enabled: boolean) {
    update((s) => ({
      ...s, publicCertificates: { ...s.publicCertificates, ...Object.fromEntries(ids.map((id) => [id, enabled])) },
    }));
  },
  removeDemoAccount() {
    update(() => ({
      ...empty, enrollment: [], savedCourseIds: [],
      settings: { ...defaultSettings, security: { ...defaultSettings.security, deleted: true }, billing: { methods: [], refunds: {} } },
    }));
    for (const area of ['messages', 'discussions', 'ask-ai']) indexedDB.deleteDatabase(`naluree.${area}`);
    localStorage.removeItem('naluree.calendar.hidden');
  },
  restoreDemoAccount() {
    update(() => empty);
  },
  requestCourseRefund(id: string, reason: string, notes: string) {
    const purchase = billingPurchasesOf(state).find((item) => item.id === id);
    if (!purchase || refundDeadline(purchase.date) < demoNow || settingsOf(state).billing.refunds[id]) return false;
    const { courseId } = purchase;
    update((s) => {
      const settings = settingsOf(s);
      const assignmentIds = new Set(assignments.filter((item) => item.courseId === courseId).map((item) => item.id));
      const withoutCourse = <T,>(records: Record<string, T>) =>
        Object.fromEntries(Object.entries(records).filter(([key]) => key !== courseId && !key.startsWith(`${courseId}/`)));
      return {
        ...s,
        enrollment: enrolledCoursesOf(s).filter((course) => course.id !== courseId).map((course) => course.id),
        completed: withoutCourse(s.completed), positions: withoutCourse(s.positions), notes: withoutCourse(s.notes),
        quizAttempts: withoutCourse(s.quizAttempts), quizResults: withoutCourse(s.quizResults), lessonActivity: withoutCourse(s.lessonActivity),
        assignments: Object.fromEntries(Object.entries(s.assignments).filter(([id]) => !assignmentIds.has(id))),
        settings: { ...settings, billing: { ...settings.billing, refunds: { ...settings.billing.refunds, [id]: { reason, notes, requestedAt: demoNow.getTime() } } } },
      };
    });
    return true;
  },
  initializeAskAiQuota(day: string, used: number) {
    if (state.askAi.quota) return;
    update((s) => ({ ...s, askAi: { ...s.askAi, quota: { day, used } } }));
  },
  sendStudyQuestion(chat: StudyChat, exchange: StudyExchange, day: string, defaultUsed: number) {
    const used = askAiUsed(state.askAi, day, defaultUsed);
    if (used >= askAiLimit) return false;
    update((s) => {
      const current = s.askAi.chats.find(({ id }) => id === chat.id) ?? chat;
      const next = { ...current, at: chat.at, exchanges: [...current.exchanges, exchange] };
      return { ...s, askAi: { quota: { day, used: used + 1 }, chats: [next, ...s.askAi.chats.filter(({ id }) => id !== chat.id)] } };
    });
    return true;
  },
  updateStudyExchange(chat: StudyChat, exchangeId: string, change: (exchange: StudyExchange) => StudyExchange) {
    update((s) => {
      const current = s.askAi.chats.find(({ id }) => id === chat.id) ?? chat;
      const next = { ...current, exchanges: current.exchanges.map((exchange) => exchange.id === exchangeId ? change(exchange) : exchange) };
      return { ...s, askAi: { ...s.askAi, chats: [next, ...s.askAi.chats.filter(({ id }) => id !== chat.id)] } };
    });
  },
  startDiscussion(post: NewDiscussion, follow: boolean) {
    update((s) => ({
      ...s,
      discussions: {
        ...s.discussions,
        posts: [{ ...post, person: you, score: 0, at: demoNow.getTime() + 1, following: 0 }, ...s.discussions.posts],
        follows: { ...s.discussions.follows, [post.id]: follow },
      },
    }));
  },
  addDiscussionReply(threadId: string, body: string, replyTo?: string) {
    update((s) => {
      const replies = s.discussions.replies[threadId] ?? [];
      const at = Math.max(demoNow.getTime(), replies.at(-1)?.at ?? 0) + 1;
      const reply = { id: crypto.randomUUID(), body, replyTo, person: you, score: 0, at };
      return { ...s, discussions: { ...s.discussions, replies: { ...s.discussions.replies, [threadId]: [...replies, reply] } } };
    });
  },
  toggleDiscussionVote(id: string) {
    update((s) => ({
      ...s, discussions: { ...s.discussions, votes: { ...s.discussions.votes, [id]: !(s.discussions.votes[id] ?? defaultDiscussionVotes[id]) } },
    }));
  },
  toggleDiscussionFollow(id: string) {
    update((s) => ({
      ...s, discussions: { ...s.discussions, follows: { ...s.discussions.follows, [id]: !(s.discussions.follows[id] ?? defaultDiscussionFollows[id]) } },
    }));
  },
  markDiscussionSeen(id: string) {
    if (state.discussions.seen[id]) return;
    update((s) => ({ ...s, discussions: { ...s.discussions, seen: { ...s.discussions.seen, [id]: true } } }));
  },
  completeLesson(courseId: string, lesson: number, minutes = 0) {
    const detail = getCourseDetail(courseId, enrolledCoursesOf(state));
    if (!detail || !detail.sections.some(({ lessons }) => lessons.some(({ number }) => number === lesson))) return false;
    const current = withProgress(detail, state);
    if (isLessonDone(current, state, lesson)) return false;
    update((s) => recordLesson(s, current, lesson, minutes));
    return true;
  },
  saveCourseReview(courseId: string, rating: number, text: string) {
    const detail = getCourseDetail(courseId, enrolledCoursesOf(state));
    if (!detail || withProgress(detail, state).course.progress < 100 || !Number.isInteger(rating) || rating < 1 || rating > 5) return false;
    update((s) => ({
      ...s, courseReviews: { ...s.courseReviews, [courseId]: { rating, text: text.trim().slice(0, 1000), postedAt: demoNow.getTime() } },
    }));
    return true;
  },
  saveLearningGoal(goal: LearningGoal) {
    update((s) => ({ ...s, learningGoal: goal }));
  },
  setCertificatePublic(id: string, enabled: boolean) {
    update((s) => ({ ...s, publicCertificates: { ...s.publicCertificates, [id]: enabled } }));
  },
  leaveCourse(id: string) {
    update((s) => ({ ...s, enrollment: enrolledCoursesOf(s).filter((c) => c.id !== id).map((c) => c.id) }));
  },
  enrollSavedCourse(id: string) {
    update((s) => ({
      ...s,
      enrollment: [...new Set([id, ...enrolledCoursesOf(s).map((c) => c.id)])],
      savedCourseIds: savedCoursesOf(s).filter((c) => c.id !== id).map((c) => c.id),
    }));
  },
  removeSavedCourse(id: string) {
    update((s) => ({ ...s, savedCourseIds: savedCoursesOf(s).filter((c) => c.id !== id).map((c) => c.id) }));
  },
  savePosition(courseId: string, lesson: number, seconds: number) {
    update((s) => ({ ...s, positions: { ...s.positions, [lessonKey(courseId, lesson)]: seconds } }));
  },
  saveAttempt(key: string, attempt: QuizAttempt | null) {
    update((s) => ({ ...s, quizAttempts: { ...s.quizAttempts, [key]: attempt } }));
  },
  addResult(key: string, result: QuizResult, previous: QuizResult[]) {
    update((s) => ({
      ...s,
      quizAttempts: { ...s.quizAttempts, [key]: null },
      quizResults: { ...s.quizResults, [key]: [...(s.quizResults[key] ?? previous), result] },
    }));
  },
  saveAssignment(id: string, a: AssignmentState) {
    const finalProject = assignments.find((item) => item.id === id && item.lesson === item.totalLessons);
    update((s) => {
      const next = { ...s, assignments: { ...s.assignments, [id]: a } };
      if (!finalProject) return next;
      const { courseId, lesson } = finalProject;
      const detail = getCourseDetail(courseId, enrolledCoursesOf(s));
      if (a.status === 'submitted' && detail) return recordLesson(next, withProgress(detail, s), lesson, 0);
      if (a.status !== 'draft' || s.assignments[id]?.status !== 'submitted') return next;
      const lessonActivity = { ...s.lessonActivity };
      delete lessonActivity[lessonKey(courseId, lesson)];
      return { ...next, lessonActivity, completed: { ...s.completed, [courseId]: Math.min(s.completed[courseId] ?? 0, lesson - 1) } };
    });
  },
  markConversationRead(contactId: string) {
    update((s) => ({ ...s, readConversations: { ...s.readConversations, [contactId]: true } }));
  },
  sendMessage(contactId: string, message: Omit<ChatMessage, 'at' | 'sender'>) {
    update((s) => {
      const latest = Math.max(demoNow.getTime() - 1, ...Object.values(s.messageOutbox).map((messages) => messages.at(-1)?.at ?? 0));
      const sent: ChatMessage = { ...message, at: latest + 1, sender: 'me' };
      return { ...s, messageOutbox: { ...s.messageOutbox, [contactId]: [...(s.messageOutbox[contactId] ?? []), sent] } };
    });
  },
  setNotes(courseId: string, lesson: number, notes: LessonNote[]) {
    const k = lessonKey(courseId, lesson);
    update((s) => ({ ...s, notes: { ...s.notes, [k]: [...notes].sort((a, b) => a.at - b.at) } }));
  },
};

/** Applies lessons finished in this browser on top of the mock data. */
export function withProgress(detail: CourseDetail, s: State): CourseDetail {
  const total = detail.sections.reduce((n, sec) => n + sec.lessons.length, 0);
  const done = Math.min(Math.max(detail.completedLessons, s.completed[detail.course.id] ?? 0), total);
  const ahead = detail.sections.reduce((count, section) => count + section.lessons.filter(({ number }) =>
    number > done && s.lessonActivity[lessonKey(detail.course.id, number)]).length, 0);
  if (done === detail.completedLessons && !ahead) return detail;
  return {
    ...detail,
    completedLessons: done,
    ...(done === total ? { timeLeft: 'Finished', pace: 'certificate ready', timeSpent: detail.duration } : {}),
    course: { ...detail.course, progress: done === total ? 100 : Math.min(99, Math.round(((done + ahead) / total) * 100)) },
  };
}

export function isLessonDone(detail: CourseDetail, state: State, lesson: number) {
  return lesson <= detail.completedLessons || Boolean(state.lessonActivity[lessonKey(detail.course.id, lesson)]);
}

export function useCourseProgress(detail: CourseDetail | null) {
  const s = useProgressState();
  return detail ? withProgress(detail, s) : null;
}

export function useEnrolledCourseProgress(id: string, getDetail: (id: string, courses: EnrolledCourse[]) => CourseDetail | null) {
  const state = useProgressState();
  const detail = getDetail(id, enrolledCoursesOf(state));
  return detail ? withProgress(detail, state) : null;
}
