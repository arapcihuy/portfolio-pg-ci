import { z } from "zod";
import { STATUSES } from "./types";

const company = z
  .string({ error: "company is required" })
  .trim()
  .min(1, "company is required")
  .max(120, "company must be at most 120 characters");

const role = z
  .string({ error: "role is required" })
  .trim()
  .min(1, "role is required")
  .max(120, "role must be at most 120 characters");

const status = z.enum(STATUSES);

const appliedAt = z
  .string()
  .regex(/^\d{4}-\d{2}-\d{2}$/, "appliedAt must be YYYY-MM-DD")
  .refine((value) => !Number.isNaN(Date.parse(`${value}T00:00:00Z`)), "appliedAt is not a valid date");

const notes = z
  .string()
  .trim()
  .max(1000, "notes must be at most 1000 characters")
  .nullable();

export const createApplicationSchema = z.object({
  company,
  role,
  status: status.default("applied"),
  appliedAt: appliedAt.optional(),
  notes: notes.optional(),
});

export const updateApplicationSchema = z
  .object({
    company: company.optional(),
    role: role.optional(),
    status: status.optional(),
    appliedAt: appliedAt.optional(),
    notes: notes.optional(),
  })
  .refine((value) => Object.keys(value).length > 0, {
    message: "at least one field is required",
  });

export type CreateApplicationInput = z.infer<typeof createApplicationSchema>;
export type UpdateApplicationInput = z.infer<typeof updateApplicationSchema>;
