import { useState, type FormEvent } from 'react';
import { DropdownField, Icon, useToast } from '../../components/ui';
import { enrolledCourses } from '../../data/courses';
import { catalogEnrollment, findCatalogCourse } from '../../data/catalog';
import { demoNow } from '../../data/dashboard';
import { refundDeadline, type BillingPurchase, type PaymentMethod, type SettingsPreferences } from '../../data/settings';
import { downloadReceiptPdf } from '../../lib/fileDownloads';
import { billingPurchasesOf, enrolledCoursesOf, progressActions, settingsOf, useProgressState } from '../../lib/progressStore';
import { SettingsCard, SettingsDialog, SettingsRow, useDialogClose } from './settingsUi';

type Purchase = BillingPurchase;
type BillingDialog = { kind: 'receipt' | 'refund'; purchase: Purchase } | { kind: 'add' } | { kind: 'remove'; method: PaymentMethod };
const rupiah = (amount: number) => `Rp ${amount.toLocaleString('id-ID')}`;
const dateOnly = (date: Date) => date.toLocaleDateString('en-US', { month: 'short', day: 'numeric', year: 'numeric' });
const dateWithDay = (date: Date) => date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric', year: 'numeric' });
const dayWithoutYear = (date: Date) => date.toLocaleDateString('en-US', { weekday: 'short', month: 'short', day: 'numeric' });
const clock = (date: Date) => date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' });
const courseOf = (purchase: Purchase) => enrolledCourses.find(({ id }) => id === purchase.courseId) ??
  catalogEnrollment(findCatalogCourse(purchase.courseId)!, purchase.date.getTime());

function ReceiptCourse({ purchase, detail }: { purchase: Purchase; detail: string }) {
  const course = courseOf(purchase);
  return <div className="settings-receipt-course">
    <img src={course.cover} alt="" width={48} height={48} />
    <div className="settings-row__label"><p className="t-label">{course.title}</p><p className="t-caption c-tertiary">{detail}</p></div>
    <span className="t-label">{rupiah(purchase.amount)}</span>
  </div>;
}

function ReceiptFacts({ facts, total }: { facts: [string, string][]; total: [string, string] }) {
  return <dl className="settings-receipt-facts">
    {facts.map(([label, value]) => <div key={label}><dt>{label}</dt><dd>{value}</dd></div>)}
    <div className="settings-receipt-total"><dt>{total[0]}</dt><dd className="t-label">{total[1]}</dd></div>
  </dl>;
}

function Receipt({ purchase, account, close }: { purchase: Purchase; account: SettingsPreferences['profile']; close: () => void }) {
  const course = courseOf(purchase);
  const [busy, setBusy] = useState(false);
  const toast = useToast();
  const amount = rupiah(purchase.amount);
  const email = purchase.buyer?.email ?? account.email;
  const billedTo = `${purchase.buyer?.name ?? account.fullName} · ${email}`;
  const discount = (purchase.originalPrice ?? purchase.amount) - purchase.amount;
  const facts: [string, string][] = [['Billed to', billedTo], ['Payment method', purchase.method],
    ['Course price', rupiah(purchase.originalPrice ?? purchase.amount)], ['Discount', discount ? `${purchase.promo ?? 'Promo'} (−${rupiah(discount)})` : '—']];
  const lines = [purchase.id, course.title, `${dateWithDay(purchase.date)} · ${clock(purchase.date)}`, ...facts.map(([k, v]) => `${k}: ${v}`), `Total paid: ${amount}`];
  const emailLink = `mailto:${encodeURI(email)}?subject=${encodeURIComponent(`Naluree receipt ${purchase.id}`)}&body=${encodeURIComponent(lines.join('\n'))}`;
  const pdf = async () => {
    setBusy(true);
    try {
      await downloadReceiptPdf(purchase.id, lines);
    } catch {
      toast('Could not download the receipt');
    } finally {
      setBusy(false);
    }
  };
  return <SettingsDialog title="Receipt" detail={`${course.title} · one-time payment`} close={close} width={560} footer={<>
    <a className="btn t-button" href={emailLink}>Email it to me</a>
    <button className="btn btn--primary t-button" disabled={busy} onClick={() => void pdf()}><Icon name="certDownloadWhite" />{busy ? 'Preparing PDF…' : 'Download PDF'}</button>
  </>}>
    <div className="settings-receipt-id">
      <div><p className="t-h5">{purchase.id}</p><p className="t-caption c-tertiary">{dateWithDay(purchase.date)} · {clock(purchase.date)}</p></div>
      <span className="settings-badge settings-badge--success t-label-sm"><Icon name="certValid" size={12} />Paid</span>
    </div>
    <ReceiptCourse purchase={purchase} detail={`${course.instructor} · ${course.lessons} lessons · lifetime access`} />
    <ReceiptFacts facts={facts} total={['Total paid', amount]} />
    <p className="t-caption c-tertiary">Naluree Academy · Jakarta, Indonesia</p>
  </SettingsDialog>;
}

