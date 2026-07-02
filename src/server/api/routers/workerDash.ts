import { getComplainsWorkerResponseSchema } from "~/types/responseTypes/dashReponseTypes";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { fetchAndValidate } from "../helpers/fetchAndValidate";
import { z } from "zod";

export const workerDashRouter = createTRPCRouter({
  // Define your procedures here

  getWorkerTickets: publicProcedure
  .input(
    z.object({ 
      teamId: z.string().optional().nullable(),
      page: z.number().optional().default(1),
      limit: z.number().optional().default(30)
    })
  )
  .query(async ({ ctx, input }) => {
    const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;

    // Initialize query parsing tools safely
    const searchParams = new URLSearchParams();

    if (input.teamId) {
      searchParams.append("teamId", input.teamId);
    }
    searchParams.append("page", input.page.toString());
    searchParams.append("limit", input.limit.toString());

    // Generate accurate, clean API string 
    const url = `${BASE_URL}/getComplainsWorker?${searchParams.toString()}`;

    const validated = await fetchAndValidate(
      fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${ctx.token}`,
        },
      }),
      getComplainsWorkerResponseSchema
    );

    return validated;
  }),
});


