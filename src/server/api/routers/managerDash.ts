import { z } from "zod";
import { fetchAndValidate } from "../helpers/fetchAndValidate";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { getTeamComplaintsResponseSchema } from "~/types/responseTypes/dashReponseTypes";

export const managerDashRouter = createTRPCRouter({
  // Define your procedures here

  // take input optional teamId
  getTeamComplaints: publicProcedure
  .input(
    z.object({
      teamId: z.string().optional().nullable(),
      page: z.number().optional().default(1),
      limit: z.number().optional().default(10),
    })
  )
  .query(async ({ ctx, input }) => {
    const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/complain`;

    // 1. Construct URLSearchParams dynamically
    const searchParams = new URLSearchParams();
    
    if (input.teamId) {
      searchParams.append("teamId", input.teamId);
    }
    searchParams.append("page", input.page.toString());
    searchParams.append("limit", input.limit.toString());

    // 2. Append parameters cleanly to the endpoint string
    const url = `${BASE_URL}/getTeamComplaints?${searchParams.toString()}`;

    const validated = await fetchAndValidate(
      fetch(url, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${ctx.token}`,
        },
        credentials: "include",
      }),
      getTeamComplaintsResponseSchema
    );

    return validated;
  }),


});
