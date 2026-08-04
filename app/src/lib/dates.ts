// `new Date("YYYY-MM-DD")` parses as UTC midnight, which then rolls back a day
// when rendered in a timezone behind UTC. Date-only <input type="date"> values
// should be treated as local midnight instead.
export function parseLocalDate(dateStr: string): Date {
  const [year, month, day] = dateStr.split("-").map(Number);
  return new Date(year, month - 1, day);
}

// Inverse of parseLocalDate: format a Date as "YYYY-MM-DD" using its local
// components, not `.toISOString()` (which converts to UTC and can shift the
// day back by one in timezones behind UTC).
export function toLocalDateInputValue(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, "0");
  const day = String(date.getDate()).padStart(2, "0");
  return `${year}-${month}-${day}`;
}
