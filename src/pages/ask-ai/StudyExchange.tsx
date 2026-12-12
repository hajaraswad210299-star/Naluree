import { Link } from 'react-router-dom';
import { Icon, useToast } from '../../components/ui';
import { assignments } from '../../data/assignments';
import type { StudyAction, StudyChat, StudyExchange, StudyLink } from '../../data/askAi';
import { downloadAttachment } from '../../lib/attachments';
import { formatShortDate } from '../../lib/format';
import { progressActions } from '../../lib/progressStore';

function CourseLink({ link, className }: { link: StudyLink; className: string }) {
  return (
    <Link to={link.to} state={link.to.startsWith('/assignments/') ? { from: 'assignments' } : undefined} className={className}>
      {link.icon && <Icon name={link.icon} size={14} />} {link.label}
    </Link>
  );
}

function Practice({ chat, exchange }: { chat: StudyChat; exchange: StudyExchange }) {
  const questions = exchange.answer.quiz ?? [];
  const answered = questions.filter((_, index) => exchange.choices?.[index] !== undefined);
  const correct = questions.filter((question, index) => exchange.choices?.[index] === question.correct).length;
  const next = questions.findIndex((_, index) => exchange.choices?.[index] === undefined);

  return (
    <div className="ask-practice">
      {questions.map((question, index) => {
        const picked = exchange.choices?.[index];
        return (
          <fieldset className="ask-quiz-question" key={question.prompt}>
            <div className="ask-quiz-prompt">
              <div className="t-label" id={`${exchange.id}-question-${index}`}>{index + 1}. {question.prompt}</div>
            </div>
            <div role="group" aria-labelledby={`${exchange.id}-question-${index}`} className="ask-quiz-choices">
              {question.choices.map((choice, choiceIndex) => {
                const selected = picked === choiceIndex;
                const revealed = picked !== undefined && choiceIndex === question.correct;
                const result = revealed ? ' is-correct' : selected ? ' is-wrong' : '';
                return (
                  <button key={choice} type="button" className={`ask-choice t-body${result}`} aria-pressed={selected}
                    disabled={picked !== undefined}
                    onClick={() => progressActions.updateStudyExchange(chat, exchange.id, (current) => ({ ...current, choices: { ...current.choices, [index]: choiceIndex } }))}>
                    <Icon name={revealed ? 'askCorrect' : selected ? 'askWrong' : 'askChoice'} size={16} />
                    <span>{choice}</span>
                    {selected && <span className="ask-choice-mark t-caption">Your answer</span>}
                  </button>
                );
              })}
            </div>
            {picked !== undefined && (
              <div className="ask-quiz-explanation t-body-sm" role="status">
                <Icon name="askHint" size={14} />
                {picked === question.correct ? 'Correct. ' : 'Not quite. '}{question.explanation}
              </div>
            )}
          </fieldset>
        );
      })}
      <div className="ask-answer-footer">
        <p className="t-body-sm c-secondary" aria-live="polite">
        {next === -1 ? `${correct} of ${questions.length} correct · practice complete` :
          answered.length ? `${correct} of ${answered.length} correct so far · pick an answer for question ${next + 1}` :
            'Pick an answer to get started'}
        </p>
        {exchange.answer.primary && <CourseLink link={exchange.answer.primary} className="btn t-button ask-answer-link" />}
      </div>
    </div>
  );
}

