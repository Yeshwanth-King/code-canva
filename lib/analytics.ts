const HOURLY_COST = 500;

export function profit(monthlyPrice: number, hoursSpent: number): number {
  return monthlyPrice - hoursSpent * HOURLY_COST;
}

export function revenueLeakagePercent(
  monthlyPrice: number,
  hoursSpent: number
): number {
  const breakEvenHours = monthlyPrice / HOURLY_COST;
  const extraHours = Math.max(0, hoursSpent - breakEvenHours);
  if (monthlyPrice <= 0) return 0;
  return (extraHours * HOURLY_COST / monthlyPrice) * 100;
}

export function usagePercent(postsUsed: number, monthlyPostLimit: number): number {
  if (monthlyPostLimit <= 0) return 0;
  return (postsUsed / monthlyPostLimit) * 100;
}
