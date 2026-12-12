import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { Icon, useToast } from '../../components/ui';
import type { CatalogCourse } from '../../data/catalog';
import { money, orderStatus, paymentWindow, type CatalogOrder } from '../../data/catalogCheckout';
import { formatDate } from '../../lib/format';
import { progressActions } from '../../lib/progressStore';
import { CatalogPageFrame, checkoutPath, CheckoutHeading, CheckoutCard, CourseOrderSummary, orderPath, orderPaymentLabel } from './catalogUi';

const demoAccount = '0000 0812 3456 7890';

function TransferHelp({ order }: { order: CatalogOrder }) {
  const bank = order.method.kind === 'bank';
  const bca = order.method.provider === 'BCA';
  const channels = bank ? bca ? ['m-BCA', 'KlikBCA', 'ATM'] : ['Mobile banking', 'Internet banking', 'ATM'] : [order.method.provider + ' app'];
  const [selected, select] = useState(channels[0]);
  const instructions = bank ? [
    selected === 'ATM' ? `Open the transfer menu at an ATM for ${order.method.provider}` : `Open ${selected} and find Transfer`,
    selected === 'm-BCA' ? 'Choose m-Transfer, then BCA Virtual Account' : `Choose ${order.method.provider} Virtual Account`,
    'In a live checkout, enter the assigned virtual account and review the merchant name.',
    `Review the total of ${money(order.price - order.discount)}. Use the confirmation button below in this demo.`,
  ] : [
    `Open the ${order.method.provider} app in a live checkout.`,
    'Review the amount and return to Naluree. Use the confirmation button here to finish this demo.',
  ];
  return <CheckoutCard title="How to pay">
    <div className="catalog-help-tabs" role="group" aria-label="Payment channel">
      {channels.map((channel) => <button type="button" className="t-label-sm" key={channel} aria-pressed={channel === selected}
        onClick={() => select(channel)}>{channel}</button>)}
    </div>
    <ol className="catalog-how-to">
      {instructions.map((item, index) => <li key={item} className="t-body"><span className="t-label-sm">{index + 1}</span>{item}</li>)}
    </ol>
  </CheckoutCard>;
}

export function PaymentStatus({ course, order }: { course: CatalogCourse; order: CatalogOrder }) {
  const navigate = useNavigate();
  const toast = useToast();
  const [now, setNow] = useState(Date.now);
  useEffect(() => {
    const refresh = () => setNow(Date.now());
    const timer = window.setInterval(refresh, 1000);
    window.addEventListener('focus', refresh);
    return () => { window.clearInterval(timer); window.removeEventListener('focus', refresh); };
  }, [order.id]);
  const status = orderStatus(order, now);
  const expired = status === 'expired' || status === 'canceled';
  const bank = order.method.kind === 'bank';
  const date = new Date(order.placedAt + paymentWindow);
  const deadline = `${formatDate(date, { weekday: 'short', month: 'short', day: 'numeric' })} at ${date.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`;
  const remaining = Math.max(0, Math.floor((order.endsAt - now) / 60_000));
  const summary = `${Math.floor(remaining / 60)}h ${remaining % 60}m left`;
  const total = order.price - order.discount;
  const actionUrl = `${checkoutPath(course.id)}?order=${encodeURIComponent(order.id)}`;
  const confirm = () => {
    if (progressActions.confirmCatalogPayment(order.id)) navigate(`${checkoutPath(course.id)}/success?order=${encodeURIComponent(order.id)}`, { replace: true });
    else setNow(Date.now());
  };
  const retry = () => {
    const next = progressActions.placeCatalogOrder(course.id, order.method, order.contact, !!order.promo);
    if (next) navigate(orderPath(next), { replace: true });
    else toast('Could not restart this order');
  };
  const copy = async (value: string) => {
    try { await navigator.clipboard.writeText(value); toast('Copied'); }
    catch { toast('Select the value to copy it manually'); }
  };
  return <CatalogPageFrame course={course} step="Payment" resetKey={order.id}>
    <CheckoutHeading title={expired ? 'Payment time ran out' : 'Complete your payment'} subtitle={expired
      ? `This payment expired on ${deadline}. Nothing was charged.`
      : `Confirm before ${deadline}. This is a demo payment.`} />
    <div className="catalog-two-columns">
      <div className="catalog-checkout-stack">
        <section className="catalog-panel catalog-payment-status">
          <span className={`catalog-payment-tag t-label-sm${expired ? ' is-expired' : ''}`}><Icon name={expired ? 'catalogExpired' : 'catalogWaiting'} size={12} />
            {expired ? 'Expired' : `Waiting for payment · ${summary}`}</span>
          <div><h2 className="t-h5">{orderPaymentLabel(order)}</h2>
            <p className="t-body-sm c-secondary">{expired ? 'This order can no longer accept payment' :
              bank ? order.method.provider === 'BCA' ? 'Pay from m-BCA, KlikBCA or any BCA ATM in a live checkout' : `${order.method.provider} demo virtual account` : `${order.method.provider} demo payment`}</p></div>
          <div className="catalog-form-grid">
            <div className="catalog-payment-data"><span><span className="t-caption c-tertiary">{bank ? 'Virtual account number' : 'Order number'}</span>
              <strong className={`t-h5${expired ? ' catalog-strike' : ''}`}>{bank ? demoAccount : order.id}</strong></span>
              {!expired && <button type="button" className="btn t-button" aria-label={bank ? 'Copy virtual account number' : 'Copy order number'}
                onClick={() => void copy(bank ? demoAccount.replaceAll(' ', '') : order.id)}><Icon name="catalogCopy" size={16} />Copy</button>}</div>
            <div className="catalog-payment-data"><span><span className="t-caption c-tertiary">{bank ? 'Amount to transfer' : 'Payment amount'}</span>
              <strong className={`t-h5${expired ? ' catalog-strike' : ''}`}>{money(total)}</strong></span>
              {!expired && <button type="button" className="btn t-button" aria-label="Copy amount" onClick={() => void copy(String(total))}><Icon name="catalogCopy" size={16} />Copy</button>}</div>
          </div>
          <p className="catalog-promo-notice t-body-sm c-secondary"><Icon name="catalogPaymentNote" size={14} />
            {expired ? `Your order ${order.id} was canceled.${order.promo ? ` The promo code ${order.promo} still works.` : ''}` : `Amount to confirm: ${money(total)}. No actual transfer is needed.`}</p>
        </section>
        {!expired && <TransferHelp key={order.id} order={order} />}
        <div className="catalog-payment-actions">
          {expired ? <><button type="button" className="btn btn--primary t-button" onClick={retry}><Icon name="catalogRetry" size={16} />Try again with {order.method.provider}</button>
            <Link className="btn t-button" to={actionUrl}>Choose another method</Link></> :
            <><Link className="btn t-button" to={actionUrl}>Change payment method</Link>
              <button type="button" className="btn catalog-link-btn t-button" onClick={confirm}>I've paid, check now</button></>}
        </div>
      </div>
      <CourseOrderSummary course={course} order={order} />
    </div>
  </CatalogPageFrame>;
}
