import { getComplainsWorkerResponseSchema } from "~/types/responseTypes/dashReponseTypes";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { fetchAndValidate } from "../helpers/fetchAndValidate";
import { z } from "zod";

export const workerDashRouter = createTRPCRouter({
  // Define your procedures here

  getWorkerTickets: publicProcedure
  .input(z.object({ teamId: z.string().optional().nullable() }))
  .query(async ({ ctx, input }) => {
    const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;

    // Append the teamId to the query params if it exists
    const url = input.teamId 
      ? `${BASE_URL}/getComplainsWorker?teamId=${input.teamId}`
      : `${BASE_URL}/getComplainsWorker`;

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


