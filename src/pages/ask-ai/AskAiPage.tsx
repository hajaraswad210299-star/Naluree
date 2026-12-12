import { useEffect, useRef, useState, type FormEvent, type ReactNode } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon, useToast } from '../../components/ui';
import { assignments } from '../../data/assignments';
import {
  aiSuggestions, askAiCourses, askAiDay, askAiLimit, askAiSeedUsage, askAiUsed, chatGroup,
  sqlId, studyChats, tableauId, writingId, type StudyChat,
} from '../../data/askAi';
import { demoNow } from '../../data/dashboard';
import { progressQuizSeed } from '../../data/progress';
import { quizzes, seedResults } from '../../data/quizzes';
import type { IconName } from '../../lib/assets';
import { deleteAttachment, saveAttachment } from '../../lib/attachments';
import { formatShortDate } from '../../lib/format';
import { enrolledCoursesOf, learningGoalOf, lessonKey, progressActions, savedCoursesOf, settingsOf, useProgressState } from '../../lib/progressStore';
import { StudyExchangeView } from './StudyExchange';
import { answerStudyQuestion } from './studyAnswers';
import './ask-ai.css';

type Suggestion = { prompt: string; detail: string; icon: IconName; tone: string; course?: string };
const critique = assignments.find(({ id }) => id === 'dashboard-critique');
const sqlPractice = assignments.find(({ id }) => id === 'sql-practice-2');
const demoTomorrow = new Date(demoNow.getFullYear(), demoNow.getMonth(), demoNow.getDate() + 1);
const sqlDue = sqlPractice && new Date(sqlPractice.due);
const studySuggestions: Suggestion[] = [
  { prompt: aiSuggestions.summary, detail: 'Data Visualization · Lesson 19', icon: 'askSummarize', tone: 'cyan', course: tableauId },
  { prompt: aiSuggestions.quiz, detail: 'Data Visualization · Lesson 16', icon: 'askPractice', tone: 'cyan', course: tableauId },
  { prompt: aiSuggestions.critique, detail: critique ? `Due ${formatShortDate(new Date(critique.due))} · ${critique.points} points` : 'Data Visualization', icon: 'askPlan', tone: 'orange', course: tableauId },
  { prompt: aiSuggestions.cte, detail: sqlDue ? `SQL for Analysts · due ${sqlDue.toDateString() === demoTomorrow.toDateString() ? 'tomorrow' : formatShortDate(sqlDue)}` : 'SQL for Analysts', icon: 'askExplain', tone: 'violet', course: sqlId },
];
const discoverySuggestions: Suggestion[] = [
  { prompt: aiSuggestions.recommend, detail: 'Based on Data and Design', icon: 'askRecommend', tone: 'cyan' },
  { prompt: aiSuggestions.compare, detail: 'Explore two learning paths', icon: 'askCompare', tone: 'cyan' },
  { prompt: aiSuggestions.certificates, detail: 'Earned at 100% of a course', icon: 'askCertificate', tone: 'orange' },
  { prompt: aiSuggestions.weekly, detail: 'Fits your weekly goal', icon: 'askWeekly', tone: 'violet' },
];
const groups = ['Today', 'This week', 'Earlier'];
const languageCourseSuggestions: Suggestion[] = [
  { prompt: 'Give me a plain-language checklist for my memo', detail: 'Business Writing · Memo rewrite', icon: 'askExplain', tone: 'violet', course: writingId },
  { prompt: 'What are my upcoming deadlines?', detail: 'See the next assignments in this course', icon: 'askPlan', tone: 'orange' },
];

function CourseDot({ id }: { id?: string }) {
  const course = id ? askAiCourses[id] : undefined;
  return course ? <Icon name={course.dot} size={8} /> : null;
}

function SuggestionGrid({ items, disabled, onSelect }: { items: Suggestion[]; disabled: boolean; onSelect: (prompt: string, course?: string) => void }) {
  return <div className="ask-suggestions">{items.map((item) => (
    <button type="button" className="ask-suggestion" key={item.prompt} disabled={disabled} onClick={() => onSelect(item.prompt, item.course)}>
      <span className={`ask-suggestion-icon ask-tone--${item.tone}`}><Icon name={item.icon} size={16} /></span>
      <span className="ask-suggestion-text">
        <span className="t-label">{item.prompt}</span>
        <span className="t-body-sm c-tertiary">{item.detail}</span>
      </span>
    </button>
  ))}</div>;
}

