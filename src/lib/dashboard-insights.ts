export function calendarMonths(rows: { month: string; total: number }[], now: Date) {
  const totals = new Map(rows.map((row) => [row.month, row.total]));
  return Array.from({ length: 12 }, (_, index) => {
    const date = new Date(Date.UTC(now.getUTCFullYear(), now.getUTCMonth() - 11 + index, 1));
    const month = date.toISOString().slice(0, 7);
    return { month, total: totals.get(month) ?? 0 };
  });
}
