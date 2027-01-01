import { ChangeDetectionStrategy, Component } from '@angular/core';
import { OrdersPage } from '../pages/orders';

@Component({
  selector: 'app-root',
  imports: [OrdersPage],
  template: '<app-orders-page />',
  changeDetection: ChangeDetectionStrategy.OnPush,
})
export class App {}
