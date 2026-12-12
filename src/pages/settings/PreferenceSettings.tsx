import { Link } from 'react-router-dom';
import { DropdownField, Icon, useToast } from '../../components/ui';
import { assignments } from '../../data/assignments';
import { dailyGoalOptions, weeklyGoalOptions } from '../../data/progress';
import { notificationEnabled, notificationGroups, playbackSpeeds, type LearningSettings as Learning, type PrivacySettings as Privacy } from '../../data/settings';
import { earnedCertificatesOf } from '../../lib/certificateRecords';
import { downloadJsonZip } from '../../lib/fileDownloads';
import { enrolledCoursesOf, learningGoalOf, progressActions, settingsOf, useProgressState } from '../../lib/progressStore';
import { AutoSave, SettingSwitch, SettingsCard, SettingsRow } from './settingsUi';

const hours = Array.from({ length: 24 }, (_, hour) => {
  const value = `${String(hour).padStart(2, '0')}:00`;
  return { value, label: value };
});

export function NotificationSettings() {
  const progress = useProgressState();
  const settings = settingsOf(progress);
  const goal = learningGoalOf(progress);
  return <>
    <AutoSave />
    {notificationGroups.map(({ title, detail, rows }) => <SettingsCard title={title} detail={detail} key={title}>
      <div className="settings-notify-head t-caption c-tertiary" aria-hidden="true"><span>In-app</span><span>Email</span></div>
      {rows.map(({ id, title, detail }) => <SettingsRow key={id} title={title} detail={detail} className="settings-notify-row">
        <div className="settings-notify-cell"><SettingSwitch label={`${title}, in-app`} checked={notificationEnabled(settings, id, 'inApp')} change={(value) => progressActions.setNotification(id, 'inApp', value)} /></div>
        <div className="settings-notify-cell"><SettingSwitch label={`${title}, email`} checked={notificationEnabled(settings, id, 'email')} change={(value) => progressActions.setNotification(id, 'email', value)} /></div>
      </SettingsRow>)}
    </SettingsCard>)}
    <SettingsCard title="Daily reminder">
      <SettingsRow title="Remind me to study" detail={`Only on days you haven't hit your ${goal.dailyMinutes}-minute target`}>
        <div className="settings-inline">
          <div className="settings-dropdown settings-dropdown--time"><DropdownField id="settings-reminder-time" label="Reminder time" value={settings.reminderTime} options={hours} disabled={!goal.reminder}
            onChange={(reminderTime) => progressActions.updateSettings((current) => ({ ...current, reminderTime }))} /></div>
          <SettingSwitch label="Remind me to study" checked={goal.reminder} change={(reminder) => progressActions.saveLearningGoal({ ...goal, reminder })} />
        </div>
      </SettingsRow>
    </SettingsCard>
  </>;
}

const subtitles = [{ value: 'en', label: 'English' }, { value: 'off', label: 'Off' }] as const;
const languages = [{ value: 'en', label: 'English' }, { value: 'id', label: 'Bahasa Indonesia' }] as const;
const dates = [{ value: 'short', label: 'Oct 23, 2026' }, { value: 'dmy', label: '23 Oct 2026' }, { value: 'iso', label: '2026-10-23' }] as const;

export function LearningSettings() {
  const state = useProgressState();
  const goal = learningGoalOf(state);
  const { learning } = settingsOf(state);
  const update = <K extends keyof Learning,>(key: K, value: Learning[K]) =>
    progressActions.updateSettings((settings) => ({ ...settings, learning: { ...settings.learning, [key]: value } }));
  return <>
    <AutoSave />
    <SettingsCard title="Goals" detail={<>Same goals as <Link to="/progress/goal">Progress › Edit goal</Link>. Changing one updates the other.</>}>
      <SettingsRow title="Weekly goal" detail="Fills the Learning time bar on your Progress page">
        <div role="group" aria-label="Weekly goal" className="settings-segmented">
          {weeklyGoalOptions.map((weeklyMinutes) => <button type="button" key={weeklyMinutes} className="t-label-sm" aria-pressed={goal.weeklyMinutes === weeklyMinutes}
            onClick={() => progressActions.saveLearningGoal({ ...goal, weeklyMinutes })}>{weeklyMinutes / 60}h</button>)}
        </div>
      </SettingsRow>
      <SettingsRow title="Daily target" detail="Hitting it each day keeps your streak going">
        <div className="settings-dropdown"><DropdownField id="settings-daily-goal" label="Daily target" value={goal.dailyMinutes}
          options={dailyGoalOptions.map((value) => ({ value, label: `${value} minutes` }))}
          onChange={(dailyMinutes) => progressActions.saveLearningGoal({ ...goal, dailyMinutes })} /></div>
      </SettingsRow>
    </SettingsCard>
    <SettingsCard title="Video & lessons">
      <SettingsRow title="Playback speed" detail="Applies to every lesson video">
        <div className="settings-dropdown"><DropdownField id="settings-playback-speed" label="Playback speed" value={learning.speed}
          options={[...playbackSpeeds].sort((a, b) => a - b).map((value) => ({ value, label: `${value}×` }))} onChange={(value) => update('speed', value)} /></div>
      </SettingsRow>
      <SettingsRow title="Subtitles" detail="Shown when the lesson has them">
        <div className="settings-dropdown"><DropdownField id="settings-subtitles" label="Subtitles" value={learning.subtitles} options={subtitles} onChange={(value) => update('subtitles', value)} /></div>
      </SettingsRow>
      <SettingsRow title="Autoplay next lesson" detail="Starts the next lesson 5 seconds after one ends">
        <SettingSwitch label="Autoplay next lesson" checked={learning.autoplay} change={(value) => update('autoplay', value)} />
      </SettingsRow>
    </SettingsCard>
    <SettingsCard title="Language & format">
      <SettingsRow title="App language" detail="Navigation and date localization">
        <div className="settings-dropdown"><DropdownField id="settings-language" label="App language" value={learning.language} options={languages} onChange={(value) => update('language', value)} /></div>
      </SettingsRow>
      <SettingsRow title="Date format" detail="How dates appear across Naluree">
        <div className="settings-dropdown"><DropdownField id="settings-date-format" label="Date format" value={learning.dateFormat} options={dates} onChange={(value) => update('dateFormat', value)} /></div>
      </SettingsRow>
    </SettingsCard>
  </>;
}