const reasons = ["The course isn't what I expected", 'I bought the wrong course', 'I had technical problems', 'Other'].map((value) => ({ value, label: value }));

function Refund({ purchase, close }: { purchase: Purchase; close: () => void }) {
  const [reason, setReason] = useState(reasons[0].value);
  const [notes, setNotes] = useState('');
  const state = useProgressState();
  const course = courseOf(purchase);
  const toast = useToast();
  const completed = Math.max(state.completed[course.id] ?? 0, Math.round(course.progress / 100 * course.lessons));
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (progressActions.requestCourseRefund(purchase.id, reason, notes.trim())) {
      toast('Refund requested · saved in this demo');
      close();
    } else toast('This purchase is no longer eligible');
  };
  return <SettingsDialog title="Request a refund" detail="30-day money-back guarantee" width={560} close={close} footer={<>
    <button className="btn t-button" onClick={close}>Keep the course</button>
    <button className="btn settings-btn-danger t-button" form="settings-refund-form" type="submit">Request refund</button>
  </>}>
    <ReceiptCourse purchase={purchase} detail={`Paid ${dayWithoutYear(purchase.date)} · ${purchase.method} · eligible until ${refundDeadline(purchase.date).toLocaleDateString('en-US', { month: 'short', day: 'numeric' })}`} />
    <form id="settings-refund-form" className="settings-form" onSubmit={submit}>
      <div className="settings-field"><label className="t-label" htmlFor="settings-refund-reason">Reason</label><DropdownField id="settings-refund-reason" label="Reason" value={reason}
        options={reasons} onChange={setReason} /></div>
      <label className="settings-field t-label">Anything else?<textarea rows={3} placeholder="Tell us what was missing (optional)" value={notes} maxLength={1000} onChange={(event) => setNotes(event.currentTarget.value)} /></label>
      <div className="settings-refund-warning">
        <Icon name="settingsRefundWarning" />
        <div><p className="t-label">You lose access right away</p><p className="t-body-sm">Your progress (lesson {completed} of {course.lessons}) and assignment work in this course are removed from this demo. No money is moved.</p></div>
      </div>
      <ReceiptFacts facts={[[ 'Refund to', purchase.methodDetail ], ['Arrives', '3–5 business days']]} total={['Refund amount', rupiah(purchase.amount)]} />
    </form>
  </SettingsDialog>;
}

const paymentProviders = [{ id: 'card', label: 'Card' }, { id: 'ovo', label: 'OVO' }, { id: 'dana', label: 'DANA' }, { id: 'shopeepay', label: 'ShopeePay' }, { id: 'gopay', label: 'GoPay' }];

