import { useEffect, useRef, type ReactNode } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { PageFrame, TopBar } from '../../components/AppShell';
import { Icon, LayeredCard, useToast } from '../../components/ui';
import type { CatalogCourse } from '../../data/catalog';
import { catalogPromo, money, paymentName, type CatalogOrder } from '../../data/catalogCheckout';
import { icons } from '../../lib/assets';
import { progressActions, settingsOf, useProgressState } from '../../lib/progressStore';
import './catalog.css';

export const catalogPath = (id: string) => `/catalog/${id}`;
export const checkoutPath = (id: string) => `${catalogPath(id)}/checkout`;
export const orderPath = (order: CatalogOrder) => {
  const state = order.status === 'paid' || order.status === 'free' ? 'success' : 'payment';
  return `${checkoutPath(order.courseId)}/${state}?order=${encodeURIComponent(order.id)}`;
};

export function useFreeEnrollment() {
  const progress = useProgressState();
  const navigate = useNavigate();
  const toast = useToast();
  return (course: CatalogCourse) => {
    const { fullName, email } = settingsOf(progress).profile;
    const order = progressActions.placeCatalogOrder(course.id, { kind: 'free', provider: 'Free' }, { name: fullName, email }, false);
    if (order) navigate(orderPath(order));
    else toast('Could not enroll. Open My Courses or try again.');
  };
}

export function CatalogCover({ course, className = '' }: { course: CatalogCourse; className?: string }) {
  const green = ['Business', 'Marketing'].includes(course.category);
  return <div className={`catalog-cover ${course.cover ? '' : `catalog-cover--illustration ${green ? 'catalog-cover--green' : ''}`} ${className}`}
    style={course.cover ? undefined : { backgroundImage: `url("${icons.catalogDots}")` }} aria-hidden="true">
    {course.cover ? <img src={course.cover} alt="" /> :
      <div className="catalog-illustration">
        <Icon name="catalogRingOuter" size={128} className="catalog-illustration__ring" />
        <Icon name="catalogRingMid" size={92} className="catalog-illustration__ring" />
        <Icon name="catalogRingInner" size={56} className="catalog-illustration__ring" />
        <span className="catalog-illustration__symbol"><Icon name={green ? 'catalogBusinessCover' : 'catalogDesignCover'} size={32} /></span>
      </div>}
  </div>;
}

export function CatalogPageFrame({ course, step, children, resetKey }: {
  course?: CatalogCourse; step?: 'Checkout' | 'Payment' | 'Enrolled'; children: ReactNode; resetKey: string;
}) {
  const anchor = useRef<HTMLDivElement>(null);
  useEffect(() => { anchor.current?.closest('.main-panel__scroll')?.scrollTo({ top: 0 }); }, [resetKey]);
  const crumbs = step && course ? [{ label: 'Catalog', to: '/catalog' }, { label: course.title, to: catalogPath(course.id) }, { label: step }]
    : course ? [{ label: 'Courses', to: '/courses' }, { label: 'Catalog', to: '/catalog' }, { label: course.title }]
      : [{ label: 'Learning' }, { label: 'Courses', to: '/courses' }, { label: 'Catalog' }];
  return <PageFrame topBar={<TopBar crumbs={crumbs} />}><div className="catalog-page" ref={anchor}>{children}</div></PageFrame>;
}

export function CatalogMissing({ detail = 'The course may have moved or is no longer available.' }: { detail?: string }) {
  return <CatalogPageFrame resetKey="unavailable">
    <div className="catalog-empty"><h1 className="t-h3">Course unavailable</h1><p className="t-body c-secondary">{detail}</p>
      <Link className="btn btn--primary t-button" to="/catalog">Browse catalog</Link>
    </div>
  </CatalogPageFrame>;
}

export function CourseOrderSummary({ course, order, children }: {
  course: CatalogCourse; order: Pick<CatalogOrder, 'price' | 'discount' | 'promo'>; children?: ReactNode;
}) {
  return <LayeredCard className="catalog-layer catalog-order-summary" radius="lg" title="Order summary"
    footer={<p className="catalog-layer__footer t-label-sm c-secondary"><Icon name="catalogSecure" size={14} />Secure payment · 30-day money-back guarantee</p>}>
      <div className="catalog-mini-course">
        <CatalogCover course={course} className="catalog-mini-course__cover" />
        <div><p className="t-label">{course.title}</p><p className="t-caption c-tertiary">{course.instructor} · {course.lessonCount} lessons</p></div>
      </div>
      <dl className="catalog-order-lines t-body-sm">
        <div><dt className="c-secondary">Course price</dt><dd>{money(order.price)}</dd></div>
        {order.discount > 0 && <div className="c-success"><dt>Promo {order.promo} ({catalogPromo.percent}%)</dt><dd>−{money(order.discount)}</dd></div>}
      </dl>
      <div className="catalog-order-total"><span className="t-label">Total</span><strong className="t-h4">{money(order.price - order.discount)}</strong></div>
      {children}
  </LayeredCard>;
}

export function CheckoutSteps() {
  return <ol className="catalog-stepper" aria-label="Checkout steps">
    {['Course', 'Details', 'Payment', 'Done'].map((label, index) => <li key={label} aria-current={index === 2 ? 'step' : undefined} className={index < 2 ? 'is-done' : ''}>
      <span className="catalog-step" aria-hidden="true">{index < 2 ? <Icon name="catalogCheckWhite" size={12} /> : index + 1}</span>
      <span className="t-label">{label}</span>
    </li>)}
  </ol>;
}

export function CheckoutHeading({ title, subtitle }: { title: string; subtitle: string }) {
  return <header className="catalog-heading catalog-checkout-heading">
    <div><h1 className="t-h3">{title}</h1><p className="t-body-sm c-secondary">{subtitle}</p></div>
    <CheckoutSteps />
  </header>;
}

export function CheckoutCard({ title, subtitle, children }: { title: string; subtitle?: string; children: ReactNode }) {
  return <section className="catalog-panel catalog-checkout-panel">
    <header><h2 className="t-h5">{title}</h2>{subtitle && <p className="t-body-sm c-secondary">{subtitle}</p>}</header>
    {children}
  </section>;
}

export function orderPaymentLabel(order: CatalogOrder) {
  return order.method.kind === 'card' ? 'Credit or debit card' : paymentName(order.method);
}
