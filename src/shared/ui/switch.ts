import { ChangeDetectionStrategy, Component, model } from '@angular/core';

@Component({
  selector: 'app-switch',
  template: `
    <label><input type="checkbox" role="switch" [checked]="isOn()" (change)="isOn.set(!isOn())" /><i></i><ng-content /></label>
  `,
  styles: `
    label { display: flex; align-items: center; gap: 10px; min-height: 44px; cursor: pointer; }
    input { position: absolute; opacity: 0; }
    i { width: 40px; height: 24px; border-radius: 12px; background: var(--steel); transition: background .2s; }
    i::before { content: ''; display: block; width: 18px; height: 18px; margin: 3px; border-radius: 50%; background: var(--panel); transition: transform .2s; }
    input:checked + i { background: var(--signal); }
    input:checked + i::before { transform: translateX(16px); background: var(--ink); }
    input:focus-visible + i { outline: 3px solid var(--ink); outline-offset: 2px; }
  `,
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class Switch {
  readonly isOn = model.required<boolean>();
}
