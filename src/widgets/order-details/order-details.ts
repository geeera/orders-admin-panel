import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { OrdersStore, STATUS_LABELS } from '../../entities/order';
import { OrderActions } from '../../features/change-status';
import { formatDateTime, formatMoney } from '../../shared';

@Component({
  selector: 'app-order-details',
  imports: [OrderActions],
  template: `
    @if (store.active(); as order) {
      <header><h2>{{ order.customer }}</h2><p>#{{ order.id }}, {{ order.city }}</p></header>
      <ul>
        @for (line of order.lines; track $index) {
          <li><span>{{ line.product }}@if (line.quantity > 1) { × {{ line.quantity }} }</span><span>{{ formatMoney(line.quantity * line.unitPrice) }}</span></li>
        }
        <li class="sum"><span>Total</span><span>{{ formatMoney(order.total) }}</span></li>
      </ul>
      <ol>
        @for (change of order.history; track $index) {
          <li [class.last]="$last"><b>{{ labels[change.status] }}</b><time>{{ formatDateTime(change.at) }}</time></li>
        }
      </ol>
      <app-order-actions [order]="order" />
    } @else {
      <p>Choose an order.</p>
    }
  `,
  styles: `
    :host { display: flex; flex-direction: column; padding: 22px; border-radius: 16px; background: var(--panel); overflow-y: auto; }
    h2 { margin: 0; font-size: 26px; line-height: 1.1; font-weight: 600; letter-spacing: -.02em; }
    header p { margin: 6px 0 0; color: var(--ink-soft); }
    ul, ol { list-style: none; margin: 20px 0 0; padding: 0; }
    li { display: flex; justify-content: space-between; gap: 12px; font-variant-numeric: tabular-nums; }
    ul li { padding: 8px 0; border-top: 1px solid var(--ground); }
    .sum { font-weight: 600; font-size: 20px; border-top: 2px solid var(--ink); }
    ol { margin-bottom: auto; padding-bottom: 20px; }
    ol li { position: relative; padding: 0 0 16px 24px; }
    ol li::before { content: ''; position: absolute; left: 0; top: 6px; width: 12px; height: 12px; border-radius: 50%; background: var(--steel); }
    ol li:not(.last)::after { content: ''; position: absolute; left: 5px; top: 20px; bottom: -4px; width: 2px; background: var(--steel); }
    ol .last::before { background: var(--signal); box-shadow: 0 0 0 2px var(--ink); }
    ol b { font-weight: 500; }
    time { color: var(--ink-soft); }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class OrderDetails {
  protected readonly store = inject(OrdersStore);
  protected readonly labels = STATUS_LABELS;
  protected readonly formatMoney = formatMoney;
  protected readonly formatDateTime = formatDateTime;
}
