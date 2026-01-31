import { z } from "zod";
import { responseSchema } from "~/lib/responseSchema";

const overallComplaintsStatsDataSchema = z.object({
    total: z.string(),
    reopened: z.string().nullable(),
    resolved: z.string().nullable(),
    closed: z.string().nullable(),
    waiting_assignment: z.string().nullable(),
    in_progress: z.string().nullable(),
    in_queue: z.string().nullable(),
    escalated_level_1: z.string().nullable(),
    escalated_level_2: z.string().nullable(),
    reopened_transitions: z.string(),
    date_range: z.object({
      start_date: z.string().datetime(), // Validates ISO 8601 datetime format
      end_date: z.string().datetime(),
    }),
  });

export const overallComplaintsStatsSchema = responseSchema(overallComplaintsStatsDataSchema);  
