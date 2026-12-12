import { Fragment, useCallback, useEffect, useLayoutEffect, useRef, useState, type FormEvent } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { DropdownField, Icon, Modal, useToast } from '../../components/ui';
import { formatFileSize, getAssignment, type AssignmentDef, type AssignmentState } from '../../data/assignments';
import { conversationTime, inboxConversations, messageContacts, messageTime, supportContact, type ChatMessage, type Contact } from '../../data/messages';
import { formatMonthDay, formatShortDate } from '../../lib/format';
import { images } from '../../lib/assets';
import { enrolledCoursesOf, progressActions, useProgressState } from '../../lib/progressStore';
import { deleteAttachment, downloadAttachment, saveAttachment } from '../../lib/attachments';
import './messages.css';

const byDay = (at: number) => new Date(at).toDateString();
const messagesDay = (at: number) => formatShortDate(new Date(at));
const courseLabel = (contact: Contact) => contact.course?.title ?? 'Naluree Academy';
const textPreview = (message: ChatMessage) => message.text || message.file?.name || (message.assignmentId && getAssignment(message.assignmentId)?.title) || 'Attachment';

function Avatar({ contact, small = false }: { contact: Contact; small?: boolean }) {
  return (
    <span className={`messages-avatar messages-avatar--${contact.tone} ${small ? 'messages-avatar--small' : ''}`} aria-hidden="true">
      {contact.id === 'rina' ? <img src={images.msgRina} alt="" /> : contact.id === 'support' ? <Icon name="msgSupportAvatar" size={small ? 32 : 40} /> : contact.initials}
    </span>
  );
}

function AssignmentReference({ assignment, state, draft, remove }: { assignment: AssignmentDef; state: AssignmentState; draft?: boolean; remove?: () => void }) {
  const status = state.status === 'graded' ? 'graded' : state.status === 'submitted' ? 'awaiting grade' : 'draft';
  const submitted = state.submittedAt ? ` · submitted ${formatMonthDay(new Date(state.submittedAt))}` : '';
  return (
    <div className={`messages-reference ${draft ? 'messages-reference--draft' : ''}`}>
      <span className="messages-reference__icon"><Icon name={draft ? 'msgAssignmentDraft' : 'msgAssignment'} size={draft ? 14 : 16} /></span>
      <Link to={`/assignments/${assignment.id}`} state={{ from: 'assignments' }} className="messages-reference__text">
        <span className={draft ? 't-label-sm' : 't-label'}>{assignment.title}</span>
        <span className="t-caption c-tertiary">{draft ? `Attached from Assignments · ${status}` : `Assignment · Lesson ${assignment.lesson}${submitted}`}</span>
      </Link>
      {remove && <button type="button" className="messages-remove" aria-label="Remove assignment attachment" title="Remove assignment" onClick={remove}><Icon name="msgRemove" size={14} /></button>}
    </div>
  );
}

function groupMessages(messages: ChatMessage[]) {
  const groups: ChatMessage[][] = [];
  for (const message of messages) {
    const previous = groups.at(-1)?.at(-1);
    if (previous && previous.sender === message.sender && previous.at === message.at && !message.assignmentId) groups.at(-1)!.push(message);
    else groups.push([message]);
  }
  return groups;
}

function ThreadHistory({ contact, messages }: { contact: Contact; messages: ChatMessage[] }) {
  const scroll = useRef<HTMLDivElement>(null);
  const assignments = useProgressState().assignments;
  const toast = useToast();
  useLayoutEffect(() => {
    const element = scroll.current;
    if (element) element.scrollTop = element.scrollHeight;
  }, [contact.id, messages.length]);

  return (
    <div ref={scroll} className="messages-history" role="log" aria-label={`Messages with ${contact.name}`} aria-live="polite" tabIndex={0}>
      <div className="messages-history__stack">
        {messages.length === 0 && <p className="messages-list-note t-body-sm c-secondary">Start the conversation with {contact.short}.</p>}
        {groupMessages(messages).map((group, index, all) => {
          const first = group[0];
          const last = group.at(-1)!;
          const previous = all[index - 1]?.at(-1);
          const mine = last.sender === 'me';
          return (
            <Fragment key={first.id}>
              {(!previous || byDay(first.at) !== byDay(previous.at)) && <p className="messages-history__day t-caption c-tertiary">{messagesDay(first.at)}</p>}
              <div className={`messages-group ${mine ? 'messages-group--mine' : ''}`}>
                {!mine && <Avatar contact={contact} small />}
                <div className="messages-group__body">
                  {group.map((message) => {
                    const assignment = message.assignmentId ? getAssignment(message.assignmentId) : null;
                    return (
                      <Fragment key={message.id}>
                        {assignment && <AssignmentReference assignment={assignment} state={assignments[assignment.id] ?? assignment.seed} />}
                        {message.file && <button className="messages-reference messages-file-link" type="button" onClick={() => {
                          void downloadAttachment('messages', message.id, message.file!.name).catch(() => toast('Attachment unavailable'));
                        }}>
                          <span className="messages-reference__icon"><Icon name="msgAttach" /></span>
                          <span className="messages-reference__text">
                            <span className="t-label">{message.file.name}</span>
                            <span className="t-caption c-tertiary">{formatFileSize(Math.max(1, Math.round(message.file.size / 1024)))}</span>
                          </span>
                        </button>}
                        {message.text && <p className="messages-bubble t-body">{message.text}</p>}
                      </Fragment>
                    );
                  })}
                  <p className="messages-group__time t-caption c-tertiary">
                    {last.seen && <Icon name="msgSeen" size={12} />}
                    <time dateTime={new Date(last.at).toISOString()}>{messageTime(last.at)}</time>
                    {last.seen && <span>· Seen</span>}
                  </p>
                </div>
              </div>
            </Fragment>
          );
        })}
      </div>
    </div>
  );
}