function AddPayment({ settings, close }: { settings: SettingsPreferences; close: () => void }) {
  const [provider, setProvider] = useState(paymentProviders[0]);
  const [makeDefault, setMakeDefault] = useState(true);
  const toast = useToast();
  const card = provider.id === 'card';
  const submit = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    const id = provider.id;
    const method = { id, name: card ? 'Demo card' : provider.label, detail: card ? 'Test card · •••• 4242' : 'Demo wallet' };
    progressActions.updateSettings((current) => ({ ...current, billing: {
      ...current.billing, methods: [...current.billing.methods.filter((item) => item.id !== id), method],
      defaultMethod: makeDefault ? id : current.billing.defaultMethod,
    } }));
    toast('Demo payment method saved');
    close();
  };
  return <SettingsDialog title="Add payment method" detail="Choose a sample payment method for this demo." width={560} close={close} footer={<>
    <button className="btn t-button" onClick={close}>Cancel</button>
    <button className="btn btn--primary t-button" type="submit" form="settings-payment-form">{card ? 'Save card' : `Save ${provider.label}`}</button>
  </>}>
    <form id="settings-payment-form" className="settings-form" onSubmit={submit}>
      <div role="group" aria-label="Payment method" className="settings-field">
        <p className="t-label">Method</p>
        <div className="settings-payment-options">
          {paymentProviders.map((option) => {
            const linked = settings.billing.methods.some(({ id }) => id === option.id) && option.id !== 'card';
            return <button key={option.id} type="button" className="settings-payment-option t-label-sm" disabled={linked} aria-pressed={provider.id === option.id} onClick={() => setProvider(option)}>
              {option.id === 'card' && <Icon name="settingsBillingActive" size={14} />}{option.label}{linked ? ' · linked' : ''}
            </button>;
          })}
        </div>
      </div>
      {card && <>
        <label className="settings-field t-label">Card number<span className="settings-card-input"><Icon name="settingsPaymentCard" /><input readOnly value="4242 4242 4242 4242" /></span></label>
        <div className="settings-form__split">
          <label className="settings-field t-label">Expiry<input readOnly value="08 / 29" /></label>
          <label className="settings-field t-label">CVC<input type="password" readOnly value="123" /></label>
        </div>
        <label className="settings-field t-label">Name on card<input readOnly value={settings.profile.fullName} /></label>
      </>}
      <label className="settings-check t-body"><input type="checkbox" checked={makeDefault} onChange={(event) => setMakeDefault(event.currentTarget.checked)} />Use as default for one-click checkout</label>
    </form>
  </SettingsDialog>;
}

