export const formatMoney = (value) => Number(value || 0).toLocaleString('zh-CN', {
  minimumFractionDigits: 0,
  maximumFractionDigits: 2,
});

export const formatRate = (value) => `${Math.round(Number(value || 0) * 100)}%`;

export function allocationValue(ratio) {
  if (ratio?.husband === 1) return 'husband';
  if (ratio?.wife === 1) return 'wife';
  if (ratio?.husband === 0.5 && ratio?.wife === 0.5) return 'split';
  return 'none';
}

export function holderLabel(holder) {
  if (holder === 'husband') return '丈夫';
  if (holder === 'wife') return '妻子';
  return '不适用';
}