function Composer({ contact, assignment, removeAssignment, sent }: { contact: Contact; assignment: AssignmentDef | null; removeAssignment: () => void; sent: () => void }) {
  const [text, setText] = useState('');
  const [file, setFile] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const inFlight = useRef(false);
  const [error, setError] = useState('');
  const input = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const assignmentState = useProgressState().assignments;
  const assignmentId = assignment?.id;
  useEffect(() => { if (assignmentId) input.current?.focus({ preventScroll: true }); }, [assignmentId]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const body = text.trim();
    if (inFlight.current || (!body && !file && !assignment)) return;
    const id = crypto.randomUUID();
    setError('');
    inFlight.current = true;
    setPending(true);
    try {
      if (file) await saveAttachment('messages', id, file);
      try {
        progressActions.sendMessage(contact.id, {
          id, text: body, assignmentId,
          file: file ? { name: file.name, size: file.size } : undefined,
        });
      } catch (error) {
        if (file) void deleteAttachment('messages', id).catch(() => {});
        throw error;
      }
      setText('');
      setFile(null);
      if (input.current) {
        sent();
        input.current.focus({ preventScroll: true });
      }
    } catch {
      setError('The message could not be saved. Try sending it again.');
    } finally {
      inFlight.current = false;
      setPending(false);
    }
  };

  return (
    <form className={`messages-composer${assignment ? ' messages-composer--assignment' : ''}`} onSubmit={submit}>
      {assignment && <AssignmentReference assignment={assignment} state={assignmentState[assignment.id] ?? assignment.seed} draft remove={removeAssignment} />}
      {file && <div className="messages-reference messages-reference--draft">
        <span className="messages-reference__icon"><Icon name="msgAttach" size={14} /></span>
        <span className="messages-reference__text"><span className="t-label-sm">{file.name}</span><span className="t-caption c-tertiary">{formatFileSize(Math.max(1, Math.round(file.size / 1024)))}</span></span>
        <button className="messages-remove" type="button" aria-label="Remove file attachment" onClick={() => setFile(null)}><Icon name="msgRemove" size={14} /></button>
      </div>}
      {error && <p role="alert" className="t-body-sm c-error">{error}</p>}
      <div className="messages-composer__row">
        <input ref={picker} type="file" hidden onChange={(event) => {
          const next = event.currentTarget.files?.[0];
          if (next) setFile(next);
          event.currentTarget.value = '';
        }} />
        <button type="button" className="messages-attach" aria-label="Attach a file" title="Attach a file" disabled={pending} onClick={() => picker.current?.click()}><Icon name="msgAttach" /></button>
        <textarea ref={input} rows={1} value={text} className="messages-composer__text t-body" aria-label={`Write a message to ${contact.short}`}
          placeholder={assignment ? `Ask ${contact.short} about this assignment…` : `Write a message to ${contact.short}…`}
          readOnly={pending} onChange={(event) => setText(event.currentTarget.value)} onKeyDown={(event) => {
            if (event.key === 'Enter' && !event.shiftKey && !event.nativeEvent.isComposing) {
              event.preventDefault();
              event.currentTarget.form?.requestSubmit();
            }
          }} />
        <button className="btn btn--primary t-button" type="submit" disabled={pending || (!text.trim() && !file && !assignment)}><Icon name="msgSend" /> Send</button>
      </div>
    </form>
  );
}

