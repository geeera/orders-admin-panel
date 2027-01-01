import { ChangeDetectionStrategy, Component, computed, inject } from '@angular/core';
import { canMove, ORDER_STATUSES, OrdersStore, TRANSITION_LABELS } from '../../entities/order';
import { formatCount } from '../../shared';

@Component({
  selector: 'app-bulk-actions',
  template: `
    @if (store.selectedIds().size > 0) {
      <div class="bar" role="toolbar" aria-label="Actions for the selected orders" animate.enter="rise">
        <b>{{ formatCount(store.selectedIds().size) }} selected</b>
        @for (action of actions(); track action.status) {
          <button type="button" (click)="store.move(store.selectedIds(), action.status)">{{ action.label }} <span>{{ formatCount(action.count) }}</span></button>
        } @empty {
          <span>Your role cannot change these orders</span>
        }
        <button type="button" class="clear" (click)="store.selectedIds.set(none)">Clear</button>
      </div>
    }
  `,
  styles: `
    .bar { display: flex; flex-wrap: wrap; align-items: center; gap: 8px 10px; padding: 8px 8px 8px 18px; border-radius: 14px; background: var(--ink); color: var(--panel); }
    b { margin-right: 8px; }
    button { background: var(--signal); }
    button span { opacity: .65; font-variant-numeric: tabular-nums; }
    .clear { background: none; color: inherit; }
    .rise { animation: rise .2s ease-out; }
    @keyframes rise { from { transform: translateY(16px); opacity: 0; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class BulkActions {
  protected readonly store = inject(OrdersStore);
  protected readonly none: ReadonlySet<number> = new Set();
  protected readonly formatCount = formatCount;
  protected readonly actions = computed(() => {
    const role = this.store.role();
    const selected = this.store.selected();
    return ORDER_STATUSES.map((status) => ({
      status,
      label: TRANSITION_LABELS[status],
      count: selected.filter((order) => canMove(role, order.status, status)).length,
    })).filter(({ count }) => count > 0);
  });
}
