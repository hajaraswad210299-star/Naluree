import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, useToast } from '../../components/ui';
import { categoryName, findCatalogCourse } from '../../data/catalog';
import {
  firstLessonMinutes,
  libraryCourseCounts,
  listNames,
  setupStepMinutes,
  setupSteps,
  startCategoryLook,
  startCategoryOrder,
  starterPicks,
} from '../../data/onboarding';
import type { RecommendedCourse } from '../../data/dashboard';
import {
  catalogOf,
  onboardingOf,
  progressActions,
  settingsOf,
  setupChecklistOf,
  useProgressState,
  type SetupItem,
} from '../../lib/progressStore';
import { RecommendedCard } from './RecommendedSection';
import { SetupTour, type TourStep } from './SetupTour';
import './getting-started.css';

const freeStarter = 'python-for-beginners';

/** Copy for the hero, by the next setup step still to do (3–5). */
function heroCopy(step: number, interests: string) {
  if (step === 4) {
    return {
      title: 'Join your first live session',
      body: 'Live Q&A sessions are on your calendar. Drop in to ask an instructor anything about your first lesson.',
    };
  }
  if (step === 5) {
    return {
      title: 'Set a weekly learning goal',
      body: 'Pick how many minutes a week you want to learn. We use it for reminders and your learning streak.',
    };
  }
  return {
    title: 'Start your first course',
    body: `Pick a course that matches your interests, ${interests}. Your first lesson takes about ${firstLessonMinutes} minutes.`,
  };
}

