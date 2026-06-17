export function isDogbleteRound(
  startTime: string | null | undefined,
  dogbleteDay: number,
  dogbleteHour: number,
): boolean {
  if (!startTime) return false;

  const date = new Date(startTime);
  if (Number.isNaN(date.getTime())) return false;

  return date.getDay() === dogbleteDay && date.getHours() === dogbleteHour;
}
