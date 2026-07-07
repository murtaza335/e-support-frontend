import { z } from "zod";

export const filterParamsSchema = z.object({
  search: z.string().optional(),
  status: z.union([z.string(), z.array(z.string())]).optional(),
  priority: z.union([z.string(), z.array(z.string())]).optional(),
  date: z.string().optional(), // Added support for YYYY-MM-DD date filter strings
  categoryId: z.number().optional(),
  subCategoryId: z.number().optional(),
  sortBy: z.enum(["createdAt", "status", "priority"]).optional(),
  sortOrder: z.enum(["asc", "desc"]).optional(),
});

// GET /api/complain/getTeamComplaints?teamId=5&page=1&limit=20&status=in_queue&priority=urgent&date=2026-07-05&sortBy=createdAt&sortOrder=desc
export function appendFilterParams(searchParams: URLSearchParams, filters: z.infer<typeof filterParamsSchema>) {
  if (!filters) return;

  Object.entries(filters).forEach(([key, value]) => {
    if (value === undefined || value === null || value === '') return;

    if (Array.isArray(value)) {
      // Loop through array to pass keys multiple times (e.g., ?status=in_queue&status=in_progress)
      value.forEach((val) => {
        if (val !== '') searchParams.append(key, val);
      });
    } else {
      searchParams.append(key, String(value));
    }
  });
}