/** Dashboard / Getting Started: shown after onboarding until setup steps 3–5 are done. */
export function GettingStarted() {
  const progress = useProgressState();
  const navigate = useNavigate();
  const toast = useToast();
  const onboarding = onboardingOf(progress);
  const { profile } = settingsOf(progress);
  const checklist = setupChecklistOf(progress);
  const doneCount = checklist.filter((item) => item.done).length;
  const next = checklist.find((item) => !item.done) ?? checklist[checklist.length - 1];
  const interestNames = onboarding.interests.map(categoryName);
  const interestList = listNames(interestNames);
  const matching = onboarding.interests.reduce((sum, id) => sum + libraryCourseCounts[id], 0);
  const ordered = new Set(
    catalogOf(progress).orders.filter(({ status }) => status === 'paid' || status === 'free').map(({ courseId }) => courseId),
  );
  const [touring, setTouring] = useState(!onboarding.tourDoneAt);
  const hero = heroCopy(next.step, interestList);
  const minutesLeft = checklist.reduce((sum, item, i) => sum + (item.done ? 0 : setupStepMinutes[i]), 0);

  const startStep = (item: SetupItem) => {
    if (item.step === 3) navigate('/catalog');
    if (item.step === 4) {
      progressActions.updateOnboarding({ liveJoinedAt: Date.now() });
      toast('Live sessions are on your calendar. Join one when it opens.');
      navigate('/calendar');
    }
    if (item.step === 5) navigate('/progress/goal');
  };

  const enrollFree = (id: string) => {
    const order = progressActions.placeCatalogOrder(id, { kind: 'free', provider: 'Free' }, { name: profile.fullName, email: profile.email }, false);
    if (order) navigate(`/catalog/${id}/checkout/success?order=${encodeURIComponent(order.id)}`);
    else navigate(`/courses/${id}`);
  };

  const picks: RecommendedCourse[] = starterPicks.flatMap(({ id, reason }) => {
    const course = findCatalogCourse(id);
    if (!course?.cover) return [];
    return [{ id, title: course.title, reason, category: categoryName(course.category), rating: course.rating, cover: course.cover, price: course.price || null }];
  });

  const tourSteps: TourStep[] = [
    {
      target: '[data-tour="start"]',
      placement: 'bottom',
      radius: 24,
      title: 'Start here',
      body: `Pick a course that matches ${interestList}. Lesson 1 takes about ${firstLessonMinutes} minutes, and finishing it is setup step 3.`,
    },
    {
      target: '[data-tour="checklist"]',
      placement: 'left',
      radius: 20,
      offset: 24,
      title: 'Your setup checklist',
      body: `${doneCount} of ${setupSteps} steps are done. Finish all ${setupSteps} to unlock your weekly goal and learning streak.`,
    },
    {
      target: '[data-tour="picks"]',
      placement: 'top',
      radius: 20,
      title: `Picked for ${interestList}`,
      body: 'Free and paid courses, picked to match what you chose.',
    },
    {
      target: '.sidebar',
      placement: 'right',
      radius: 16,
      offset: 180,
      title: 'Everything lives here',
      body: 'Courses, assignments, your calendar and progress. Ask AI helps with any lesson, 30 questions a day.',
    },
  ];

  const endTour = (finished: boolean) => {
    setTouring(false);
    progressActions.updateOnboarding({ tourDoneAt: Date.now() });
    if (finished) toast(`Tour done. Next up: ${next.title.toLowerCase()}.`);
  };

  return (
    <div className="dashboard gs">
      <header className="dashboard__greeting">
        <h1 className="t-h3">Welcome to Naluree, {profile.displayName}</h1>
        <p className="t-body-sm c-secondary">
          You picked {interestList} as interests.{' '}
          {next.step === 3 ? 'Enroll in your first course to start learning.' : `${doneCount} of ${setupSteps} setup steps done.`}
        </p>
      </header>

      <div className="gs__row">
        <div className="gs__left">
          <section className="gs-hero" data-tour="start" aria-labelledby="gs-hero-title">
            <div className="gs-hero__card">
              <div className="gs-hero__body">
                <p className="gs-hero__status t-body-sm">
                  <Icon name="statusDot" size={8} />
                  New here · Setup step {next.step} of {setupSteps}
                </p>
                <div className="gs-hero__stack">
                  <h2 id="gs-hero-title" className="t-h3">{hero.title}</h2>
                  <p className="t-body-sm">{hero.body}</p>
                </div>
                <div className="gs-hero__actions">
                  {next.step === 3 ? (
                    <button className="gs-dark-btn gs-dark-btn--strong" onClick={() => navigate('/catalog')}>
                      <Icon name="gsCompassWhite" />
                      <span className="t-label">Browse catalog</span>
                    </button>
                  ) : (
                    <button className="gs-dark-btn gs-dark-btn--strong" onClick={() => startStep(next)}>
                      <span className="t-label">{next.step === 4 ? 'Open calendar' : 'Set my goal'}</span>
                    </button>
                  )}
                  <button className="gs-dark-btn" onClick={() => setTouring(true)}>
                    <Icon name="catalogStart" />
                    <span className="t-label">Take a quick tour</span>
                  </button>
                </div>
              </div>
              <button
                className="gs-hero__media"
                onClick={() => navigate(`/catalog/${freeStarter}`)}
                aria-label={`Open ${findCatalogCourse(freeStarter)?.title ?? 'the free starter course'}`}
              >
                <img src={findCatalogCourse(freeStarter)?.cover} alt="" />
              </button>
            </div>
            <p className="gs-hero__footer">
              <Icon name="flashLimeText" size={14} />
              <span className="t-label-sm">Finish setup to unlock your weekly goal and learning streak</span>
            </p>
          </section>

          <section className="gs-interests" aria-labelledby="gs-interests-title">
            <div className="gs-interests__header">
              <h2 id="gs-interests-title" className="t-h5">Your interests</h2>
              <Link to="/onboarding/interests" className="gs-link t-label-sm">
                <Icon name="gsPencil" size={14} />
                Edit
              </Link>
            </div>
            <ul className="gs-interests__chips">
              {onboarding.interests.map((id) => {
                const look = startCategoryLook[id];
                return (
                  <li key={id}>
                    <Link
                      to={`/catalog?category=${id}`}
                      className="gs-chip t-label-sm"
                      style={{ background: look.bg, color: look.fg }}
                    >
                      <Icon name={look.chipIcon} size={14} />
                      {categoryName(id)} · {libraryCourseCounts[id]} courses
                    </Link>
                  </li>
                );
              })}
              <li>
                <Link to="/onboarding/interests" className="gs-chip gs-chip--add t-label-sm">
                  <Icon name="gsAddLine" size={14} />
                  Add interest
                </Link>
              </li>
            </ul>
            <div className="gs-interests__bar" role="img" aria-label={`Course match by interest: ${onboarding.interests.map((id) => `${categoryName(id)} ${libraryCourseCounts[id]}`).join(', ')}`}>
              {onboarding.interests.map((id) => (
                <span key={id} style={{ flexGrow: libraryCourseCounts[id], background: startCategoryLook[id].bar }} />
              ))}
            </div>
            <p className="t-body-sm c-secondary">
              {matching} courses match your interests. The recommendations below come from{' '}
              {onboarding.interests.length === 1 ? 'this one' : onboarding.interests.length === 2 ? 'these two' : 'these'}.
            </p>
          </section>
        </div>

        <section className="gs-checklist" data-tour="checklist" aria-labelledby="gs-checklist-title">
          <div className="gs-checklist__inner">
            <h2 id="gs-checklist-title" className="t-h5">Get started</h2>
            <div>
              <div className="gs-checklist__progress">
                <div className="gs-checklist__title-row">
                  <span className="t-label c-primary">Setup progress</span>
                  <span className="t-caption c-secondary">{doneCount} of {setupSteps} done</span>
                </div>
                <div
                  className="gs-checklist__track"
                  role="progressbar"
                  aria-label="Setup progress"
                  aria-valuemin={0}
                  aria-valuemax={setupSteps}
                  aria-valuenow={doneCount}
                >
                  <span style={{ width: `${(doneCount / setupSteps) * 100}%` }} />
                </div>
              </div>
              <ol className="gs-checklist__list">
                {checklist.map((item) => {
                  const state = item.done ? 'done' : item === next ? 'next' : 'todo';
                  return (
                    <li key={item.step} className={`gs-step gs-step--${state}`}>
                      <span className="gs-step__status t-label-sm" aria-hidden="true">
                        {item.done ? <Icon name="catalogCheckWhite" size={14} /> : item.step}
                      </span>
                      <span className="gs-step__title t-label">
                        {item.title}
                        <span className="sr-only">{item.done ? ' (done)' : state === 'next' ? ' (next)' : ''}</span>
                      </span>
                      {state === 'next' && (
                        <button className="gs-step__start t-button" onClick={() => startStep(item)}>
                          Start
                        </button>
                      )}
                    </li>
                  );
                })}
              </ol>
            </div>
          </div>
          <p className="gs-checklist__footer t-body-sm c-secondary">
            About {minutesLeft} {minutesLeft === 1 ? 'minute' : 'minutes'} to finish
          </p>
        </section>
      </div>

      <section className="recommended" data-tour="picks" aria-labelledby="gs-picks-title">
        <div className="recommended__header">
          <h2 id="gs-picks-title" className="t-h4">Recommended for your interests</h2>
          <p className="t-body-sm c-secondary">Beginner-friendly courses in {interestList}</p>
        </div>
        <div className="recommended__cards">
          {picks.map((course) => (
            <RecommendedCard key={course.id} course={course} enrolled={ordered.has(course.id)} onEnroll={() => enrollFree(course.id)} />
          ))}
        </div>
      </section>

      <section className="gs-categories" aria-labelledby="gs-categories-title">
        <div className="recommended__header">
          <h2 id="gs-categories-title" className="t-h4">Explore by category</h2>
          <p className="t-body-sm c-secondary">Browse everything in the catalog by topic</p>
        </div>
        <div className="gs-categories__tiles">
          {startCategoryOrder.map((id) => (
            <Link key={id} to={`/catalog?category=${id}`} className="gs-tile">
              <span className="gs-tile__chip" style={{ background: startCategoryLook[id].bg }}>
                <Icon name={startCategoryLook[id].tileIcon} size={20} />
              </span>
              <span className="gs-tile__stack">
                <span className="t-label c-primary">{categoryName(id)}</span>
                <span className="t-caption c-tertiary">{libraryCourseCounts[id]} courses</span>
              </span>
            </Link>
          ))}
        </div>
      </section>

      {touring && <SetupTour steps={tourSteps} onSkip={() => endTour(false)} onFinish={() => endTour(true)} />}
    </div>
  );
}
