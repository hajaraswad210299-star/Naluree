export const catalogPromo = { code: 'NALUREE10', percent: 10 } as const;
export const checkoutBanks = ['BCA', 'Mandiri', 'BNI', 'BRI'] as const;
export const checkoutWallets = ['GoPay', 'OVO', 'DANA', 'ShopeePay'] as const;
export const paymentWindow = 24 * 60 * 60_000;

export type PaymentOption =
  | { kind: 'bank'; provider: (typeof checkoutBanks)[number] }
  | { kind: 'wallet'; provider: (typeof checkoutWallets)[number] }
  | { kind: 'card'; provider: 'Demo card' }
  | { kind: 'free'; provider: 'Free' };
export type CheckoutContact = { name: string; email: string };
export type CatalogOrder = {
  id: string;
  courseId: string;
  contact: CheckoutContact;
  method: PaymentOption;
  price: number;
  discount: number;
  promo?: string;
  status: 'pending' | 'paid' | 'free' | 'canceled';
  placedAt: number;
  endsAt: number;
  confirmedAt?: number;
};

export const checkoutAmount = (price: number, usePromo: boolean) => {
  const discount = usePromo ? Math.round(price * catalogPromo.percent / 100) : 0;
  return { price, discount, total: price - discount };
};

export const paymentName = ({ kind, provider }: PaymentOption) => kind === 'bank' ? `${provider} virtual account` : provider;
export const money = (amount: number) => `Rp ${amount.toLocaleString('id-ID')}`;
export const orderStatus = (order: CatalogOrder, now = Date.now()) =>
  order.status === 'pending' && now >= order.endsAt ? 'expired' : order.status;
