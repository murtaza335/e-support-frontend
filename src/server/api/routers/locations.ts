import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { getLocationsResponseSchema } from "~/types/responseTypes/locationResponses";
import { fetchAndValidate } from "../helpers/fetchAndValidate";
const BASE_URL = process.env.NEXT_PUBLIC_API_BASE_URL;

export const locationsRouter = createTRPCRouter({
  getLocations: publicProcedure.query(async ({ ctx }) => {
    const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
    // const res = await fetch(`${BASE_URL}/api/auth/locations`, {
    //   headers: {
    //     Authorization: `Bearer ${ctx.token}`,
    //   },
    //   credentials: "include",
    // });

    // const json = await res.json() as unknown;
    // const validated = getLocationsResponseSchema.parse(json);
    // console.log('getLocations response:', validated);
    // return validated;

    const validated = await fetchAndValidate(
      fetch(`${BASE_URL}/locations`, {
        method: "GET",
        headers: {
          Authorization: `Bearer ${ctx.token}`,
          "Content-Type": "application/json",
        },
        credentials: "include",
        }),
        getLocationsResponseSchema
    );
    // console.log('getLocations response:', validated);
    return validated;
  }),
});
