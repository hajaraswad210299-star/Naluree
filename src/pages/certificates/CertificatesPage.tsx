import { useCallback, useState } from 'react';
import { Link, useLocation, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon, LayeredCard, useToast } from '../../components/ui';
import { certificateDate, certificateEarnedDate, certificateIssuer, type Certificate } from '../../data/certificates';
import { getCourseDetail } from '../../data/courseDetail';
import { icons, type IconName } from '../../lib/assets';
import { toneOf } from '../../lib/courseTone';
import { enrolledCoursesOf, progressActions, useProgressState, withProgress } from '../../lib/progressStore';
import { earnedCertificatesOf } from '../../lib/certificateRecords';
import { DownloadCertificate, ShareCertificate } from './CertificateDialogs';
import './certificates.css';

type Dialog = 'download' | 'share';

function Fact({ label, children }: { label: string; children: string }) {
  return <div className="cert-fact"><dt className="t-caption c-tertiary">{label}</dt><dd className="t-label">{children}</dd></div>;
}

function CertificatePreview({ certificate, small = false }: { certificate: Certificate; small?: boolean }) {
  const size = small ? 32 : 44;
  return (
    <article className={`cert-paper ${small ? 'cert-paper--small' : ''}`} aria-label="Certificate of completion">
      <div className="cert-paper__body">
        <Icon name={small ? 'certPreviewLogo' : 'certDetailLogo'} size={size} />
        <p className="cert-paper__kicker c-secondary">CERTIFICATE OF COMPLETION</p>
        <p className="cert-paper__copy c-secondary">This certifies that</p>
        <p className="cert-paper__student">{certificate.recipient}</p>
        <p className="cert-paper__copy c-secondary">has successfully completed</p>
        <p className="cert-paper__course">{certificate.course.title}</p>
        <dl className="cert-paper__facts">
          {[
            [certificateDate(certificate.issued), 'Date issued'],
            [certificate.course.instructor, 'Lead instructor'],
            [certificate.id, 'Certificate ID'],
          ].map(([value, label]) => <div key={label}><dt>{value}</dt><dd className="c-tertiary">{label}</dd></div>)}
        </dl>
      </div>
    </article>
  );
}

function Verification({ certificate }: { certificate: Certificate }) {
  return (
    <LayeredCard className="cert-layer" footer={
      <Link className="cert-verification-link t-body-sm c-secondary" to={`/verify?id=${encodeURIComponent(certificate.id)}`}>
        <Icon name="certExternal" size={14} /> Anyone can check it on the verification page
      </Link>
    }>
      <div className="cert-verification__heading"><h2 className="t-h5">Verification</h2><span className="cert-valid t-label-sm c-success"><Icon name="certValid" size={12} /> Valid</span></div>
      <dl className="cert-verification">
        <Fact label="Certificate ID">{certificate.id}</Fact>
        <Fact label="Issued to">{certificate.recipient}</Fact>
        <Fact label="Issued by">{certificateIssuer}</Fact>
        <Fact label="Expires">Never</Fact>
      </dl>
    </LayeredCard>
  );
}

function CertificateDetail({ certificate }: { certificate: Certificate }) {
  const { course } = certificate;
  const stats: { label: string; value: string; icon: IconName; tone: string }[] = [
    { label: 'Lessons', value: `${course.lessons} of ${course.lessons}`, icon: 'certStatLessons', tone: 'pink' },
  ];
  if (certificate.project) stats.push({ label: 'Final project', value: certificate.project, icon: 'certStatProject', tone: 'violet' });
  if (certificate.quizAverage !== undefined) stats.push({ label: 'Quiz average', value: `${certificate.quizAverage}%`, icon: 'progressMilestoneQuizCyan', tone: 'cyan' });
  return (
    <div className="cert-detail">
      <div className="cert-detail__column">
        <div className="cert-stage" style={{ backgroundImage: `url("${icons.certPattern}")` }}><CertificatePreview certificate={certificate} /></div>
        <section className="cert-skills">
          <h2 className="t-h5">What you completed</h2>
          <dl className="cert-skills__stats">
            {stats.map(({ label, value, icon, tone }) => (
              <div className="cert-stat" key={label}>
                <span className={`progress-chip progress-chip--${tone}`}><Icon name={icon} /></span>
                <Fact label={label}>{value}</Fact>
              </div>
            ))}
          </dl>
          {!!certificate.skills.length && <div>
            <p className="t-body-sm c-secondary">Skills shown on this certificate</p>
            <ul className="cert-skill-tags">{certificate.skills.map((skill) => <li className="t-label-sm" key={skill}>{skill}</li>)}</ul>
          </div>}
        </section>
      </div>
      <aside className="cert-detail__column">
        <Verification certificate={certificate} />
        <div className="cert-course-card">
          <div className="cert-course-card__cover cert-course-card__cover--large">
            <img src={course.cover} alt="" />
            <span className="cert-course-card__badge t-label-sm"><Icon name="certCompleted" size={14} /> Completed</span>
          </div>
          <div className="cert-course-card__body cert-course-card__body--action">
            <div><p className="t-label">{course.title}</p><p className="t-caption c-tertiary">{course.instructor} · {course.lessons} lessons</p></div>
            <Link to={`/courses/${course.id}`} className="btn t-button cert-revisit">Revisit</Link>
          </div>
        </div>
      </aside>
    </div>
  );
}

