import { createRandom, DAY, pick, type Random } from '../../shared';
import type { Order, OrderStatus, StatusChange } from './model';

const FIRST_NAMES = ['Olena', 'Andrii', 'Iryna', 'Maksym', 'Sofiia', 'Yurii', 'Kateryna', 'Oleh', 'Daryna', 'Bohdan', 'Mariia', 'Vitalii', 'Yana', 'Roman', 'Nadiia', 'Pavlo'] as const;
const LAST_NAMES = ['Shevchuk', 'Melnyk', 'Kovalenko', 'Bondar', 'Tkachuk', 'Kravets', 'Oliinyk', 'Lysenko', 'Moroz', 'Rudenko', 'Savchuk', 'Petrenko', 'Hnatiuk', 'Klymenko', 'Marchuk', 'Poliak'] as const;
const CITIES = ['Kyiv', 'Lviv', 'Odesa', 'Dnipro', 'Kharkiv', 'Vinnytsia', 'Poltava', 'Chernivtsi'] as const;
const PRODUCTS = [
  ['Ash stool', 189_000], ['Oak desk', 1_450_000], ['Linen armchair', 1_120_000], ['Wall shelf', 245_000],
  ['Floor lamp', 368_000], ['Dining table', 2_190_000], ['Coat rack', 156_000], ['Bedside table', 412_000],
  ['Bookcase', 980_000], ['Wool rug', 635_000],
] as const;

const PATHS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  new: ['new'],
  packing: ['new', 'packing'],
  shipped: ['new', 'packing', 'shipped'],
  delivered: ['new', 'packing', 'shipped', 'delivered'],
  refunded: ['new', 'packing', 'shipped', 'delivered', 'refunded'],
  cancelled: ['new', 'cancelled'],
};

function statusForAge(random: Random, ageInDays: number): OrderStatus {
  const roll = random();
  if (roll < 0.05) return 'cancelled';
  if (ageInDays < 1) return roll < 0.7 ? 'new' : 'packing';
  if (ageInDays < 3) return roll < 0.2 ? 'new' : roll < 0.55 ? 'packing' : 'shipped';
  if (ageInDays < 7) return roll < 0.5 ? 'shipped' : 'delivered';
  return roll < 0.09 ? 'refunded' : 'delivered';
}

export function generateOrder(random: Random, id: number, createdAt: number, now: number, status?: OrderStatus): Order {
  const lines = Array.from({ length: 1 + Math.floor(random() * 3) }, () => {
    const [product, unitPrice] = pick(random, PRODUCTS);
    return { product, unitPrice, quantity: random() < 0.75 ? 1 : 2 };
  });
  const finalStatus = status ?? statusForAge(random, (now - createdAt) / DAY);
  const path = PATHS[finalStatus];
  const step = Math.min(DAY * 0.9, (now - createdAt) / path.length);
  const history: StatusChange[] = path.map((value, index) => ({ status: value, at: createdAt + index * step }));
  return {
    id,
    customer: `${pick(random, FIRST_NAMES)} ${pick(random, LAST_NAMES)}`,
    city: pick(random, CITIES),
    createdAt,
    status: finalStatus,
    lines,
    total: lines.reduce((sum, { quantity, unitPrice }) => sum + quantity * unitPrice, 0),
    history,
  };
}

/** Newest first. */
export function generateOrders(count: number, now: number, seed = 7): Order[] {
  const random = createRandom(seed);
  const spanInDays = 90;
  const ages = Array.from({ length: count }, () => {
    const day = Math.floor(random() * spanInDays);
    // A weekly rhythm and mild growth make the chart look like a shop, not like noise.
    const isQuietDay = day % 7 === 2 || day % 7 === 3;
    const isSkipped = random() < (isQuietDay ? 0.45 : 0) + (day / spanInDays) * 0.35;
    return (isSkipped ? Math.floor(random() * spanInDays * 0.6) : day) * DAY + random() * DAY * 0.6;
  }).sort((a, b) => a - b);
  return ages.map((age, index) => generateOrder(random, 10_000 + count - index, now - age, now));
}
