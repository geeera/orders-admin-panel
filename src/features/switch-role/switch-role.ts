import { ChangeDetectionStrategy, Component, inject } from '@angular/core';
import { OrdersStore, type Role } from '../../entities/order';

const ROLES: readonly { readonly id: Role; readonly label: string; readonly hint: string }[] = [
  { id: 'owner', label: 'Owner', hint: 'Can do everything, including refunds' },
  { id: 'manager', label: 'Manager', hint: 'Can process orders but not refund them' },
  { id: 'viewer', label: 'Viewer', hint: 'Can only look' },
];

@Component({
  selector: 'app-switch-role',
  template: `
    @for (role of roles; track role.id) {
      <button type="button" class="segment" [id]="'role-' + role.id" [title]="role.hint" [attr.aria-pressed]="store.role() === role.id" (click)="store.role.set(role.id)">{{ role.label }}</button>
    }
  `,
  host: { role: 'group', 'aria-label': 'Your role', class: 'segments' },
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class SwitchRole {
  protected readonly store = inject(OrdersStore);
  protected readonly roles = ROLES;
}