export function CertificatesPage() {
  const { certificateId } = useParams();
  const { pathname } = useLocation();
  const [params] = useSearchParams();
  const navigate = useNavigate();
  const toast = useToast();
  const [copied, setCopied] = useState('');
  const state = useProgressState();
  const enrolled = enrolledCoursesOf(state);
  const courses = enrolled.map((course) => withProgress(getCourseDetail(course.id, enrolled)!, state));
  const earned = earnedCertificatesOf(state);
  const upcoming = courses.filter(({ course }) => !earned.some((certificate) => certificate.course.id === course.id))
    .sort((a, b) => (a.course.lessons - a.completedLessons) - (b.course.lessons - b.completedLessons) || b.course.progress - a.course.progress);

  const publicView = pathname.startsWith('/c/') || pathname === '/verify';
  const requestedId = certificateId ?? params.get('id');
  const active = earned.find(({ id, course }) => id === requestedId || course.id === requestedId);
  const dialog = params.get('dialog');
  const close = useCallback(() => navigate(pathname, { replace: true }), [navigate, pathname]);
  const closeShare = useCallback(() => { setCopied(''); close(); }, [close]);

  const copy = async (certificate: Certificate) => {
    try {
      await navigator.clipboard.writeText(new URL(`/c/${certificate.id}`, location.origin).href);
      setCopied(certificate.id);
    } catch {
      toast('Select the share link to copy it manually');
    }
  };

  const showDialog = (certificate: Certificate, mode: Dialog) => {
    navigate(`/certificates/${certificate.id}?dialog=${mode}`);
    if (mode === 'share' && state.publicCertificates[certificate.id] !== false) void copy(certificate);
  };

  const actions = (certificate: Certificate, list = false) => (
    <div className="cert-actions">
      {list && <Link className="btn btn--primary t-button" to={`/certificates/${certificate.id}`}>View certificate <Icon name="arrowRightWhite" /></Link>}
      {!list && <button className="btn t-button" onClick={() => showDialog(certificate, 'share')}><Icon name="certShare" /> Share</button>}
      <button className={`btn t-button ${list ? '' : 'btn--primary'}`} onClick={() => showDialog(certificate, 'download')}>
        <Icon name={list ? 'certDownloadDark' : 'certDownloadWhite'} /> Download PDF
      </button>
      {list && <button className="btn t-button" onClick={() => showDialog(certificate, 'share')}><Icon name="certShare" /> Share</button>}
    </div>
  );

  if (publicView) {
    const visible = active && state.publicCertificates[active.id] !== false;
    return (
      <PageFrame topBar={<TopBar crumbs={[{ label: 'Certificate verification' }]} />}>
        <div className="cert-page cert-public">
          <form action="/verify" className="cert-verification-form">
            <label className="t-label" htmlFor="verification-id">Certificate ID</label>
            <div><input className="t-body" id="verification-id" name="id" defaultValue={requestedId ?? ''} required />
              <button className="btn btn--primary t-button" type="submit">Verify certificate</button></div>
          </form>
          {visible && <><CertificatePreview certificate={active} /><p role="status" className="t-label c-success">Verified by {certificateIssuer}</p></>}
          {requestedId && !visible && <p role="status" className="t-body c-secondary">Certificate unavailable.</p>}
        </div>
      </PageFrame>
    );
  }

  const topBar = <TopBar crumbs={[
    { label: 'Progress', to: '/progress' },
    { label: 'Certificates', to: active ? '/certificates' : undefined },
    ...(active ? [{ label: active.course.title }] : []),
  ]} />;

  return (
    <PageFrame topBar={topBar}>
      <div className="cert-page">
        {active ? (
          <>
            <header className="cert-heading">
              <div><h1 className="t-h3">{active.course.title}</h1><p className="t-body-sm c-secondary">Certificate of completion · earned {certificateEarnedDate(active.issued)}</p></div>
              {actions(active)}
            </header>
            <CertificateDetail certificate={active} />
            {dialog === 'download' && <DownloadCertificate key={active.id} certificate={active} close={close} />}
            {dialog === 'share' && <ShareCertificate key={active.id} certificate={active} close={closeShare}
              copied={copied === active.id && state.publicCertificates[active.id] !== false} copy={() => void copy(active)}
              enabled={state.publicCertificates[active.id] !== false}
              setEnabled={(enabled) => { setCopied(''); progressActions.setCertificatePublic(active.id, enabled); }} />}
          </>
        ) : certificateId ? (
          <><h1 className="t-h3">Certificate unavailable</h1><div><Link className="btn t-button" to="/certificates">Back to certificates</Link></div></>
        ) : (
          <>
            <header className="cert-heading"><div><h1 className="t-h3">Certificates</h1><p className="t-body-sm c-secondary">{earned.length} earned · {upcoming.length} on the way</p></div></header>
            {earned.map((certificate) => (
              <LayeredCard key={certificate.id} className="cert-layer cert-earned" footer={
                <><Icon name="certVerified" size={14} /><span className="t-body-sm c-secondary">Verified by {certificateIssuer} · anyone can check it with the certificate ID</span></>
              }>
                <CertificatePreview certificate={certificate} small />
                <div className="cert-earned__details">
                  <p className="cert-earned__status t-body-sm c-secondary"><Icon name="certEarnedDot" size={8} /> Earned · {certificateEarnedDate(certificate.issued)}</p>
                  <h2 className="t-h4">{certificate.course.title}</h2>
                  <dl className="cert-earned__facts">
                    <Fact label="Instructor">{certificate.course.instructor}</Fact>
                    <Fact label="Result">{[certificate.project && `Final project ${certificate.project}`, certificate.quizAverage !== undefined && `quiz average ${certificate.quizAverage}%`].filter(Boolean).join(' · ') || 'Course completed'}</Fact>
                    <Fact label="Course length">{`${certificate.course.lessons} lessons`}</Fact>
                    <Fact label="Certificate ID">{certificate.id}</Fact>
                  </dl>
                  {actions(certificate, true)}
                </div>
              </LayeredCard>
            ))}
            <section className="cert-next">
              <header><h2 className="t-h5">Next certificates</h2><p className="t-body-sm c-secondary">Finish a course to unlock its certificate · closest first</p></header>
              <div className="cert-next__grid">
                {upcoming.map(({ course, completedLessons }) => (
                  <Link className="cert-course-card" key={course.id} to={`/courses/${course.id}`}>
                    <div className="cert-course-card__cover">
                      <img src={course.cover} alt="" />
                      <span className="cert-course-card__badge t-label-sm"><Icon name="certLock" size={14} /> {course.lessons - completedLessons} lessons left</span>
                    </div>
                    <div className="cert-course-card__body">
                      <p className="t-label">{course.title}</p>
                      <p className="t-caption c-tertiary">{course.instructor} · Lesson {completedLessons} of {course.lessons}</p>
                      <div className="cert-course-meter">
                        <div className="progress-course__track" role="progressbar" aria-label={`${course.title} progress`} aria-valuenow={course.progress} aria-valuemin={0} aria-valuemax={100}>
                          <span style={{ width: `${course.progress}%`, backgroundColor: toneOf(course.id).solid, backgroundImage: `url("${icons.progressHatch}")` }} />
                        </div>
                        <span className="t-label-sm">{course.progress}%</span>
                      </div>
                    </div>
                  </Link>
                ))}
                <div className="cert-browse">
                  <span className="progress-chip progress-chip--pink"><Icon name="certBrowseAward" size={20} /></span>
                  <h3 className="t-h5">Earn more certificates</h3>
                  <p className="t-body-sm c-secondary">Every course ends with its own certificate.</p>
                  <Link to="/catalog" className="btn t-button">Browse catalog <Icon name="certBrowseArrow" /></Link>
                </div>
              </div>
            </section>
          </>
        )}
      </div>
    </PageFrame>
  );
}