function NewMessage({ contacts, initialContact, close, sent }: { contacts: Contact[]; initialContact: string; close: () => void; sent: (id: string) => void }) {
  const [to, setTo] = useState(initialContact);
  const [body, setBody] = useState('');
  const [error, setError] = useState('');
  const help = (id: string, text: string) => <p id={id} className="messages-form-help t-caption c-tertiary"><Icon name="msgInfo" size={14} /> {text}</p>;

  return (
    <Modal open title={<span className="t-h4">New message</span>} closeIcon="msgModalClose" onClose={close} className="messages-modal" width={560}>
      <form onSubmit={(event) => {
        event.preventDefault();
        if (!contacts.some(({ id }) => id === to) || !body.trim()) return;
        try {
          progressActions.sendMessage(to, { id: crypto.randomUUID(), text: body.trim() });
          sent(to);
        } catch {
          setError('The message could not be saved. Try sending it again.');
        }
      }}>
        <div className="messages-modal__body">
          <p className="t-body c-secondary">Start a private conversation. Only you and the recipient can see it.</p>
          <div className="messages-modal__fields">
            <div className="messages-form-field">
              <label htmlFor="messages-recipient" className="t-label">To</label>
              <DropdownField id="messages-recipient" label="To" value={to} placeholder="Select a recipient"
                describedBy="messages-recipient-help" onChange={setTo} options={contacts.map((contact) => ({
                  value: contact.id,
                  label: contact.course ? `${contact.name} · ${contact.course.title}` : contact.name,
                }))} />
              {help('messages-recipient-help', 'Instructors of your courses, or Naluree Support')}
            </div>
            <div className="messages-form-field">
              <label className="t-label" htmlFor="messages-new-body">Message</label>
              <textarea id="messages-new-body" className="t-body" required placeholder="Write your message…" aria-describedby="messages-body-help" value={body} onChange={(event) => setBody(event.currentTarget.value)} />
              {help('messages-body-help', "Replies show up in Messages, and you'll get a notification")}
            </div>
            {error && <p role="alert" className="t-body-sm c-error">{error}</p>}
          </div>
        </div>
        <footer className="messages-modal__footer">
          <button type="button" className="btn t-button" onClick={close}>Cancel</button>
          <button type="submit" className="btn btn--primary t-button" disabled={!to || !body.trim()}><Icon name="msgSend" /> Send message</button>
        </footer>
      </form>
    </Modal>
  );
}

