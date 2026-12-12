import { useState } from 'react';
import { Link } from 'react-router-dom';
import { Icon, LayeredCard, useToast } from '../../components/ui';
import { catalogUnits, formatCatalogDuration, type CatalogCourse } from '../../data/catalog';
import { money, type CatalogOrder } from '../../data/catalogCheckout';
import { pythonDatasets, storytellingWorkbook } from '../../data/catalogResources';
import { downloadReceiptPdf, downloadTextZip } from '../../lib/fileDownloads';
import { formatDate } from '../../lib/format';
import { enrolledCoursesOf, learningGoalOf, progressActions, useProgressState } from '../../lib/progressStore';
import { CatalogCover, CatalogPageFrame, orderPaymentLabel } from './catalogUi';

export function CheckoutSuccess({ course, order }: { course: CatalogCourse; order: CatalogOrder }) {
  const toast = useToast();
  const progress = useProgressState();
  const [busy, setBusy] = useState(false);
  const { weeklyMinutes } = learningGoalOf(progress);
  const free = order.status === 'free';
  const enrolled = enrolledCoursesOf(progress).some(({ id }) => id === course.id);
  const lesson = catalogUnits(course)[0].lessons[0];
  const minutes = Math.round(lesson.seconds / 60);
  const completed = new Date(order.confirmedAt ?? order.placedAt);
  const date = formatDate(completed, { month: 'short', day: 'numeric', year: 'numeric' });
  const clock = completed.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
  const facts = free ? [
    ['Course', course.title], ['Instructor', course.instructor], ['Length', `${course.lessonCount} lessons · ${formatCatalogDuration(course.minutes)}`],
    ['Price', 'Free'], ['Enrolled', date], ['Certificate', 'Included when you finish'],
  ] : [
    ['Order number', order.id], ['Date', `${date} · ${clock}`], ['Payment method', orderPaymentLabel(order)], ['Course', course.title],
    ['Promo', order.promo ? `${order.promo} (−${money(order.discount)})` : '—'], ['Amount paid', money(order.price - order.discount)],
  ];
  const pdf = async () => {
    setBusy(true);
    try {
      await downloadReceiptPdf(order.id, [...facts.map(([label, value]) => `${label}: ${value}`), `Billed to: ${order.contact.name} · ${order.contact.email}`]);
    } catch { toast('Could not download the receipt'); }
    finally { setBusy(false); }
  };
  const python = course.id === 'python-for-data-analysis';
  const getResources = () => {
    if (python) downloadTextZip('python-course-datasets.zip', pythonDatasets);
    else if (course.id === 'storytelling-with-data') downloadTextZip('storytelling-practice-workbook.zip', storytellingWorkbook);
    else downloadTextZip(`${course.id}-workbook.zip`, {
      'study-workbook.md': `# ${course.title}\n\n${course.outcomes.map((item) => `- [ ] ${item}`).join('\n')}\n\n## Reflection\nWhat did you try? What will you change on the next attempt?\n`,
    });
    toast('Course resources downloaded');
  };
  return <CatalogPageFrame course={course} step="Enrolled" resetKey={`success-${order.id}`}>
    <div className="catalog-success-hero">
      <section className="catalog-success-hero__card">
        <div className="catalog-success-hero__main">
          <p className="catalog-success-status t-caption"><Icon name="catalogSuccessDot" size={8} />{free ? 'Enrolled · free course' : `Payment confirmed · ${date}`}</p>
          <div><h1 className="t-h3">You are enrolled in {course.title}</h1>
            <p className="catalog-success-message t-body-sm">{free ? 'No payment needed.' : 'Payment confirmed.'} Lesson 1, {lesson.title}, takes about {minutes} minutes.</p></div>
          <div className="catalog-success-actions">
            {enrolled ? <Link className="btn t-button" to={`/courses/${course.id}/lessons/1`}><Icon name="catalogStart" size={16} />Start lesson 1</Link> :
              <button className="btn t-button" type="button" onClick={() => {
                if (progressActions.placeCatalogOrder(course.id, order.method, order.contact, !!order.promo)) toast('Course access restored');
              }}><Icon name="catalogStart" size={16} />Restore course access</button>}
            <Link className="btn t-button" to="/courses"><Icon name="catalogCourses" size={16} />Go to my courses</Link>
          </div>
        </div>
        <Link className="catalog-success-hero__media" aria-label={`Start lesson 1 · ${minutes} min`} to={enrolled ? `/courses/${course.id}/lessons/1` : `/catalog/${course.id}`}>
          <CatalogCover course={course} />
          <span className="t-label-sm catalog-success-preview"><Icon name="catalogHeroPlay" size={14} />Lesson 1 · {minutes} min</span>
        </Link>
      </section>
      <p className="catalog-success-hero__footer t-label-sm"><Icon name="catalogBolt" size={14} />
        Added to your courses · the certificate unlocks when all {course.lessonCount} lessons are done</p>
    </div>
    <div className="catalog-success-grid">
      <LayeredCard className="catalog-layer catalog-receipt" radius="lg" title={free ? 'Course details' : 'Receipt'}
        footer={<div className="catalog-receipt__footer t-body-sm c-secondary">
          <span>{free ? "Free courses don't need a receipt" : `Receipt email: ${order.contact.email}`}</span>
          {!free && <button type="button" className="catalog-link-btn" onClick={() => void pdf()} disabled={busy}>
            <Icon name="catalogDownload" size={14} />{busy ? 'Preparing PDF…' : 'Download PDF'}</button>}
        </div>}>
        <dl>{facts.map(([label, value], index) => <div key={label} className="t-body-sm">
          <dt className="c-secondary">{label}</dt><dd className={index === facts.length - 1 ? 't-label' : ''}>{value}</dd>
        </div>)}</dl>
      </LayeredCard>
      <section className="catalog-next-steps">
        <h2 className="t-h5">Make the most of it</h2>
        <Link className="catalog-next-step" to="/progress/goal"><span className="catalog-next-icon"><Icon name="catalogGoal" size={20} /></span>
          <span><span className="t-label">{free ? 'Check your weekly goal' : 'Set a weekly goal'}</span>
            <span className="t-caption c-tertiary">{free ? `You aim for ${weeklyMinutes / 60}h a week. Adjust it for the new course` : 'Students with a goal finish 2x more often'}</span></span>
          <Icon name="catalogChevron" size={14} className="catalog-chevron-right" /></Link>
        <Link className="catalog-next-step" to={`/discussions?course=${course.id}`}><span className="catalog-next-icon catalog-next-icon--discussion"><Icon name="catalogDiscussion" size={20} /></span>
          <span><span className="t-label">Say hi in the course discussion</span>
            <span className="t-caption c-tertiary">Ask {course.instructor.replace(/^Dr\.\s*/, '').split(' ')[0]} and {course.learners.toLocaleString('en-US')} learners questions</span></span>
          <Icon name="catalogChevron" size={14} className="catalog-chevron-right" /></Link>
        <button className="catalog-next-step" type="button" onClick={getResources}><span className="catalog-next-icon catalog-next-icon--dataset"><Icon name="catalogDataset" size={20} /></span>
          <span><span className="t-label">{python ? 'Get the course datasets' : 'Get the practice workbook'}</span>
            <span className="t-caption c-tertiary">{python ? '4 CSV files used in the projects' : course.id === 'storytelling-with-data' ? 'Slides and a data story template' : 'Course outline and practice prompts'}</span></span>
          <Icon name="catalogChevron" size={14} className="catalog-chevron-right" /></button>
      </section>
    </div>
  </CatalogPageFrame>;
}
