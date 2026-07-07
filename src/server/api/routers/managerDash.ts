import { z } from "zod";
import { fetchAndValidate } from "../helpers/fetchAndValidate";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { getTeamComplaintsResponseSchema } from "~/types/responseTypes/dashReponseTypes";
import { filterParamsSchema } from "~/types/searchParams";
import { appendFilterParams } from "~/types/searchParams";

export const managerDashRouter = createTRPCRouter({
  // Define your procedures here

  // take input optional teamId
  getTeamComplaints: publicProcedure
    .input(
      z.object({
        teamId: z.string().optional().nullable(),
        page: z.number().optional().default(1),
        limit: z.number().optional().default(30),
      }).merge(filterParamsSchema) // Merges the new filter validation schema
    )
    .query(async ({ ctx, input }) => {
      const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/complain`;
      const searchParams = new URLSearchParams();
      
      if (input.teamId) {
        searchParams.append("teamId", input.teamId);
      }
      searchParams.append("page", input.page.toString());
      searchParams.append("limit", input.limit.toString());

      // Destructure out the base inputs to append the remaining filters
      const { teamId, page, limit, ...filters } = input;
      appendFilterParams(searchParams, filters);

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

      // console.log("Validated response from getTeamComplaints:", validated.data);

      return validated;
    }),


});
