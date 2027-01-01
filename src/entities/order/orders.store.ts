import { computed, inject, Injectable, signal } from '@angular/core';
import { canMove, type Order, type OrderStatus, type Role, STATUS_LABELS, withStatus } from './model';
import { ApiError, ORDERS_API, type StatusUpdate } from './orders-api';
import { countByStatus, INITIAL_QUERY, matchOrders, type OrderQuery, revenueByDay, type SortKey, sortOrders } from './query';

export interface Notice {
  readonly text: string;
  readonly isError: boolean;
  readonly undo: readonly StatusUpdate[] | null;
}

const CHART_DAYS = 30;

@Injectable({ providedIn: 'root' })
export class OrdersStore {
  private readonly api = inject(ORDERS_API);
  private readonly orders = signal<readonly Order[]>([]);

  readonly query = signal<OrderQuery>(INITIAL_QUERY);
  readonly role = signal<Role>('manager');
  readonly activeId = signal<number | null>(null);
  readonly selectedIds = signal<ReadonlySet<number>>(new Set());
  readonly pendingIds = signal<ReadonlySet<number>>(new Set());
  readonly notice = signal<Notice | null>(null);
  readonly isLoaded = signal(false);

  private readonly matched = computed(() => matchOrders(this.orders(), this.query()));
  readonly counts = computed(() => countByStatus(this.matched()));
  readonly matchedCount = computed(() => this.matched().length);
  readonly visible = computed(() => {
    const query = this.query();
    const { status } = query;
    return sortOrders(status ? this.matched().filter((order) => order.status === status) : this.matched(), query);
  });
  readonly revenue = computed(() => revenueByDay(this.orders(), CHART_DAYS, Date.now()));
  readonly active = computed(() => this.orders().find(({ id }) => id === this.activeId()) ?? null);
  readonly selected = computed(() => this.orders().filter(({ id }) => this.selectedIds().has(id)));

  async load(): Promise<void> {
    try {
      this.orders.set(await this.api.list());
      this.activeId.set(this.orders()[0]?.id ?? null);
      this.isLoaded.set(true);
    } catch (error) {
      this.report(error, 'Could not load the orders.');
    }
  }

  patchQuery(patch: Partial<OrderQuery>): void {
    this.query.update((query) => ({ ...query, ...patch }));
    // Hidden rows must not stay selected, otherwise a bulk action would touch orders nobody sees.
    this.selectedIds.set(new Set());
  }

  sortBy(sortKey: SortKey): void {
    const { sortKey: current, isDescending } = this.query();
    this.query.update((query) => ({ ...query, sortKey, isDescending: current === sortKey ? !isDescending : sortKey !== 'customer' }));
  }

  toggleSelected(id: number): void {
    this.selectedIds.update((ids) => {
      const next = new Set(ids);
      if (!next.delete(id)) next.add(id);
      return next;
    });
  }

  toggleAll(): void {
    const visible = this.visible();
    const areAllSelected = visible.length > 0 && visible.length === this.selectedIds().size;
    this.selectedIds.set(new Set(areAllSelected ? [] : visible.map(({ id }) => id)));
  }

  /** Orders that cannot make the move are left out instead of failing the whole batch. */
  async move(ids: Iterable<number>, to: OrderStatus): Promise<void> {
    const wanted = new Set(ids);
    const role = this.role();
    const pending = this.pendingIds();
    const updates = this.orders()
      .filter((order) => wanted.has(order.id) && !pending.has(order.id) && canMove(role, order.status, to))
      .map(({ id, status }) => ({ id, from: status, to }));
    if (updates.length === 0) return;

    const isDone = await this.commit(updates, () => this.api.changeStatus(role, updates), (order) => withStatus(order, to, Date.now()));
    if (!isDone) return;
    this.selectedIds.set(new Set());
    const subject = updates.length === 1 ? `Order #${updates[0]!.id}` : `${updates.length} orders`;
    this.notice.set({
      text: `${subject}: ${STATUS_LABELS[to].toLowerCase()}`,
      isError: false,
      undo: updates.map(({ id, from }) => ({ id, from: to, to: from })),
    });
  }

  async undo(): Promise<void> {
    const updates = this.notice()?.undo;
    if (!updates) return;
    this.notice.set(null);
    const targets = new Map(updates.map(({ id, to }) => [id, to]));
    const isDone = await this.commit(updates, () => this.api.undo(this.role(), updates), (order) => ({
      ...order, status: targets.get(order.id) ?? order.status, history: order.history.slice(0, -1),
    }));
    if (isDone) this.notice.set({ text: 'Undone', isError: false, undo: null });
  }

  receive(order: Order): void {
    this.orders.update((orders) => [order, ...orders]);
  }

  /** Shows the result at once and restores the previous orders if the server refuses. */
  private async commit(
    updates: readonly StatusUpdate[],
    send: () => Promise<readonly Order[]>,
    predict: (order: Order) => Order,
  ): Promise<boolean> {
    const ids = new Set(updates.map(({ id }) => id));
    const originals = this.orders().filter(({ id }) => ids.has(id));
    this.pendingIds.update((pending) => pending.union(ids));
    this.replace(originals.map(predict));
    try {
      this.replace(await send());
      return true;
    } catch (error) {
      this.replace(originals);
      this.report(error, 'The change was not saved.');
      return false;
    } finally {
      this.pendingIds.update((pending) => pending.difference(ids));
    }
  }

  private replace(changed: readonly Order[]): void {
    const byId = new Map(changed.map((order) => [order.id, order]));
    this.orders.update((orders) => orders.map((order) => byId.get(order.id) ?? order));
  }

  private report(error: unknown, consequence: string): void {
    if (!(error instanceof ApiError)) console.error(error);
    const reason = error instanceof ApiError ? error.message : 'Unexpected error.';
    this.notice.set({ text: `${reason} ${consequence}`, isError: true, undo: null });
  }
}
