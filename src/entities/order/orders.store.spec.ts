import '@angular/compiler';
import { Injector, runInInjectionContext } from '@angular/core';
import { beforeEach, describe, expect, it } from 'vitest';
import { DemoOrdersApi, ORDERS_API } from './orders-api';
import { OrdersStore } from './orders.store';

let api: DemoOrdersApi;
let store: OrdersStore;

const firstWith = (status: string): number => store.visible().find((order) => order.status === status)!.id;
const statusOf = (id: number): string => store.visible().find((order) => order.id === id)!.status;

beforeEach(async () => {
  api = new DemoOrdersApi();
  api.latency = 0;
  const injector = Injector.create({ providers: [{ provide: ORDERS_API, useValue: api }] });
  store = runInInjectionContext(injector, () => new OrdersStore());
  await store.load();
});

describe('OrdersStore', () => {
  it('shows a change before the server has answered', async () => {
    const id = firstWith('new');
    const saving = store.move([id], 'packing');
    expect(statusOf(id)).toBe('packing');
    expect(store.pendingIds().has(id)).toBe(true);
    await saving;
    expect(store.pendingIds().size).toBe(0);
  });

  it('puts the order back when the server fails', async () => {
    const id = firstWith('new');
    api.isOffline = true;
    await store.move([id], 'packing');
    expect(statusOf(id)).toBe('new');
    expect(store.notice()).toMatchObject({ isError: true });
  });

  it('undoes a bulk change', async () => {
    const ids = store.visible().filter(({ status }) => status === 'new').slice(0, 5).map(({ id }) => id);
    const historyBefore = store.visible().find(({ id }) => id === ids[0])!.history;
    await store.move(ids, 'packing');
    expect(ids.map(statusOf)).toEqual(Array(5).fill('packing'));
    await store.undo();
    expect(ids.map(statusOf)).toEqual(Array(5).fill('new'));
    expect(store.visible().find(({ id }) => id === ids[0])!.history).toEqual(historyBefore);
  });

  it('skips orders that cannot make the move', async () => {
    const delivered = firstWith('delivered');
    await store.move([firstWith('new'), delivered], 'packing');
    expect(statusOf(delivered)).toBe('delivered');
    expect(store.notice()?.undo).toHaveLength(1);
  });

  it('does nothing for a viewer, and the server refuses on its own as well', async () => {
    store.role.set('viewer');
    const id = firstWith('new');
    await store.move([id], 'packing');
    expect(statusOf(id)).toBe('new');
    await expect(api.changeStatus('viewer', [{ id, from: 'new', to: 'packing' }])).rejects.toThrow('role');
  });

  it('reports a conflict when someone else changed the order first', async () => {
    const id = firstWith('new');
    await api.changeStatus('owner', [{ id, from: 'new', to: 'packing' }]);
    await store.move([id], 'cancelled');
    expect(store.notice()?.text).toContain('Someone else');
  });

  it('drops the selection when the filter changes', () => {
    store.toggleAll();
    expect(store.selectedIds().size).toBe(12_000);
    store.patchQuery({ search: 'Kyiv' });
    expect(store.selectedIds().size).toBe(0);
  });
});
