import { inject, Injectable } from '@angular/core';
import { DemoOrdersApi, generateOrder, OrdersStore } from '../../entities/order';
import { createRandom } from '../../shared';

const INTERVAL = 4_000;

/** Plays the part of a WebSocket: a new order arrives every few seconds. */
@Injectable()
export class LiveFeed {
  private readonly store = inject(OrdersStore);
  private readonly api = inject(DemoOrdersApi);
  private readonly random = createRandom(99);
  private nextId = 22_001;
  private timer: ReturnType<typeof setInterval> | undefined;

  start(): void {
    this.stop();
    this.timer = setInterval(() => this.push(), INTERVAL);
  }

  stop(): void {
    clearInterval(this.timer);
  }

  private push(): void {
    const now = Date.now();
    const order = generateOrder(this.random, this.nextId, now, now, 'new');
    this.nextId += 1;
    this.api.add(order);
    this.store.receive(order);
  }
}