export function BillingSettings() {
  const progress = useProgressState();
  const settings = settingsOf(progress);
  const [dialog, setDialog] = useState<BillingDialog>();
  const toast = useToast();
  const close = useDialogClose(setDialog);
  const { methods, refunds, defaultMethod } = settings.billing;
  const purchases = billingPurchasesOf(progress);
  const courses = enrolledCoursesOf(progress);
  const eligible = purchases.filter((item) => refundDeadline(item.date) >= demoNow || refunds[item.id]);
  const expired = purchases.filter((item) => !eligible.includes(item));
  const free = courses.filter((course) => !purchases.some((item) => item.courseId === course.id));
  const paidCount = courses.filter((course) => purchases.some((item) => item.courseId === course.id)).length;
  const total = purchases.reduce((sum, item) => sum + item.amount, 0);
  return <>
    <div className="settings-billing-stats">
      {[
        ['Paid courses', paidCount, `of your ${courses.length} courses`],
        ['Total spent', rupiah(total), `since ${dateOnly(purchases.at(-1)!.date)}`],
        ['Free courses', free.length, free.map(({ title }) => title.split(' ').slice(0, title.startsWith('Business') ? 2 : 1).join(' ')).join(', ')],
      ].map(([title, value, detail]) => <div key={title} className="settings-billing-stat">
        <p className="t-caption c-tertiary">{title}</p><p className="t-h4">{value}</p><p className="t-body-sm c-secondary">{detail}</p>
      </div>)}
    </div>
    <SettingsCard title="Purchase history" detail={`One-time payments. Receipts go to ${settings.profile.email}`}>
      {purchases.map((purchase) => <SettingsRow className="settings-purchase" key={purchase.id} title={courseOf(purchase).title} detail={`${dateWithDay(purchase.date)} · ${purchase.id}`}>
        <span className="t-body-sm c-secondary">{purchase.method}</span>
        <span className="t-label">{rupiah(purchase.amount)}</span>
        <button className="btn t-button settings-btn-sm settings-link-btn" aria-label={`Receipt for ${courseOf(purchase).title}`} onClick={() => setDialog({ kind: 'receipt', purchase })}>
          <Icon name="settingsReceiptLink" />Receipt
        </button>
      </SettingsRow>)}
    </SettingsCard>
    <SettingsCard title="Refunds" detail="Every paid course has a 30-day money-back guarantee">
      {eligible.map((purchase) => {
        const refund = refunds[purchase.id];
        const date = refund && new Date(refund.requestedAt);
        const arrival = date && new Date(date.getFullYear(), date.getMonth(), date.getDate() + 7);
        return <SettingsRow key={purchase.id} title={courseOf(purchase).title} detail={date && arrival
          ? `${rupiah(purchase.amount)} back to ${purchase.method} · requested ${dayWithoutYear(date)} · arrives by ${dayWithoutYear(arrival)}`
          : `Eligible until ${dateWithDay(refundDeadline(purchase.date))}`}>
          {refund ? <span className="settings-badge t-label-sm">Refund in progress</span> :
            <button className="btn t-button settings-btn-sm" onClick={() => setDialog({ kind: 'refund', purchase })}>Request refund</button>}
        </SettingsRow>;
      })}
      {expired.length > 0 && <SettingsRow title={expired.map((purchase) => courseOf(purchase).title).join(' · ')} detail="Past the 30-day window" />}
    </SettingsCard>
    <SettingsCard title="Saved payment methods" detail="Used for one-click checkout. Virtual accounts are created fresh each time.">
      {methods.length ? methods.map((method) => <SettingsRow title={method.name} detail={`${method.detail}${method.id === defaultMethod && method.id !== 'gopay' ? ' · Default' : ''}`} key={method.id}>
        <button className="btn t-button settings-btn-sm settings-link-btn" aria-label={`Remove ${method.name}`} onClick={() => setDialog({ kind: 'remove', method })}>Remove</button>
      </SettingsRow>) : <SettingsRow title="No saved payment methods" />}
      <div className="settings-card__actions"><button className="btn t-button settings-btn-sm" onClick={() => setDialog({ kind: 'add' })}>
        <Icon name="settingsPaymentAdd" />Add payment method
      </button></div>
    </SettingsCard>
    {dialog?.kind === 'receipt' && <Receipt purchase={dialog.purchase} account={settings.profile} close={close} />}
    {dialog?.kind === 'refund' && <Refund purchase={dialog.purchase} close={close} />}
    {dialog?.kind === 'add' && <AddPayment settings={settings} close={close} />}
    {dialog?.kind === 'remove' && <SettingsDialog title="Remove payment method" detail={`Remove ${dialog.method.name} from this demo?`} close={close} footer={<>
      <button className="btn t-button" onClick={close}>Cancel</button>
      <button className="btn t-button settings-btn-danger" onClick={() => {
        progressActions.updateSettings((current) => ({ ...current, billing: { ...current.billing,
          methods: current.billing.methods.filter((method) => method.id !== dialog.method.id),
          defaultMethod: current.billing.defaultMethod === dialog.method.id ? undefined : current.billing.defaultMethod,
        } }));
        close();
        toast('Payment method removed');
      }}>Remove</button>
    </>}><></></SettingsDialog>}
  </>;
}