function ChatHistory({ chats, active, left, labelOf, onSelect }: {
  chats: StudyChat[]; active?: string; left: number; labelOf: (id?: string) => string; onSelect: (id: string) => void;
}) {
  const [query, setQuery] = useState('');
  const term = query.trim().toLowerCase();
  const matches = chats.filter(({ title, courseId, exchanges }) =>
    [title, labelOf(courseId), ...exchanges.map(({ question }) => question)].some((value) => value.toLowerCase().includes(term)));
  return (
    <aside className="ask-history" aria-label="Chat history">
      <div className="ask-history-search">
        <label className="search-field">
          <Icon name="searchInput" />
          <input type="search" aria-label="Search chats" placeholder="Search chats" value={query}
            onChange={(event) => setQuery(event.target.value)} onKeyDown={(event) => { if (event.key === 'Escape') setQuery(''); }} />
        </label>
      </div>
      <div className="ask-history-list">
        {!matches.length && <p className="t-body-sm c-tertiary ask-history-empty">{term ? 'No chats match your search' : 'Your chats show up here'}</p>}
        {groups.map((group) => {
          const items = matches.filter(({ at }) => chatGroup(at) === group);
          if (!items.length) return null;
          return <section className="ask-history-group" key={group}>
            <h2 className="t-caption c-tertiary">{group}</h2>
            {items.map((chat) => (
              <button type="button" className={`ask-history-row${chat.id === active ? ' is-active' : ''}`} key={chat.id}
                aria-current={chat.id === active ? 'true' : undefined} onClick={() => onSelect(chat.id)}>
                <CourseDot id={chat.courseId} />
                <span className="ask-history-text">
                  <span className="t-label">{chat.title}</span>
                  <span className="t-caption c-tertiary">{labelOf(chat.courseId)}</span>
                </span>
              </button>
            ))}
          </section>;
        })}
      </div>
      <div className="ask-quota">
        <div className="ask-quota-label t-label-sm"><span className="c-secondary">Questions today</span><span>{left} of {askAiLimit} left</span></div>
        <progress value={left} max={askAiLimit} aria-label="Questions remaining today" />
        <p className="t-caption c-tertiary">Resets at midnight (WIB)</p>
      </div>
    </aside>
  );
}

function Welcome({ icon, title, detail, children, limited }: {
  icon: IconName; title: string; detail: string; children: ReactNode; limited?: boolean;
}) {
  return <div className={`ask-welcome${limited ? ' ask-welcome--limited' : ''}`}>
    <div className="ask-welcome-intro">
      <span className="ask-welcome-icon"><Icon name={icon} size={28} /></span>
      <h2 className="t-h3">{title}</h2>
      <p className="t-body c-secondary">{detail}</p>
    </div>
    {children}
  </div>;
}

