import { formatDate, formatMinorMoney } from '@/lib/utils';

export { formatDate, formatMinorMoney };

export function formatMoneyMinor(amountMinor, currency = 'USD') {
  return formatMinorMoney(amountMinor, currency);
}

export function humanizeToken(value) {
  if (!value) return '';
  return String(value).replaceAll('_', ' ').replaceAll('-', ' ');
}

export function formatDateTime(value) {
  if (!value) return 'N/A';
  try {
    return new Intl.DateTimeFormat('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
      hour: 'numeric',
      minute: '2-digit',
    }).format(new Date(value));
  } catch {
    return String(value);
  }
}
