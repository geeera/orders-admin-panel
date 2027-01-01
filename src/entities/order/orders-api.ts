import { inject, Injectable, InjectionToken } from '@angular/core';
import { canMove, type Order, type OrderStatus, type Role, withStatus } from './model';
import { generateOrders } from './generate-orders';

export class ApiError extends Error {
  override readonly name = 'ApiError';
}

export interface StatusUpdate {
  readonly id: number;
  /** Status the client believes the order has; a mismatch means somebody else changed it. */
  readonly from: OrderStatus;
  readonly to: OrderStatus;
}

export interface OrdersApi {
  list(): Promise<readonly Order[]>;
  /** All or nothing: a single invalid update rejects the batch. */
  changeStatus(role: Role, updates: readonly StatusUpdate[]): Promise<readonly Order[]>;
  /** Returns orders to an earlier snapshot of their status. */
  undo(role: Role, updates: readonly StatusUpdate[]): Promise<readonly Order[]>;
}

export const ORDERS_API = new InjectionToken<OrdersApi>('ORDERS_API', {
  providedIn: 'root',
  factory: () => inject(DemoOrdersApi),
});

/** Stands in for a backend: it has latency, checks rights itself and can be taken offline. */
@Injectable({ providedIn: 'root' })
export class DemoOrdersApi implements OrdersApi {
  private readonly orders = new Map<number, Order>();
  latency = 350;
  isOffline = false;

  async list(): Promise<readonly Order[]> {
    if (this.orders.size === 0) for (const order of generateOrders(12_000, Date.now())) this.orders.set(order.id, order);
    return [...this.orders.values()];
  }

  async changeStatus(role: Role, updates: readonly StatusUpdate[]): Promise<readonly Order[]> {
    await this.respond();
    return this.apply(updates, ({ from, to }) => canMove(role, from, to), (order, to) => withStatus(order, to, Date.now()));
  }

  async undo(role: Role, updates: readonly StatusUpdate[]): Promise<readonly Order[]> {
    await this.respond();
    return this.apply(
      updates,
      ({ from, to }) => canMove(role, to, from),
      (order, to) => ({ ...order, status: to, history: order.history.slice(0, -1) }),
    );
  }

  /** Used by the live feed of the demo. */
  add(order: Order): void {
    this.orders.set(order.id, order);
  }

  private async respond(): Promise<void> {
    await new Promise((resolve) => setTimeout(resolve, this.latency));
    if (this.isOffline) throw new ApiError('The server did not answer.');
  }

  private apply(
    updates: readonly StatusUpdate[],
    isAllowed: (update: StatusUpdate) => boolean,
    change: (order: Order, to: OrderStatus) => Order,
  ): readonly Order[] {
    const changed = updates.map((update) => {
      const order = this.orders.get(update.id);
      if (!order || order.status !== update.from) throw new ApiError('Someone else has already changed this order.');
      if (!isAllowed(update)) throw new ApiError('Your role does not allow this.');
      return change(order, update.to);
    });
    for (const order of changed) this.orders.set(order.id, order);
    return changed;
  }
}
