import { ChangeDetectionStrategy, Component, type ElementRef, inject, viewChild } from '@angular/core';
import { ORDER_STATUSES, OrdersStore, STATUS_LABELS } from '../../entities/order';
import { formatCount, formatShortDate } from '../../shared';

@Component({
  selector: 'app-filter-orders',
  template: `
    <input #search id="search" type="search" placeholder="Number, customer or city" aria-label="Search orders" [value]="store.query().search" (input)="updateSearch($event)" />
    <div class="tabs" role="group" aria-label="Status">
      <button type="button" [attr.aria-pressed]="store.query().status === null" (click)="store.patchQuery({ status: null })">All <span>{{ formatCount(store.matchedCount()) }}</span></button>
      @for (status of statuses; track status) {
        <button type="button" [id]="'tab-' + status" [attr.aria-pressed]="store.query().status === status" (click)="store.patchQuery({ status })">{{ labels[status] }} <span>{{ formatCount(store.counts()[status]) }}</span></button>
      }
      @if (store.query().day; as day) {
        <button type="button" class="day" (click)="store.patchQuery({ day: null })" [attr.aria-label]="'Clear the day ' + formatShortDate(day)">{{ formatShortDate(day) }} ×</button>
      }
    </div>
  `,
  styles: `
    :host { display: flex; flex-wrap: wrap; gap: 12px; align-items: center; }
    input { flex: 1 1 260px; max-width: 340px; height: 44px; padding: 0 16px; border: 0; border-radius: 10px; background: var(--panel); color: inherit; font: inherit; }
    .tabs { display: flex; flex-wrap: wrap; gap: 4px; }
    button { padding: 0 12px; background: none; font-weight: 500; }
    button span { color: var(--ink-soft); font-variant-numeric: tabular-nums; }
    button[aria-pressed='true'] { background: var(--ink); color: var(--panel); }
    button[aria-pressed='true'] span { color: var(--steel); }
    .day { background: var(--signal); }
  `,
  host: { '(document:keydown)': 'focusSearch($event)' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class FilterOrders {
  private readonly searchField = viewChild.required<ElementRef<HTMLInputElement>>('search');

  protected readonly store = inject(OrdersStore);
  protected readonly statuses = ORDER_STATUSES;
  protected readonly labels = STATUS_LABELS;
  protected readonly formatCount = formatCount;
  protected readonly formatShortDate = formatShortDate;

  protected updateSearch(event: Event): void {
    this.store.patchQuery({ search: (event.target as HTMLInputElement).value });
  }

  protected focusSearch(event: KeyboardEvent): void {
    if (event.key !== '/' || event.target instanceof HTMLInputElement) return;
    event.preventDefault();
    this.searchField().nativeElement.focus();
  }
}
