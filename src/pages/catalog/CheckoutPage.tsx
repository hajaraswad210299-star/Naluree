import { useCallback, useState, type FormEvent } from 'react';
import { Navigate, useNavigate, useParams, useSearchParams } from 'react-router-dom';
import { Icon, Modal, useToast } from '../../components/ui';
import { findCatalogCourse, type CatalogCourse } from '../../data/catalog';
import { catalogPromo, checkoutAmount, checkoutBanks, checkoutWallets, money, type CatalogOrder, type PaymentOption } from '../../data/catalogCheckout';
import { catalogOf, enrolledCoursesOf, progressActions, settingsOf, useProgressState } from '../../lib/progressStore';
import { CatalogMissing, CatalogPageFrame, catalogPath, checkoutPath, CheckoutHeading, CheckoutCard, CourseOrderSummary, orderPath } from './catalogUi';
import { CheckoutSuccess } from './CheckoutSuccess';
import { PaymentStatus } from './PaymentStatus';

type PayMethod = Exclude<PaymentOption, { kind: 'free' }>;
const paymentOptions = [
  { kind: 'bank', title: 'Virtual account', description: 'BCA, Mandiri, BNI, BRI · confirmed automatically', icon: 'catalogBankActive' },
  { kind: 'wallet', title: 'E-wallet', description: 'GoPay, OVO, DANA, ShopeePay', icon: 'catalogWallet' },
  { kind: 'card', title: 'Credit or debit card', description: 'Visa, Mastercard, JCB', icon: 'catalogCard' },
] as const;

