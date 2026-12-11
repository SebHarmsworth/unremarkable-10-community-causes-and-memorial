export const weekdays = ["mon", "tue", "wed", "thu", "fri", "sat", "sun"] as const;
export const weekdayNames = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"];
const hour = 3_600_000;
const day = 24 * hour;
const dateFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", dateStyle: "long" });
const monthFormat = new Intl.DateTimeFormat("en-GB", { timeZone: "UTC", month: "long", year: "numeric" });
const londonTime = new Intl.DateTimeFormat("sv-SE", {
  timeZone: "Europe/London", dateStyle: "short", timeStyle: "short", hourCycle: "h23",
});
const londonDate = new Intl.DateTimeFormat("sv-SE", { timeZone: "Europe/London", dateStyle: "short" });
export const eventBuildTime = Date.now();
export const eventBuildDate = londonDate.format(eventBuildTime);

export function isDate(value: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(value)) return false;
  const parsed = new Date(`${value}T00:00:00Z`);
  return !Number.isNaN(parsed.valueOf()) && parsed.toISOString().slice(0, 10) === value;
}

export function isTime(value: string) {
  return /^(?:[01]\d|2[0-3]):[0-5]\d$/.test(value);
}

export function displayDate(value: string) {
  return dateFormat.format(new Date(`${value}T00:00:00Z`));
}

export function displayMonth(value: string) {
  return monthFormat.format(new Date(`${value.slice(0, 7)}-01T00:00:00Z`));
}

function dayNumber(value: string) {
  return Date.parse(`${value}T00:00:00Z`) / day;
}

function addDays(value: string, count: number) {
  return new Date((dayNumber(value) + count) * day).toISOString().slice(0, 10);
}

// An ordinary UK date and time is either GMT or BST. Pick the first occurrence
// when clocks go back, and identify wall-clock times skipped when they go forward.
function instant(date: string, time = "00:00") {
  const local = `${date}T${time}`;
  const utc = Date.parse(`${local}:00Z`);
  return [utc - hour, utc].find((value) => londonTime.format(value).replace(" ", "T") === local);
}

export type EventDates = {
  start_date: string;
  start_time?: string;
  end_date?: string;
  end_time?: string;
  repeat_until?: string;
};

function occurrenceDates(data: EventDates) {
  const span = data.end_date ? dayNumber(data.end_date) - dayNumber(data.start_date) : 0;
  const latest = data.repeat_until || data.start_date;
  const repeats = Math.floor((dayNumber(latest) - dayNumber(data.start_date)) / 7);
  return Array.from({ length: repeats + 1 }, (_, index) => {
    const startDate = addDays(data.start_date, index * 7);
    const endDate = addDays(startDate, span);
    const start = instant(startDate, data.start_time || undefined);
    const end = data.end_time
      ? instant(endDate, data.end_time)
      : data.end_date || !data.start_time ? instant(addDays(endDate, 1)) : start;
    return { startDate, endDate, start, end };
  });
}

export function eventDateProblem(data: EventDates) {
  if (!isDate(data.start_date) || (data.end_date && !isDate(data.end_date)) || (data.repeat_until && !isDate(data.repeat_until))) return;
  if ((data.start_time && !isTime(data.start_time)) || (data.end_time && !isTime(data.end_time))) return;
  if (data.end_date && data.end_date < data.start_date) return "Choose an end date on or after the start date.";
  if (data.end_time && !data.start_time) return "Add a start time if the event has an end time.";
  if (data.repeat_until && (data.repeat_until < data.start_date || dayNumber(data.repeat_until) - dayNumber(data.start_date) > 366)) {
    return "Choose a repeat end date between the start date and one year later.";
  }
  for (const { startDate, start, end } of occurrenceDates(data)) {
    if (start === undefined || end === undefined) return `Choose a time that exists on ${displayDate(startDate)} when the UK clocks change.`;
    if (end < start) return "Choose an end time after the start time, or set an end date for an overnight event.";
  }
}

export function eventOccurrences<T extends { id: string; data: EventDates }>(events: T[]) {
  return events.flatMap((event) => occurrenceDates(event.data).map(({ startDate, endDate, start, end }) => ({
    event,
    startDate,
    endDate,
    start: start!,
    end: end!,
    href: `/events/details/${event.id}${event.data.repeat_until ? `/${startDate}` : ""}/`,
  }))).sort((a, b) => a.start - b.start || a.event.id.localeCompare(b.event.id));
}
