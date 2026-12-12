import type { CSSProperties } from 'react';
import { Dropdown, Icon } from '../../components/ui';
import { defaultDiscussionVotes, discussionScore, discussionSpaces, type Discussion, type DiscussionState } from '../../data/discussions';
import { images } from '../../lib/assets';
import { toneOf } from '../../lib/courseTone';
import { progressActions, settingsOf, useProgressState } from '../../lib/progressStore';

export const spaceLabel = (id: string, fallback = 'Course space') => discussionSpaces.find((space) => space.id === id)?.label ?? fallback;

export function DiscussionAvatar({ person, size = 26 }: { person: Discussion['person']; size?: 26 | 32 | 40 }) {
  const { profile, privacy } = settingsOf(useProgressState());
  const ownPhoto = privacy.photo ? profile.photo ?? (size === 26 ? images.discLearner : size === 32 ? images.avatarRafael : images.discLearnerLarge) : undefined;
  const initials = person.self ? profile.fullName.split(/\s+/).map((word) => word[0]).slice(0, 2).join('').toUpperCase() : person.initials;
  const image = person.self ? ownPhoto
    : person.name === 'Dr. Rina Putri' ? size === 26 ? images.discRinaSmall : images.discRina : null;
  return (
    <span className={`disc-avatar disc-avatar--${person.tone}`} style={{ '--disc-avatar-size': `${size}px` } as CSSProperties} aria-hidden="true">
      {image ? <img src={image} alt="" /> : initials}
    </span>
  );
}

export function CourseTag({ id, label }: { id: string; label?: string }) {
  const tone = toneOf(id);
  return <span className="disc-tag t-label-sm" style={{ backgroundColor: tone.bg, color: tone.fg }}>{spaceLabel(id, label)}</span>;
}

export function ThreadTags({ thread, courseName }: { thread: Discussion; courseName?: string }) {
  return (
    <div className="disc-tags">
      <CourseTag id={thread.courseId} label={courseName} />
      {thread.answeredBy ? <span className="disc-tag disc-tag--answer t-label-sm"><Icon name="discAccepted" size={12} /> Answered by {thread.answeredBy}</span>
        : thread.person.instructor ? <span className="disc-tag disc-tag--instructor t-label-sm">Instructor post</span>
          : !thread.hideTypeTag && <span className="disc-tag t-label-sm">{thread.type === 'Question' ? 'Waiting for instructor' : thread.type}</span>}
    </div>
  );
}

export function VoteButton({ state, id, score, title }: { state: DiscussionState; id: string; score: number; title: string }) {
  const pressed = state.votes[id] ?? defaultDiscussionVotes[id] ?? false;
  return (
    <button type="button" className="disc-vote" aria-pressed={pressed} aria-label={`Upvote ${title}`} onClick={() => progressActions.toggleDiscussionVote(id)}>
      <Icon name={pressed ? 'discVoted' : 'discVote'} />
      <span className="t-label-sm">{discussionScore(state, id, score)}</span>
    </button>
  );
}

export function DiscussionSort<T extends string>({ choices, value, change }: { choices: Record<T, string>; value: T; change: (value: T) => void }) {
  return (
    <Dropdown align="right" label="Sort discussions" items={(Object.keys(choices) as T[]).map((key) => ({
      label: choices[key], checked: key === value, onSelect: () => change(key),
    }))} renderTrigger={(props) => (
      <button {...props} type="button" className="chip-btn t-label">Sort: {choices[value]} <Icon name="chevronDown" /></button>
    )} />
  );
}