function CheckoutForm({ course, previous }: { course: CatalogCourse; previous?: CatalogOrder }) {
  const settings = settingsOf(useProgressState());
  const { fullName, email } = settings.profile;
  const navigate = useNavigate();
  const toast = useToast();
  const [contact, setContact] = useState(previous?.contact ?? { name: fullName, email });
  const [method, setMethod] = useState<PayMethod>(() => {
    if (previous && previous.method.kind !== 'free') return previous.method;
    if (settings.billing.defaultMethod === 'card') return { kind: 'card', provider: 'Demo card' };
    return { kind: 'bank', provider: 'BCA' };
  });
  const [bank, setBank] = useState(method.kind === 'bank' ? method.provider : checkoutBanks[0]);
  const [wallet, setWallet] = useState(method.kind === 'wallet' ? method.provider : checkoutWallets[0]);
  const [code, setCode] = useState(previous ? previous.promo ?? '' : catalogPromo.code);
  const [promo, setPromo] = useState(previous ? !!previous.promo : true);
  const [promoError, setPromoError] = useState(false);
  const [terms, setTerms] = useState(false);
  const closeTerms = useCallback(() => setTerms(false), []);
  const amounts = checkoutAmount(course.price, promo);

  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!contact.name.trim() || !contact.email.trim()) {
      toast('Enter your full name and email before continuing');
      return;
    }
    const order = progressActions.placeCatalogOrder(course.id, method, { name: contact.name.trim(), email: contact.email.trim() }, promo);
    if (order) navigate(orderPath(order));
    else toast('Could not create an order. Try again or open My Courses.');
  };

  const changePromo = () => {
    if (promo) {
      setPromo(false);
      setCode('');
      setPromoError(false);
    } else if (code.trim().toUpperCase() === catalogPromo.code) {
      setPromo(true);
      setCode(catalogPromo.code);
      setPromoError(false);
    } else setPromoError(true);
  };

  return <CatalogPageFrame course={course} step="Checkout" resetKey={course.id + '/checkout'}>
    <CheckoutHeading title="Checkout" subtitle="One payment, then the course is yours. No subscription." />
    <form className="catalog-two-columns" id="catalog-checkout-form" onSubmit={submit}>
      <div className="catalog-checkout-stack">
        <CheckoutCard title="Billing details" subtitle="The receipt uses this email.">
          <div className="catalog-form-grid">
            <label className="catalog-form-field t-label">Full name<input value={contact.name} required autoComplete="name" maxLength={100}
              onChange={(event) => setContact({ ...contact, name: event.currentTarget.value })} /></label>
            <label className="catalog-form-field t-label">Email<input type="email" value={contact.email} required autoComplete="email" maxLength={254}
              onChange={(event) => setContact({ ...contact, email: event.currentTarget.value })} /></label>
          </div>
        </CheckoutCard>
        <CheckoutCard title="Payment method" subtitle="Choose how to pay. Virtual account and e-wallet confirm in the demo.">
          <fieldset className="catalog-payment-options" aria-label="Payment method">
            {paymentOptions.map(({ kind, title, description, icon }) => <div className="catalog-payment-option" key={kind}>
              <label className={`catalog-pay-choice${method.kind === kind ? ' is-selected' : ''}`}>
                <input type="radio" name="payment-method" value={kind} checked={method.kind === kind}
                  onChange={() => setMethod(kind === 'bank' ? { kind, provider: bank } : kind === 'wallet' ? { kind, provider: wallet } : { kind, provider: 'Demo card' })} />
                <span className="catalog-payment-label"><span className="t-label">{title}</span><span className="t-caption c-tertiary">{description}</span></span>
                <span className="catalog-pay-icon"><Icon name={icon} size={18} /></span>
              </label>
              {kind === 'bank' && method.kind === kind && <div className="catalog-method-chips" role="group" aria-label="Bank">
                <span className="t-caption c-tertiary">Bank</span>
                {checkoutBanks.map((provider) => <button type="button" key={provider} className="chip-btn catalog-chip t-label" aria-pressed={bank === provider}
                  onClick={() => { setBank(provider); setMethod({ kind: 'bank', provider }); }}><Icon name="catalogBankActive" />{provider}</button>)}
              </div>}
              {kind === 'wallet' && method.kind === kind && <div className="catalog-method-chips" role="group" aria-label="Wallet">
                <span className="t-caption c-tertiary">Wallet</span>
                {checkoutWallets.map((provider) => <button type="button" key={provider} className="chip-btn catalog-chip t-label" aria-pressed={wallet === provider}
                  onClick={() => { setWallet(provider); setMethod({ kind: 'wallet', provider }); }}><Icon name="catalogWallet" />{provider}</button>)}
              </div>}
              {kind === 'card' && method.kind === kind && <p className="catalog-card-note t-body-sm c-secondary">Demo card · •••• 4242. You do not need to enter card details.</p>}
            </div>)}
          </fieldset>
        </CheckoutCard>
        <CheckoutCard title="Promo code">
          <div className="catalog-promo">
            <label className="catalog-form-field t-label">Code<input value={code} maxLength={32} placeholder="Enter code" aria-invalid={promoError}
              readOnly={promo} onChange={(event) => { setCode(event.currentTarget.value); setPromoError(false); }}
              onKeyDown={(event) => { if (event.key === 'Enter') { event.preventDefault(); changePromo(); } }} /></label>
            <button className="btn t-button" type="button" onClick={changePromo}>{promo ? 'Remove' : 'Apply'}</button>
          </div>
          {promo && <p className="catalog-promo-notice t-body-sm c-success" role="status"><Icon name="catalogCheckGreen" size={16} />
            {catalogPromo.code} applied · {catalogPromo.percent}% off this course</p>}
          {promoError && <p className="t-body-sm c-error" role="alert">That promo code is unavailable.</p>}
        </CheckoutCard>
      </div>
      <CourseOrderSummary course={course} order={{ ...amounts, promo: promo ? catalogPromo.code : undefined }}>
        <button className="btn btn--primary t-button catalog-pay-submit" type="submit">Pay {money(amounts.total)}</button>
        <p className="catalog-terms t-caption c-tertiary">Demo payment. See the <button className="catalog-text-button" type="button" onClick={() => setTerms(true)}>Terms of Service</button>. Access starts after confirmation.</p>
      </CourseOrderSummary>
    </form>
    {terms && <Modal open onClose={closeTerms} title="Terms of Service" closeIcon="closeSecondary" className="catalog-preview-modal">
      <div className="catalog-preview-dialog"><p className="t-body c-secondary">This checkout simulates one-time enrollment in Naluree. The course, order and receipt are saved to this browser. No payment or email is sent.</p>
        <button type="button" className="btn btn--primary t-button" onClick={closeTerms}>Got it</button></div>
    </Modal>}
  </CatalogPageFrame>;
}

export function CheckoutPage() {
  const { courseId = '', checkoutStage } = useParams();
  const [params] = useSearchParams();
  const state = useProgressState();
  const course = findCatalogCourse(courseId);
  const orders = catalogOf(state).orders.filter((item) => item.courseId === courseId);
  const requested = params.get('order');
  const order = requested ? orders.find((item) => item.id === requested) : orders.at(-1);
  if (!course) return <CatalogMissing />;
  const refunded = order && !!settingsOf(state).billing.refunds[order.id];
  const complete = order && !refunded && (order.status === 'paid' || order.status === 'free');
  const enrolled = enrolledCoursesOf(state).some(({ id }) => id === courseId);
  if (checkoutStage === 'success' && complete) return <CheckoutSuccess course={course} order={order} />;
  if (enrolled && !complete) return <Navigate to={'/courses/' + courseId} replace />;
  if (complete) return <Navigate to={orderPath(order)} replace />;
  if (!course.price || checkoutStage && !order) return <Navigate to={catalogPath(courseId)} replace />;
  if (checkoutStage === 'payment' && order && !refunded) return <PaymentStatus course={course} order={order} key={order.id} />;
  if (checkoutStage) return <Navigate to={checkoutPath(courseId)} replace />;
  if (!requested && order?.status === 'pending') return <Navigate to={orderPath(order)} replace />;
  return <CheckoutForm key={`${courseId}/${order?.id ?? 'new'}`} course={course} previous={order} />;
}
