export const ORDER_STATUSES = ['new', 'packing', 'shipped', 'delivered', 'refunded', 'cancelled'] as const;
export type OrderStatus = (typeof ORDER_STATUSES)[number];

export interface OrderLine {
  readonly product: string;
  readonly quantity: number;
  /** Price of one item in kopiykas. */
  readonly unitPrice: number;
}

export interface StatusChange {
  readonly status: OrderStatus;
  readonly at: number;
}

export interface Order {
  readonly id: number;
  readonly customer: string;
  readonly city: string;
  readonly createdAt: number;
  readonly status: OrderStatus;
  readonly lines: readonly OrderLine[];
  /** Sum of the lines in kopiykas. */
  readonly total: number;
  readonly history: readonly StatusChange[];
}

export type Role = 'owner' | 'manager' | 'viewer';

export const STATUS_LABELS: Readonly<Record<OrderStatus, string>> = {
  new: 'New',
  packing: 'Packing',
  shipped: 'Shipped',
  delivered: 'Delivered',
  refunded: 'Refunded',
  cancelled: 'Cancelled',
};

export const TRANSITION_LABELS: Readonly<Record<OrderStatus, string>> = {
  new: 'Reopen',
  packing: 'Start packing',
  shipped: 'Ship',
  delivered: 'Mark delivered',
  refunded: 'Refund',
  cancelled: 'Cancel order',
};

const TRANSITIONS: Readonly<Record<OrderStatus, readonly OrderStatus[]>> = {
  new: ['packing', 'cancelled'],
  packing: ['shipped', 'cancelled'],
  shipped: ['delivered'],
  delivered: ['refunded'],
  refunded: [],
  cancelled: [],
};

const ROLE_TARGETS: Readonly<Record<Role, ReadonlySet<OrderStatus>>> = {
  owner: new Set(ORDER_STATUSES),
  manager: new Set<OrderStatus>(['packing', 'shipped', 'delivered', 'cancelled']),
  viewer: new Set(),
};

export const canMove = (role: Role, from: OrderStatus, to: OrderStatus): boolean =>
  TRANSITIONS[from].includes(to) && ROLE_TARGETS[role].has(to);

export const nextStatuses = (role: Role, from: OrderStatus): readonly OrderStatus[] =>
  TRANSITIONS[from].filter((to) => canMove(role, from, to));

/** Cancelled and refunded orders bring no money. */
export const isRevenue = (order: Order): boolean => order.status !== 'cancelled' && order.status !== 'refunded';

export function withStatus(order: Order, status: OrderStatus, at: number): Order {
  return { ...order, status, history: [...order.history, { status, at }] };
}