export function AskAiPage() {
  const progress = useProgressState();
  const courses = enrolledCoursesOf(progress);
  const saved = savedCoursesOf(progress);
  const goal = learningGoalOf(progress);
  const { displayName } = settingsOf(progress).profile;
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [day, setDay] = useState(askAiDay);
  const [draft, setDraft] = useState('');
  const [attachment, setAttachment] = useState<File>();
  const [sending, setSending] = useState(false);
  const inFlight = useRef(false);
  const filePicker = useRef<HTMLInputElement>(null);
  const body = useRef<HTMLDivElement>(null);
  const input = useRef<HTMLTextAreaElement>(null);
  const lastChat = useRef<string | undefined>(undefined);

  const enrolled = new Set(courses.map(({ id }) => id));
  const knownCourses = [...courses, ...saved];
  const chats = studyChats(progress.askAi, enrolled);
  const chat = chats.find(({ id }) => id === params.get('chat'));
  const requestedScope = params.get('course');
  const scope = chat?.courseId ?? knownCourses.find(({ id }) => id === requestedScope)?.id;
  const seedUsage = courses.length ? askAiSeedUsage : 0;
  const left = Math.max(0, askAiLimit - askAiUsed(progress.askAi, day, seedUsage));
  const limited = left === 0;
  const labelOf = (id?: string) => id ? askAiCourses[id]?.label ?? knownCourses.find((course) => course.id === id)?.title ?? 'Course chat' : 'All my courses';
  const scopeIds = [tableauId, sqlId, writingId].filter((id) => enrolled.has(id));
  if (scope && !scopeIds.includes(scope)) scopeIds.push(scope);
  const courseCount = courses.length;
  const courseLabel = `${courseCount} ${courseCount === 1 ? 'course' : 'courses'}`;
  const practice = chat?.exchanges.some(({ answer }) => answer.kind === 'quiz');
  const suggestions = scope
    ? [...studySuggestions, ...languageCourseSuggestions].filter((item) => !item.course || item.course === scope)
    : courseCount ? studySuggestions.filter((item) => !item.course || enrolled.has(item.course)) : discoverySuggestions;
  const latestExchange = chat?.exchanges.at(-1)?.id;

  useEffect(() => {
    progressActions.initializeAskAiQuota(day, seedUsage);
  }, [day, seedUsage]);

  useEffect(() => {
    const refresh = () => setDay(askAiDay());
    const timer = window.setInterval(refresh, 30_000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, []);

  useEffect(() => {
    if (!body.current) return;
    const sameChat = lastChat.current === chat?.id;
    body.current.scrollTop = sameChat ? body.current.scrollHeight : 0;
    lastChat.current = chat?.id;
  }, [chat?.id, latestExchange]);

  function selectChat(next: Record<string, string>) {
    if (inFlight.current) return;
    setDraft('');
    setAttachment(undefined);
    setParams(next);
    if (body.current) body.current.scrollTop = 0;
  }

  async function send(raw: string, course = scope, file?: File) {
    const question = raw.trim();
    const today = askAiDay();
    if (!question || inFlight.current || askAiUsed(progress.askAi, today, seedUsage) >= askAiLimit) return;
    inFlight.current = true;
    setSending(true);
    setDay(today);
    const id = crypto.randomUUID();
    let savedFile = false;
    try {
      const plain = file && (file.type.startsWith('text/') || /\.(txt|md|csv|json)$/i.test(file.name));
      const attachmentText = plain ? await file.slice(0, 24_000).text() : undefined;
      if (file) {
        await saveAttachment('ask-ai', id, file);
        savedFile = true;
      }
      const quizScores = [
        ...progressQuizSeed,
        ...quizzes.flatMap((quiz) => {
          const key = lessonKey(quiz.courseId, quiz.lesson);
          const result = progress.quizResults[key]?.at(-1) ?? seedResults[key];
          return result ? [{ key, score: result.score, at: result.submittedAt }] : [];
        }),
      ].filter(({ key, at: submittedAt }) => enrolled.has(key.split('/')[0]) && submittedAt >= demoNow.getTime() - 7 * 86_400_000);
      const quizAverage = quizScores.length ? Math.round(quizScores.reduce((sum, { score }) => sum + score, 0) / quizScores.length) : undefined;
      const result = answerStudyQuestion({
        question, scope: course, courses, saved, assignmentState: progress.assignments,
        dailyGoal: goal.dailyMinutes, weeklyGoal: goal.weeklyMinutes, quizAverage,
        previous: chat?.exchanges.at(-1)?.answer, attachmentName: file?.name, attachmentText,
      });
      const at = Math.max(demoNow.getTime(), chats[0]?.at ?? 0) + 1;
      const nextChat = chat ? { ...chat, at } : {
        id: crypto.randomUUID(), title: result.title ?? question.slice(0, 92), crumb: result.crumb,
        courseId: result.courseId ?? course, at, exchanges: [],
      };
      const sent = progressActions.sendStudyQuestion(nextChat, { id, question, answer: result.answer, attachment: file?.name }, today, seedUsage);
      if (!sent) {
        if (savedFile) await deleteAttachment('ask-ai', id);
        return;
      }
      setDraft('');
      setAttachment(undefined);
      if (!chat) setParams({ chat: nextChat.id });
    } catch {
      if (savedFile) await deleteAttachment('ask-ai', id).catch(() => {});
      toast('Could not save your question. Try again.');
    } finally {
      inFlight.current = false;
      setSending(false);
    }
  }

  function submit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void send(draft, scope, attachment);
  }

  return (
    <PageFrame topBar={<TopBar crumbs={[{ label: 'Ask AI', to: '/ask-ai' }, { label: chat?.crumb ?? chat?.title ?? 'New chat' }]} />}>
      <div className="ask-page">
        <header className="ask-heading">
          <div><h1 className="t-h3">Ask AI</h1><p className="t-body-sm c-secondary">{courseCount ? `Your study assistant for your ${courseLabel}` : 'Your study assistant'}</p></div>
          <button type="button" className="btn btn--primary t-button" disabled={sending} onClick={() => selectChat({})}><Icon name="askNew" size={16} />New chat</button>
        </header>
        <div className={`ask-layout${practice ? ' ask-layout--practice' : ''}`}>
          <ChatHistory chats={chats} active={chat?.id} left={left} labelOf={labelOf} onSelect={(id) => selectChat({ chat: id })} />
          <section className="ask-main" aria-label={chat?.title ?? 'New chat'}>
            <div className="ask-body" ref={body} role={chat ? 'log' : undefined} aria-live={chat ? 'polite' : undefined}>
              {chat ? <div className="ask-conversation">{chat.exchanges.map((exchange) => (
                <StudyExchangeView key={exchange.id} chat={chat} exchange={exchange} disabled={limited || sending}
                  onAction={(action) => { if (action.prompt) void send(action.prompt, scope, attachment); }} />
              ))}</div> : limited ? (
                <Welcome icon="askLimit" limited title={`You've used all ${askAiLimit} questions for today`}
                  detail="Your chats are still here. New questions open again at midnight (WIB).">
                  <div className="ask-limit-links">
                    <Link className="btn t-button" to="/discussions"><Icon name="askDiscussion" size={16} />Ask in Discussions</Link>
                    <Link className="btn t-button" to="/messages"><Icon name="askMessage" size={16} />Message an instructor</Link>
                  </div>
                  <SuggestionGrid items={suggestions} disabled onSelect={() => {}} />
                </Welcome>
              ) : (
                <Welcome icon="askHero" title={courseCount ? `Hi ${displayName}, what are we studying today?` : `Hi ${displayName}, what do you want to learn?`}
                  detail={courseCount ? `I know your ${courseLabel}, lessons, quizzes and deadlines.` : 'Join a course and I can help with its lessons. Until then, ask me anything about Naluree.'}>
                  {(courseCount > 0 || scope) && <div className="ask-scopes" aria-label="Course scope">
                    <button type="button" className="ask-pill t-label-sm" aria-pressed={!scope} onClick={() => setParams({})}>All my courses</button>
                    {scopeIds.map((id) => <button type="button" className="ask-pill t-label-sm" aria-pressed={id === scope} key={id}
                      onClick={() => setParams({ course: id })}>{labelOf(id)}</button>)}
                  </div>}
                  <SuggestionGrid items={suggestions.length ? suggestions : discoverySuggestions} disabled={sending} onSelect={(prompt, id) => void send(prompt, id ?? scope, attachment)} />
                </Welcome>
              )}
            </div>
            <form className="ask-composer" onSubmit={submit}>
              {attachment && <div className="ask-attachment"><span className="t-body-sm">{attachment.name}</span><button type="button" aria-label="Remove attachment" onClick={() => setAttachment(undefined)}>×</button></div>}
              <div className={`ask-composer-field${limited ? ' is-limited' : ''}`}>
                <input ref={filePicker} type="file" hidden onChange={(event) => {
                  setAttachment(event.target.files?.[0]);
                  event.target.value = '';
                  input.current?.focus();
                }} />
                <button className="ask-attach" type="button" title="Attach a file" aria-label="Attach a file" disabled={limited || sending} onClick={() => filePicker.current?.click()}><Icon name="msgAttach" size={16} /></button>
                <textarea ref={input} rows={1} maxLength={3000} aria-label="Ask AI a question"
                  placeholder={limited ? 'Daily limit reached · back at midnight' : 'Ask about any lesson, quiz or assignment…'} value={draft} disabled={limited || sending}
                  onChange={(event) => setDraft(event.target.value)} onKeyDown={(event) => {
                    if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) { event.preventDefault(); event.currentTarget.form?.requestSubmit(); }
                  }} />
                <button className="btn btn--primary t-button ask-send" type="submit" disabled={limited || sending || !draft.trim()}>
                  <Icon name={limited ? 'askSendDisabled' : 'msgSend'} size={16} />Ask
                </button>
              </div>
              <p className="t-caption c-tertiary" aria-live="polite">{limited
                ? `Ask AI gives you ${askAiLimit} questions a day. Practice quizzes and reading past chats don't count.`
                : `Ask AI can make mistakes, so check answers against the lesson. Each question uses 1 of your ${left} left today.`}</p>
            </form>
          </section>
        </div>
      </div>
    </PageFrame>
  );
}
