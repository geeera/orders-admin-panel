import { expect, it } from 'vitest';
import { shiftDay, startOfDay } from '../../shared';
import { generateOrders } from './generate-orders';
import { canMove, nextStatuses, type Order } from './model';
import { countByStatus, INITIAL_QUERY, matchOrders, revenueByDay, sortOrders } from './query';

const now = new Date(2027, 0, 15, 12).getTime();
const order = (overrides: Partial<Order>): Order => ({
  id: 1, customer: 'Olena Moroz', city: 'Lviv', createdAt: now, status: 'new', lines: [], total: 100, history: [], ...overrides,
});

it('finds orders by any mix of number, name and city', () => {
  const orders = [order({ id: 10_001 }), order({ id: 10_002, city: 'Kyiv' })];
  expect(matchOrders(orders, { ...INITIAL_QUERY, search: 'lviv olena' })).toHaveLength(1);
  expect(matchOrders(orders, { ...INITIAL_QUERY, search: '#10002' })).toHaveLength(1);
});

it('limits the result to the chosen local day', () => {
  const today = startOfDay(now);
  const orders = [order({ createdAt: today }), order({ createdAt: today - 1 }), order({ createdAt: shiftDay(today, 1) })];
  expect(matchOrders(orders, { ...INITIAL_QUERY, day: today })).toHaveLength(1);
});

it('sorts without changing the source array', () => {
  const orders = [order({ id: 1, total: 5 }), order({ id: 2, total: 9 })];
  expect(sortOrders(orders, { ...INITIAL_QUERY, sortKey: 'total' }).map(({ id }) => id)).toEqual([2, 1]);
  expect(orders[0]?.id).toBe(1);
});

it('leaves cancelled and refunded orders out of the revenue', () => {
  const orders = [order({ total: 5 }), order({ total: 7, status: 'cancelled' }), order({ total: 9, status: 'refunded' })];
  const days = revenueByDay(orders, 3, now);
  expect(days).toHaveLength(3);
  expect(days.at(-1)).toMatchObject({ total: 5, orders: 1 });
});

it('generates the same consistent orders for the same seed', () => {
  const orders = generateOrders(500, now);
  expect(generateOrders(500, now)).toEqual(orders);
  expect(new Set(orders.map(({ id }) => id)).size).toBe(500);
  for (const { total, lines, status, history } of orders) {
    expect(total).toBe(lines.reduce((sum, line) => sum + line.quantity * line.unitPrice, 0));
    expect(history.at(-1)?.status).toBe(status);
  }
  expect(Object.values(countByStatus(orders)).reduce((a, b) => a + b)).toBe(500);
});

it('allows refunds to the owner only, and only after delivery', () => {
  expect(canMove('owner', 'delivered', 'refunded')).toBe(true);
  expect(canMove('owner', 'new', 'refunded')).toBe(false);
  expect(canMove('manager', 'delivered', 'refunded')).toBe(false);
  expect(nextStatuses('viewer', 'new')).toEqual([]);
});
