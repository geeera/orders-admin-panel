import { ChangeDetectionStrategy, Component, computed, inject, signal } from '@angular/core';
import { type DailyRevenue, OrdersStore } from '../../entities/order';
import { formatCompactMoney, formatCount, formatMoney, formatShortDate } from '../../shared';

const LABEL_EVERY_DAYS = 7;

@Component({
  selector: 'app-revenue-chart',
  template: `
    <div class="figure">
      <h1>{{ formatMoney(shown().total) }}</h1>
      <p>{{ shown().caption }}</p>
    </div>
    <div class="bars" (pointerleave)="hovered.set(null)">
      <span class="scale">{{ formatCompactMoney(peak()) }}</span>
      @for (item of store.revenue(); track item.day) {
        <button
          type="button"
          [class.chosen]="store.query().day === item.day"
          [class.dimmed]="store.query().day !== null && store.query().day !== item.day"
          [attr.aria-pressed]="store.query().day === item.day"
          [attr.aria-label]="formatShortDate(item.day) + ', ' + formatMoney(item.total)"
          (pointerenter)="hovered.set(item)" (focus)="hovered.set(item)" (blur)="hovered.set(null)"
          (click)="toggle(item.day)"
        >
          <i [style.height.%]="(item.total / peak()) * 100"></i>
          @if (($count - 1 - $index) % labelEvery === 0) { <small>{{ formatShortDate(item.day) }}</small> }
        </button>
      }
    </div>
  `,
  styles: `
    :host { display: grid; grid-template-columns: 330px minmax(0, 1fr); gap: 32px; align-items: end; }
    h1 { margin: 0; font-size: clamp(38px, 4vw, 54px); line-height: 1; font-weight: 600; letter-spacing: -.04em; font-variant-numeric: tabular-nums; }
    p { margin: 10px 0 0; color: var(--steel); min-height: 3em; }
    .bars { position: relative; display: flex; height: 158px; padding-bottom: 26px; }
    .scale { position: absolute; top: -4px; right: 0; transform: translateY(-100%); font-size: 13px; color: var(--steel); }
    button { position: relative; flex: 1; display: flex; align-items: flex-end; height: 100%; min-height: 0; padding: 0 1.5px; border-radius: 3px; background: none; }
    i { width: 100%; min-height: 2px; border-radius: 3px 3px 0 0; background: var(--signal); transition: height .5s cubic-bezier(.2, .8, .2, 1), opacity .2s; }
    .dimmed i { opacity: .35; }
    button:hover i { background: var(--panel); opacity: 1; }
    small { position: absolute; top: calc(100% + 6px); right: 0; font-size: 13px; font-weight: 400; white-space: nowrap; color: var(--steel); }
    @media (max-width: 900px) { :host { grid-template-columns: minmax(0, 1fr); gap: 20px; } p { min-height: 0; } .bars { height: 110px; } button { padding-inline: .5px; } small:first-of-type { overflow: visible; } }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class RevenueChart {
  protected readonly store = inject(OrdersStore);
  protected readonly labelEvery = LABEL_EVERY_DAYS;
  protected readonly formatMoney = formatMoney;
  protected readonly formatCompactMoney = formatCompactMoney;
  protected readonly formatShortDate = formatShortDate;
  protected readonly hovered = signal<DailyRevenue | null>(null);
  protected readonly peak = computed(() => Math.max(1, ...this.store.revenue().map(({ total }) => total)));

  protected readonly shown = computed(() => {
    const revenue = this.store.revenue();
    const day = this.hovered() ?? revenue.find((item) => item.day === this.store.query().day);
    if (day) return { total: day.total, caption: `${formatShortDate(day.day)}, ${formatCount(day.orders)} orders` };
    const orders = revenue.reduce((sum, item) => sum + item.orders, 0);
    return {
      total: revenue.reduce((sum, item) => sum + item.total, 0),
      caption: `Last 30 days, ${formatCount(orders)} paid orders. Pick a day to filter the list.`,
    };
  });

  protected toggle(day: number): void {
    this.store.patchQuery({ day: this.store.query().day === day ? null : day });
  }
}
