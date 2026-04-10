
export function startOfDayUtc(ymd: string): string {
  return `${ymd}T00:00:00.000Z`;
}

export function endOfDayUtc(ymd: string): string {
  return `${ymd}T23:59:59.999Z`;
}
