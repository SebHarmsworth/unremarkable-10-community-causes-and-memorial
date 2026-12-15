import { z } from "astro/zod";
import { httpsAddress } from "./actions";
import { eventDateProblem, isDate, isTime, weekdays } from "./event-dates";

const date = z.string().refine(isDate, "Choose a valid date.");
const time = z.string().refine(isTime, "Enter a 24-hour time, such as 19:30.");
const optionalDate = z.union([date, z.literal("")]).optional();
const optionalTime = z.union([time, z.literal("")]).optional();
const header = { title: z.string().optional(), intro: z.string().optional() };

export const eventSchema = z.object({
  title: z.string().trim().min(1),
  start_date: date,
  start_time: optionalTime,
  end_date: optionalDate,
  end_time: optionalTime,
  repeat_until: optionalDate,
  venue: z.string().trim().optional(),
  address: z.string().trim().optional(),
  online: z.boolean().optional(),
  online_url: z.string().trim().optional().refine((value) => !value || Boolean(httpsAddress(value)), "Use an HTTPS address for the online event."),
  booking_url: z.string().trim().optional().refine((value) => !value || /^\/(?![\/\\])/.test(value) || Boolean(httpsAddress(value)), "Use a site path or an HTTPS booking link."),
  price: z.string().optional(),
  image: z.string().optional(),
  image_alt: z.string().optional(),
  summary: z.string().optional(),
  noindex: z.boolean().optional(),
}).superRefine((value, ctx) => {
  const issue = eventDateProblem(value);
  if (issue) ctx.addIssue({ code: "custom", path: ["start_date"], message: issue });
});

export const eventsSection = z.object({
  ...header, _block: z.literal("events"),
  layout: z.enum(["upcoming", "next", "month"]).optional(),
  count: z.number().int().min(1).max(50).optional(),
});

export const timetableSection = z.object({
  ...header, _block: z.literal("timetable"),
  entries: z.array(z.object({
    title: z.string().trim().min(1), day: z.enum(weekdays),
    start: time, end: optionalTime, details: z.string().optional(),
  }).refine((entry) => !entry.end || entry.end >= entry.start, {
    path: ["end"], message: "Choose an end time on or after the start time.",
  })).default([]),
});

export const termDatesSection = z.object({
  ...header, _block: z.literal("term_dates"),
  entries: z.array(z.object({
    title: z.string().trim().min(1), start: date, end: optionalDate, details: z.string().optional(),
  }).refine((entry) => !entry.end || entry.end >= entry.start, {
    path: ["end"], message: "Choose an end date on or after the start date.",
  })).default([]),
});

export type TimetableEntry = z.infer<typeof timetableSection>["entries"][number];
export type TermDate = z.infer<typeof termDatesSection>["entries"][number];
