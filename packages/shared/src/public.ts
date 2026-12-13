import { DateTime } from "luxon";
import { z } from "zod";
import { timezoneSchema } from "./settings.js";
import type { Slot } from "./slots.js";

// "YYYY-MM-DD"
export const dateSchema = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "Date must be in YYYY-MM-DD format")
  .refine((d) => DateTime.fromISO(d, { zone: "UTC" }).isValid, "Not a valid calendar date");

// Query của GET /public/:slug/slots
export const slotsQuerySchema = z.object({
  date: dateSchema, // ngày trên lịch theo múi giờ của người xem
  tz: timezoneSchema.optional(), // múi giờ của người xem; bỏ qua thì dùng múi giờ của host
});

export type SlotsQuery = z.infer<typeof slotsQuerySchema>;

export type PublicSlotsResponse = {
  host: { name: string; timezone: string; slotMinutes: number };
  date: string;
  timezone: string;
  slots: Slot[];
};