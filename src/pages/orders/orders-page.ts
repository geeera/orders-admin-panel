import { ChangeDetectionStrategy, Component, DestroyRef, effect, inject, signal } from '@angular/core';
import { DemoOrdersApi, OrdersStore } from '../../entities/order';
import { BulkActions } from '../../features/change-status';
import { FilterOrders } from '../../features/filter-orders';
import { SwitchRole } from '../../features/switch-role';
import { Switch } from '../../shared';
import { OrderDetails } from '../../widgets/order-details';
import { OrdersTable } from '../../widgets/orders-table';
import { RevenueChart } from '../../widgets/revenue-chart';
import { LiveFeed } from './live-feed';

const NOTICE_DURATION = 7_000;

@Component({
  selector: 'app-orders-page',
  imports: [BulkActions, FilterOrders, OrderDetails, OrdersTable, RevenueChart, Switch, SwitchRole],
  providers: [LiveFeed],
  template: `
    <div class="top">
      <nav>
        <strong>Yasen</strong><span class="tag">Pet project. The shop and its orders are made up.</span>
        <app-switch-role />
        <app-switch [(isOn)]="isLive">New orders</app-switch>
        <app-switch [(isOn)]="isOffline">Break the server</app-switch>
      </nav>
      <app-revenue-chart />
    </div>
    <main>
      <app-filter-orders />
      <div class="work"><app-orders-table /><app-order-details /></div>
      <app-bulk-actions />
    </main>
    <div class="notice" role="status">
      @if (store.notice(); as notice) {
        <div [class.error]="notice.isError" animate.enter="rise">
          {{ notice.text }}
          @if (notice.undo) { <button type="button" (click)="store.undo()">Undo</button> }
          <button type="button" aria-label="Dismiss" (click)="store.notice.set(null)">×</button>
        </div>
      }
    </div>
  `,
  styleUrl: './orders-page.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersPage {
  private readonly api = inject(DemoOrdersApi);
  private readonly feed = inject(LiveFeed);

  protected readonly store = inject(OrdersStore);
  protected readonly isLive = signal(true);
  protected readonly isOffline = signal(false);

  constructor() {
    void this.store.load();
    inject(DestroyRef).onDestroy(() => this.feed.stop());
    effect(() => (this.isLive() ? this.feed.start() : this.feed.stop()));
    effect(() => {
      this.api.isOffline = this.isOffline();
    });
    effect((onCleanup) => {
      if (!this.store.notice()) return;
      const timer = setTimeout(() => this.store.notice.set(null), NOTICE_DURATION);
      onCleanup(() => clearTimeout(timer));
    });
  }
}