export function MessagesPage() {
  const state = useProgressState();
  const toast = useToast();
  const [params, setParams] = useSearchParams();
  const [query, setQuery] = useState('');
  const [filter, setFilter] = useState<'all' | 'unread'>('all');
  const [modal, setModal] = useState<string | null>(null);
  const modalTrigger = useRef<HTMLElement | null>(null);
  const courseIds = new Set(enrolledCoursesOf(state).map(({ id }) => id));
  const contacts = messageContacts.filter((contact) => !contact.course || courseIds.has(contact.course.id));
  const conversations = inboxConversations(courseIds, state.messageOutbox, state.readConversations);
  const to = params.get('to')?.trim().toLowerCase();
  const assignmentParam = params.get('assignment');
  const linkedAssignment = assignmentParam ? getAssignment(assignmentParam) : null;
  const addressed = to ? messageContacts.find((contact) => [contact.id, contact.short.toLowerCase(), contact.name.toLowerCase()].includes(to)) : undefined;
  const accepted = addressed && (contacts.includes(addressed) || conversations.some(({ contact }) => contact === addressed));
  const selected = (accepted ? addressed : undefined) ?? conversations.find(({ contact }) => contact.id === 'budi')?.contact ?? conversations[0]?.contact;
  const assignment = linkedAssignment && selected?.course?.id === linkedAssignment.courseId ? linkedAssignment : null;
  const thread = conversations.find(({ contact }) => contact === selected);
  const unread = conversations.filter((conversation) => conversation.unread).length;
  const empty = conversations.length === 0;
  const search = query.trim().toLowerCase();
  const filtered = conversations.filter(({ contact, messages, unread: isUnread }) =>
    (filter === 'all' || isUnread) && (!search || `${contact.name} ${courseLabel(contact)}`.toLowerCase().includes(search) ||
      messages.some((message) => textPreview(message).toLowerCase().includes(search) || (
        message.assignmentId && getAssignment(message.assignmentId)?.title.toLowerCase().includes(search)
      ))));
  const readId = thread?.unread ? selected?.id : undefined;
  useEffect(() => { if (readId) progressActions.markConversationRead(readId); }, [readId]);

  const openModal = (target: string, trigger: HTMLElement) => {
    modalTrigger.current = trigger;
    setModal(target);
  };
  const close = useCallback(() => {
    setModal(null);
    requestAnimationFrame(() => modalTrigger.current?.focus());
  }, []);

  const select = (id: string) => setParams({ to: id });
  const removeAssignment = () => setParams((previous) => {
    const next = new URLSearchParams(previous);
    next.delete('assignment');
    return next;
  }, { replace: true });

  return (
    <PageFrame topBar={<TopBar crumbs={[{ label: 'Community' }, { label: 'Messages' }]} />}>
      <div className="messages-page">
        <header className="messages-heading">
          <div><h1 className="t-h3">Messages</h1><p className="t-body-sm c-secondary">{empty ? 'No conversations yet' : `${unread} unread · instructors usually reply within a day`}</p></div>
          {!empty && <button className="btn btn--primary t-button" onClick={(event) => openModal('', event.currentTarget)}><Icon name="msgNew" /> New message</button>}
        </header>
        <div className="messages-inbox">
          <section className="messages-conversations" aria-label="Conversations">
            <div className="messages-conversations__tools">
              <label className="search-field messages-search">
                <Icon name="msgSearch" />
                <input type="search" className="t-body" aria-label="Search messages" placeholder="Search messages" value={query}
                  onChange={(event) => setQuery(event.currentTarget.value)} onKeyDown={(event) => { if (event.key === 'Escape') setQuery(''); }} />
              </label>
              <div className="seg-tabs messages-filters" role="group" aria-label="Filter conversations">
                <button type="button" className={`seg-tab t-label-sm ${filter === 'all' ? 'is-active' : ''}`} aria-pressed={filter === 'all'} onClick={() => setFilter('all')}>All · {conversations.length}</button>
                <button type="button" className={`seg-tab t-label-sm ${filter === 'unread' ? 'is-active' : ''}`} aria-pressed={filter === 'unread'} onClick={() => setFilter('unread')}>Unread · {unread}</button>
              </div>
            </div>
            {filtered.length ? <ul className="messages-conversations__list">
              {filtered.map(({ contact, last, unread: isUnread }) => (
                <li key={contact.id}>
                  <button type="button" className="messages-conversation" aria-current={selected === contact ? 'true' : undefined}
                    aria-label={`${contact.name}${isUnread ? ', unread' : ''}`} onClick={() => select(contact.id)}>
                    <Avatar contact={contact} />
                    <span className="messages-conversation__summary">
                      <span className="messages-conversation__top">
                        <span className="t-label truncate">{contact.name}</span>
                        <time dateTime={new Date(last.at).toISOString()} className={`t-caption ${isUnread ? 'c-link' : 'c-tertiary'}`}>{conversationTime(last.at)}</time>
                        {isUnread && <Icon name="msgUnread" size={8} />}
                      </span>
                      <span className="t-caption c-tertiary truncate">{courseLabel(contact)}</span>
                      <span className={`t-body-sm truncate ${isUnread ? 'c-primary' : 'c-secondary'}`}>{last.sender === 'me' ? 'You: ' : ''}{textPreview(last)}</span>
                    </span>
                  </button>
                </li>
              ))}
            </ul> : <p className="messages-list-note t-body-sm c-secondary">
              {empty ? 'Your conversations will show up here' : search ? 'No conversations match your search' : 'You’re all caught up'}
            </p>}
          </section>
          {selected ? (
            <section className="messages-thread" aria-label={`Conversation with ${selected.name}`}>
              <header className="messages-thread__head">
                <Avatar contact={selected} />
                <div><h2 className="t-label">{selected.name}</h2><p className="t-caption c-tertiary">{selected.course ? `Instructor · ${selected.course.title}` : courseLabel(selected)}</p></div>
                {selected.course && <Link className="btn t-button messages-course-link" to={`/courses/${selected.course.id}`}><Icon name="msgCourse" /> View course</Link>}
              </header>
              <ThreadHistory contact={selected} messages={thread?.messages ?? []} />
              <Composer key={selected.id} contact={selected} assignment={assignment} removeAssignment={removeAssignment} sent={() => {
                if (assignment) removeAssignment();
              }} />
            </section>
          ) : <section className="messages-empty" aria-labelledby="messages-empty-title">
            <span className="messages-empty__icon"><Icon name="msgEmpty" size={28} /></span>
            <h2 className="t-h5" id="messages-empty-title">No messages yet</h2>
            <p className="t-body c-secondary">Join a course to message its instructor. Need help now? Naluree Support replies within a day.</p>
            <div className="messages-empty__actions">
              <button className="btn btn--primary t-button" onClick={(event) => openModal(supportContact.id, event.currentTarget)}><Icon name="msgSupport" /> Message Support</button>
              <Link className="btn t-button" to="/catalog">Browse catalog <Icon name="msgArrow" /></Link>
            </div>
          </section>}
        </div>
      </div>
      {modal !== null && <NewMessage contacts={contacts} initialContact={modal} close={close} sent={(id) => {
        setModal(null);
        setFilter('all');
        setQuery('');
        select(id);
        toast('Message sent');
      }} />}
    </PageFrame>
  );
}

