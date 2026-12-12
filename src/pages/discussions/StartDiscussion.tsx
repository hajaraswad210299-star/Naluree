import { useCallback, useRef, useState } from 'react';
import { DropdownField, Icon, Modal } from '../../components/ui';
import type { EnrolledCourse } from '../../data/courses';
import { discussionTypes, type DiscussionType } from '../../data/discussions';
import { deleteAttachment, saveAttachment } from '../../lib/attachments';
import { progressActions } from '../../lib/progressStore';

const typeHelp: Record<DiscussionType, string> = {
  Question: 'Questions can get an accepted answer from the instructor.',
  Idea: 'Share an idea and invite others to discuss it.',
  Resource: 'Share a resource that helps with this course.',
};

export function StartDiscussion({ courses, initialCourse, close, onPost }: { courses: EnrolledCourse[]; initialCourse: string; close: () => void; onPost: (id: string) => void }) {
  const [courseId, setCourseId] = useState(initialCourse);
  const [type, setType] = useState<DiscussionType>('Question');
  const [title, setTitle] = useState('');
  const [body, setBody] = useState('');
  const [follow, setFollow] = useState(true);
  const [attachment, setAttachment] = useState<File | null>(null);
  const [pending, setPending] = useState(false);
  const saving = useRef(false);
  const [error, setError] = useState('');
  const dismiss = useCallback(() => { if (!saving.current) close(); }, [close]);
  const valid = !!title.trim() && !!body.trim() && courses.some(({ id }) => id === courseId);

  const attach = (files: FileList) => {
    const image = Array.from(files).find((file) => file.type.startsWith('image/'));
    if (image) {
      setError('');
      setAttachment(image);
    } else {
      setError('Choose an image for the screenshot.');
    }
  };

  return (
    <Modal open title={<span className="t-h4">Start a discussion</span>} closeIcon="closeSecondary" width={560} className="progress-goal-modal disc-start" onClose={dismiss}>
      <form onSubmit={async (event) => {
        event.preventDefault();
        if (!valid || saving.current) return;
        const id = crypto.randomUUID();
        saving.current = true;
        setPending(true);
        setError('');
        try {
          if (attachment) await saveAttachment('discussions', id, attachment);
          try {
            progressActions.startDiscussion({ id, courseId, title: title.trim(), body: body.trim(), type, hasScreenshot: Boolean(attachment) }, follow);
          } catch (error) {
            if (attachment) void deleteAttachment('discussions', id).catch(() => {});
            throw error;
          }
          onPost(id);
        } catch {
          setError('The discussion could not be saved. Try again.');
        } finally {
          saving.current = false;
          setPending(false);
        }
      }}>
        <div className="progress-goal-modal__body disc-start__body">
          <p className="t-body c-secondary">Everyone in the course space can see and reply.</p>
          <div className="disc-start__fields">
            <div className="disc-field">
              <label className="t-label" htmlFor="disc-course">Course space</label>
              <DropdownField id="disc-course" label="Course space" value={courseId} options={courses.map((course) => ({ value: course.id, label: course.title }))}
                onChange={setCourseId} disabled={pending} />
            </div>
            <fieldset>
              <legend className="t-label">Post type</legend>
              <div className="progress-goal-options disc-post-types">
                {discussionTypes.map((choice) => (
                  <label className="t-label-sm" key={choice}>
                    <input type="radio" name="discussion-type" value={choice} checked={type === choice} onChange={() => setType(choice)} disabled={pending} />
                    <span>{choice}</span>
                  </label>
                ))}
              </div>
              <p className="t-caption c-tertiary">{typeHelp[type]}</p>
            </fieldset>
            <div className="disc-field">
              <label className="t-label" htmlFor="disc-title">Title</label>
              <input className="disc-control t-body" id="disc-title" value={title} onChange={(event) => setTitle(event.currentTarget.value)}
                placeholder="Give your discussion a title" disabled={pending} required />
            </div>
            <div className="disc-field">
              <label className="t-label" htmlFor="disc-details">Details</label>
              <textarea className="disc-control t-body" id="disc-details" value={body} onChange={(event) => setBody(event.currentTarget.value)}
                placeholder="Add context for your course space…" aria-describedby="disc-screenshot-help" disabled={pending} required
                onPaste={(event) => { if (event.clipboardData.files.length) { event.preventDefault(); attach(event.clipboardData.files); } }}
                onDragOver={(event) => { if (event.dataTransfer.types.includes('Files')) event.preventDefault(); }}
                onDrop={(event) => { if (event.dataTransfer.files.length) { event.preventDefault(); attach(event.dataTransfer.files); } }} />
              <p id="disc-screenshot-help" className="disc-field__help t-caption c-tertiary"><Icon name="msgInfo" size={14} /> Paste or drop a screenshot into the box if it helps</p>
              {attachment && <div className="disc-screenshot-draft t-body-sm"><span className="truncate">{attachment.name}</span>
                <button type="button" aria-label="Remove screenshot" onClick={() => setAttachment(null)} disabled={pending}><Icon name="closeSecondary" size={14} /></button>
              </div>}
            </div>
            <label className="progress-goal-switch disc-follow-switch">
              <span><span className="t-label">Follow this discussion</span><span className="t-caption c-tertiary">Get a notification when someone replies</span></span>
              <input type="checkbox" role="switch" checked={follow} onChange={(event) => setFollow(event.currentTarget.checked)} disabled={pending} />
            </label>
            {error && <p className="t-body-sm c-error" role="alert">{error}</p>}
          </div>
        </div>
        <footer className="progress-goal-modal__footer">
          <button type="button" className="btn t-button" disabled={pending} onClick={dismiss}>Cancel</button>
          <button type="submit" className="btn btn--primary t-button" disabled={!valid || pending}>
            <Icon name="msgSend" /> {pending ? 'Posting…' : `Post ${type.toLowerCase()}`}
          </button>
        </footer>
      </form>
    </Modal>
  );
}

