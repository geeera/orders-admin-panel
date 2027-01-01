const money = new Intl.NumberFormat('en', { maximumFractionDigits: 0 });
const compactMoney = new Intl.NumberFormat('en', { notation: 'compact', maximumFractionDigits: 1 });
const shortDate = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short' });
const dateTime = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });

export const DAY = 86_400_000;

/** Amounts are stored in kopiykas as integers and divided only here, for display. */
export const formatMoney = (kopiykas: number): string => `₴${money.format(kopiykas / 100)}`;
export const formatCompactMoney = (kopiykas: number): string => `₴${compactMoney.format(kopiykas / 100)}`;
export const formatCount = (value: number): string => money.format(value);
export const formatShortDate = (timestamp: number): string => shortDate.format(timestamp);
export const formatDateTime = (timestamp: number): string => dateTime.format(timestamp);

export function startOfDay(timestamp: number): number {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate()).getTime();
}

/** Uses calendar arithmetic, because days around a daylight-saving switch are not 24 hours long. */
export function shiftDay(timestamp: number, days: number): number {
  const date = new Date(timestamp);
  return new Date(date.getFullYear(), date.getMonth(), date.getDate() + days).getTime();
}
