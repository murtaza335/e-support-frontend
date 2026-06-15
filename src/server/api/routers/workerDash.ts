import { getComplainsWorkerResponseSchema } from "~/types/responseTypes/dashReponseTypes";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { fetchAndValidate } from "../helpers/fetchAndValidate";

export const workerDashRouter = createTRPCRouter({
  // Define your procedures here

  getWorkerTickets: publicProcedure.query(async ({ ctx }) => {
    const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;
    // const res = await fetch(`${BASE_URL}/getComplainsWorker`, { 
    //     headers: {
    //         Authorization: `Bearer ${ctx.token}`,
    //     },
    // });

    // const data = await res.json() as unknown;
    // console.log("raw response", data);
    // const validated = getComplainsWorkerResponseSchema.parse(data);
    // return validated;

    const validated = await fetchAndValidate(
        fetch(`${BASE_URL}/getComplainsWorker`, {
            headers: {
                Authorization: `Bearer ${ctx.token}`,
            },
        }),
        getComplainsWorkerResponseSchema
    );
    // console.log("validated response", validated);
    return validated;
    }),
});


