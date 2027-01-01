import { ChangeDetectionStrategy, Component, computed, inject, input } from '@angular/core';
import { nextStatuses, type Order, OrdersStore, TRANSITION_LABELS } from '../../entities/order';

@Component({
  selector: 'app-order-actions',
  template: `
    @for (status of statuses(); track status) {
      <button type="button" [class.secondary]="status === 'cancelled' || status === 'refunded'" [disabled]="isPending()" (click)="store.move([order().id], status)">{{ labels[status] }}</button>
    } @empty {
      <p>{{ store.role() === 'viewer' ? 'Viewers cannot change orders.' : order().status === 'delivered' ? 'Only the owner can refund.' : 'This order is closed.' }}</p>
    }
  `,
  styles: `
    :host { display: flex; gap: 8px; }
    button { flex: 1; background: var(--signal); }
    .secondary { background: var(--ground); }
    p { margin: 0; padding: 10px 0; color: var(--ink-soft); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderActions {
  readonly order = input.required<Order>();

  protected readonly store = inject(OrdersStore);
  protected readonly labels = TRANSITION_LABELS;
  protected readonly statuses = computed(() => nextStatuses(this.store.role(), this.order().status));
  protected readonly isPending = computed(() => this.store.pendingIds().has(this.order().id));
}
