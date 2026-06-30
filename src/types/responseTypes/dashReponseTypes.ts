import { responseSchema } from "~/lib/responseSchema";
import ticketSchema, { EmployeeTicketSchema, workerTicketSchema } from "../tickets/ticket";
import z from "zod";

export const paginationSchema = z.object({
  page: z.number(),
  limit: z.number(),
  total: z.number(),
  hasMore: z.boolean(),
});

// Schema for the response of 'getComplainsEmp' API
export const getComplainsEmpResponseSchema = responseSchema(
  z.object({
    complaints: EmployeeTicketSchema.array(),
    pagination: paginationSchema,
  })
);

// get team complaints response schema
export const getTeamComplaintsResponseSchema = responseSchema(
  z.object({
    complaints: ticketSchema.array(),
    pagination: paginationSchema,
  })
);

// schema for the response of 'getComplainsWorker' API
export const getComplainsWorkerResponseSchema = responseSchema(
  z.object({
    complaints: workerTicketSchema.array(),
    pagination: paginationSchema,
  })
);