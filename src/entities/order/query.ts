import { shiftDay, startOfDay } from '../../shared';
import { isRevenue, type Order, ORDER_STATUSES, type OrderStatus } from './model';

export type SortKey = 'createdAt' | 'customer' | 'total';

export interface OrderQuery {
  readonly search: string;
  readonly status: OrderStatus | null;
  /** Start of the selected day, or null for the whole period. */
  readonly day: number | null;
  readonly sortKey: SortKey;
  readonly isDescending: boolean;
}

export const INITIAL_QUERY: OrderQuery = { search: '', status: null, day: null, sortKey: 'createdAt', isDescending: true };

const normalize = (text: string): string => text.trim().toLowerCase().replace(/^#/, '');

/** Applies everything except the status, so that the status tabs can show their own counts. */
export function matchOrders(orders: readonly Order[], { search, day }: OrderQuery): readonly Order[] {
  const words = normalize(search).split(/\s+/).filter(Boolean);
  if (words.length === 0 && day === null) return orders;
  const dayEnd = day === null ? 0 : shiftDay(day, 1);
  return orders.filter((order) => {
    if (day !== null && (order.createdAt < day || order.createdAt >= dayEnd)) return false;
    const text = `${order.id} ${order.customer} ${order.city}`.toLowerCase();
    return words.every((word) => text.includes(word));
  });
}

export function sortOrders(orders: readonly Order[], { sortKey, isDescending }: OrderQuery): readonly Order[] {
  const direction = isDescending ? -1 : 1;
  return [...orders].sort((a, b) => {
    const order = sortKey === 'customer' ? a.customer.localeCompare(b.customer) : a[sortKey] - b[sortKey];
    return (order || a.id - b.id) * direction;
  });
}

export function countByStatus(orders: readonly Order[]): Readonly<Record<OrderStatus, number>> {
  const counts = Object.fromEntries(ORDER_STATUSES.map((status) => [status, 0])) as Record<OrderStatus, number>;
  for (const { status } of orders) counts[status] += 1;
  return counts;
}

export interface DailyRevenue {
  readonly day: number;
  readonly total: number;
  readonly orders: number;
}

export function revenueByDay(orders: readonly Order[], days: number, now: number): readonly DailyRevenue[] {
  const today = startOfDay(now);
  const buckets = new Map<number, { total: number; orders: number }>();
  for (let offset = days - 1; offset >= 0; offset -= 1) buckets.set(shiftDay(today, -offset), { total: 0, orders: 0 });
  for (const order of orders) {
    const bucket = isRevenue(order) ? buckets.get(startOfDay(order.createdAt)) : undefined;
    if (!bucket) continue;
    bucket.total += order.total;
    bucket.orders += 1;
  }
  return [...buckets].map(([day, bucket]) => ({ day, ...bucket }));
}