export function StudyExchangeView({ chat, exchange, disabled, onAction }: {
  chat: StudyChat; exchange: StudyExchange; disabled: boolean; onAction: (action: StudyAction) => void;
}) {
  const toast = useToast();
  const { answer } = exchange;
  const graded = answer.kind === 'graded';
  const assignment = graded ? assignments.find(({ id }) => id === answer.assignmentId) : undefined;
  const copyAnswer = async () => {
    const lines = [answer.intro, ...(answer.points ?? []), answer.extra?.title, ...(answer.extra?.bullets ?? [])];
    try {
      await navigator.clipboard.writeText(lines.filter(Boolean).join('\n'));
      toast('Answer copied');
    } catch {
      toast('Could not copy the answer');
    }
  };
  return (
    <article className="ask-exchange" aria-label="Question and answer">
      <div className="ask-bubble t-body">
        {exchange.question}
        {exchange.attachment && (
          <button type="button" className="ask-bubble-file t-body-sm" onClick={() => downloadAttachment('ask-ai', exchange.id, exchange.attachment!).catch(() => toast('Attachment unavailable'))}>
            {exchange.attachment}
          </button>
        )}
      </div>
      <div className="ask-response">
        <span className="ask-assistant-icon"><Icon name="askAnswer" size={16} /></span>
        <div className="ask-answer t-body">
          {graded && <span className="ask-graded t-label-sm"><Icon name="askGraded" size={14} />Graded work</span>}
          <p>{answer.intro}</p>
          {answer.points && answer.points.length > 0 && (
            <ol className="ask-steps">
              {answer.points.map((point, index) => <li key={index}><span className="ask-step t-label-sm">{index + 1}</span>{point}</li>)}
            </ol>
          )}
          {answer.extra && <div className="ask-extra"><p className="t-label">{answer.extra.title}</p><ul>{answer.extra.bullets.map((item) => <li key={item}>{item}</li>)}</ul></div>}
          {answer.sources && <div className="ask-sources">
            <span className="t-body-sm c-tertiary">Sources</span>
            {answer.sources.map((link) => <CourseLink key={link.to} link={link} className="ask-source t-caption" />)}
          </div>}
          {answer.quiz && <Practice chat={chat} exchange={exchange} />}
          {graded && <div className="ask-guides">
            {answer.actions?.map((action) => (
              <button key={action.label} type="button" className="ask-guide" disabled={disabled} onClick={() => onAction(action)}>
                {action.icon && <span className="ask-guide-icon"><Icon name={action.icon} size={16} /></span>}
                <span><span className="t-label">{action.label}</span><span className="t-body-sm c-secondary">{action.detail}</span></span>
                <Icon name="askOptionArrow" size={16} />
              </button>
            ))}
          </div>}
          {!answer.quiz && <div className="ask-answer-footer">
            {assignment ? <span className="ask-due t-body-sm c-secondary"><Icon name="askDue" size={14} />Due {formatShortDate(new Date(assignment.due))} at {new Date(assignment.due).toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })} · {assignment.points} points</span> : (
              <div className="ask-feedback">
                <button type="button" aria-label="Copy answer" title="Copy answer" onClick={() => void copyAnswer()}><Icon name="askCopy" size={16} /></button>
                {(['up', 'down'] as const).map((value) => {
                  const label = value === 'up' ? 'Helpful' : 'Not helpful';
                  return <button key={value} type="button" aria-label={label} title={label} aria-pressed={exchange.feedback === value}
                    onClick={() => progressActions.updateStudyExchange(chat, exchange.id, (current) => ({ ...current, feedback: current.feedback === value ? undefined : value }))}>
                    <Icon name={value === 'up' ? 'askLike' : 'askDislike'} size={16} />
                  </button>;
                })}
              </div>
            )}
            {answer.primary && <CourseLink link={answer.primary} className="btn t-button ask-answer-link" />}
          </div>}
        </div>
      </div>
      {!graded && answer.actions && <div className="ask-followups">
        {answer.actions.map((action) => action.discussionDraft
          ? <Link className="ask-pill t-label-sm" key={action.label} to="/discussions/live-dashboard-questions" state={{ replyDraft: action.discussionDraft }}>{action.label}</Link>
          : <button className="ask-pill t-label-sm" type="button" key={action.label} disabled={disabled} onClick={() => onAction(action)}>{action.label}</button>)}
      </div>}
    </article>
  );
}