export function PrivacySettings() {
  const state = useProgressState();
  const settings = settingsOf(state);
  const toast = useToast();
  const earned = earnedCertificatesOf(state);
  const visible = earned.filter(({ id }) => state.publicCertificates[id] !== false);
  const change = (key: keyof Privacy, value: boolean) =>
    progressActions.updateSettings((current) => ({ ...current, privacy: { ...current.privacy, [key]: value } }));
  const download = () => {
    const courses = enrolledCoursesOf(state);
    const enrolled = new Set(courses.map(({ id }) => id));
    downloadJsonZip('naluree-data.zip', {
      exportedAt: new Date().toISOString(), profile: settings.profile, preferences: { learning: settings.learning, privacy: settings.privacy, notifications: settings.notifications },
      courses: courses.map(({ id, title }) => ({ id, title })),
      learning: { goals: learningGoalOf(state), completed: state.completed, videoPositions: state.positions, notes: state.notes, quizResults: state.quizResults, activity: state.lessonActivity },
      assignments: assignments.filter(({ courseId }) => enrolled.has(courseId)).map(({ id, title, seed }) => ({ id, title, record: state.assignments[id] ?? seed })),
      certificates: earned.map(({ id, course, issued }) => ({ id, course: course.title, issued })),
      discussions: { posts: state.discussions.posts, replies: state.discussions.replies }, messages: state.messageOutbox, askAi: state.askAi.chats,
    });
    toast('Data export downloaded');
  };
  return <>
    <AutoSave />
    <SettingsCard title="Profile" detail="What other students can see">
      <SettingsRow title="Show my photo in Discussions" detail="Otherwise your initials are shown">
        <SettingSwitch label="Show my photo in Discussions" checked={settings.privacy.photo} change={(value) => change('photo', value)} />
      </SettingsRow>
      <SettingsRow title="Appear in Top helpers" detail="Your name and helpful votes in the weekly list">
        <SettingSwitch label="Appear in Top helpers" checked={settings.privacy.helpers} change={(value) => change('helpers', value)} />
      </SettingsRow>
      <SettingsRow title="Let other students message me" detail="Instructors and Naluree Support can always message you">
        <SettingSwitch label="Let other students message me" checked={settings.privacy.studentMessages} change={(value) => change('studentMessages', value)} />
      </SettingsRow>
    </SettingsCard>
    <SettingsCard title="Certificates">
      <SettingsRow title="Public certificate pages" detail={visible.length === 1 ?
        <>1 public: {visible[0].course.title} · <Link to={`/c/${visible[0].id}`}>naluree.com/c/{visible[0].id}</Link></> :
        visible.length ? `${visible.length} public certificate pages` : 'No public certificate pages'}>
        {earned.length > 0 && <SettingSwitch label="Public certificate pages" checked={!!visible.length}
          change={(value) => progressActions.setCertificatePages(earned.map(({ id }) => id), value)} />}
      </SettingsRow>
    </SettingsCard>
    <SettingsCard title="Your data">
      <SettingsRow title="Personalized recommendations" detail="Uses your courses and activity for “Recommended for you”">
        <SettingSwitch label="Personalized recommendations" checked={settings.privacy.personalized} change={(value) => change('personalized', value)} />
      </SettingsRow>
      <SettingsRow title="Download my data" detail="Download your profile, progress, grades and posts as a ZIP.">
        <button className="btn t-button settings-btn-sm" onClick={download}><Icon name="certDownloadDark" />Request download</button>
      </SettingsRow>
    </SettingsCard>
  </>;
}
