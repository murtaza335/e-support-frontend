import { z } from "zod";
import { fetchAndValidate } from "../helpers/fetchAndValidate";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { getTeamComplaintsResponseSchema } from "~/types/responseTypes/dashReponseTypes";

export const managerDashRouter = createTRPCRouter({
  // Define your procedures here

  // take input optional teamId
  getTeamComplaints: publicProcedure
  .input(z.object({teamId: z.string().optional().nullable()}))
  .query(async ({ ctx, input }) => {
    const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/complain`;
    // const res = await fetch(`${BASE_URL}/getTeamComplaints`, {
    //   headers: {
    //     Authorization: `Bearer ${ctx.token}`,
    //   },
    // });
    // const data = await res.json() as unknown;
    // console.log("raw response", data);
    // const validated = getTeamComplaintsResponseSchema.parse(data);
    // return validated;

    // append the teamId to the url if it is provided
    const url = input.teamId 
      ? `${BASE_URL}/getTeamComplaints?teamId=${input.teamId}`
      : `${BASE_URL}/getTeamComplaints`;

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
    // console.log('getTeamComplaints response:', validated);
    return validated;
  }),


});
