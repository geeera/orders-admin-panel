import { CdkVirtualScrollViewport, ScrollingModule } from '@angular/cdk/scrolling';
import { ChangeDetectionStrategy, Component, computed, effect, inject, viewChild } from '@angular/core';
import { type Order, OrdersStore, type SortKey, STATUS_LABELS } from '../../entities/order';
import { formatDateTime, formatMoney } from '../../shared';

const ROW_HEIGHT = 48;
const COLUMNS: readonly { readonly key: SortKey; readonly label: string }[] = [
  { key: 'createdAt', label: 'Created' },
  { key: 'customer', label: 'Customer' },
  { key: 'total', label: 'Total' },
];

@Component({
  selector: 'app-orders-table',
  imports: [ScrollingModule],
  template: `
    <div class="row head">
      <label class="check"><input type="checkbox" aria-label="Select all shown orders" [checked]="isAllSelected()" [indeterminate]="isSomeSelected()" (change)="store.toggleAll()" /></label>
      <span class="id">Order</span>
      @for (column of columns; track column.key) {
        <button type="button" [class]="column.key" (click)="store.sortBy(column.key)">{{ column.label }}<span aria-hidden="true">{{ store.query().sortKey === column.key ? (store.query().isDescending ? ' ↓' : ' ↑') : '' }}</span></button>
      }
      <span class="status">Status</span>
    </div>
    @if (store.visible().length === 0) {
      <div class="empty">
        <p>No orders match.</p>
        <button type="button" (click)="store.patchQuery({ search: '', status: null, day: null })">Show all orders</button>
      </div>
    }
    <cdk-virtual-scroll-viewport [itemSize]="rowHeight" [minBufferPx]="400" [maxBufferPx]="800" tabindex="0" aria-label="Orders, use the arrow keys" (keydown)="navigate($event)">
      <div *cdkVirtualFor="let order of store.visible(); trackBy: trackById" class="row" [class.active]="order.id === store.activeId()" [class.pending]="store.pendingIds().has(order.id)" (click)="store.activeId.set(order.id)">
        <label class="check" (click)="$event.stopPropagation()"><input type="checkbox" [attr.aria-label]="'Select order ' + order.id" [checked]="store.selectedIds().has(order.id)" (change)="store.toggleSelected(order.id)" /></label>
        <span class="id">#{{ order.id }}</span>
        <span class="createdAt">{{ formatDateTime(order.createdAt) }}</span>
        <span class="customer"><b>{{ order.customer }}</b> {{ order.city }}</span>
        <span class="total">{{ formatMoney(order.total) }}</span>
        <span class="status"><em [class]="order.status">{{ labels[order.status] }}</em></span>
      </div>
    </cdk-virtual-scroll-viewport>
  `,
  styleUrl: './orders-table.css',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrdersTable {
  private readonly viewport = viewChild.required(CdkVirtualScrollViewport);

  protected readonly store = inject(OrdersStore);
  protected readonly rowHeight = ROW_HEIGHT;
  protected readonly columns = COLUMNS;
  protected readonly labels = STATUS_LABELS;
  protected readonly formatMoney = formatMoney;
  protected readonly formatDateTime = formatDateTime;
  protected readonly isAllSelected = computed(
    () => this.store.visible().length > 0 && this.store.selectedIds().size === this.store.visible().length,
  );
  protected readonly isSomeSelected = computed(() => this.store.selectedIds().size > 0 && !this.isAllSelected());

  constructor() {
    effect(() => {
      this.store.query();
      this.viewport().scrollToIndex(0);
    });
  }

  protected trackById(_index: number, order: Order): number {
    return order.id;
  }

  protected navigate(event: KeyboardEvent): void {
    const step = { ArrowDown: 1, ArrowUp: -1 }[event.key];
    const active = this.store.activeId();
    if (event.key === 'x' && active !== null) this.store.toggleSelected(active);
    if (!step) return;
    event.preventDefault();

    const orders = this.store.visible();
    const current = orders.findIndex(({ id }) => id === active);
    const index = Math.min(orders.length - 1, Math.max(0, current + step));
    const target = orders[index];
    if (!target) return;
    this.store.activeId.set(target.id);

    const viewport = this.viewport();
    const top = index * ROW_HEIGHT;
    const offset = viewport.measureScrollOffset();
    if (top < offset) viewport.scrollToOffset(top);
    else if (top + ROW_HEIGHT > offset + viewport.getViewportSize()) {
      viewport.scrollToOffset(top + ROW_HEIGHT - viewport.getViewportSize());
    }
  }
}
