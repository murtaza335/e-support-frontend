import { fetchAndValidate } from "../helpers/fetchAndValidate";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { getComplainsEmpResponseSchema, getComplainsWorkerResponseSchema } from "~/types/responseTypes/dashReponseTypes";
import z from "zod";
import { filterParamsSchema } from "~/types/searchParams";
import { appendFilterParams } from "~/types/searchParams";

export const dashRouter = createTRPCRouter({


  // get the complains of the employee
  // this will be used by the employee to see all the complaints they have created
  getComplainsEmp: publicProcedure
    .input(
      z.object({
        page: z.number().optional().default(1),
        limit: z.number().optional().default(30),
      }).merge(filterParamsSchema)
    )
    .query(async ({ ctx, input }) => {
      const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;
      const searchParams = new URLSearchParams();
      
      searchParams.append("page", input.page.toString());
      searchParams.append("limit", input.limit.toString());

      const { page, limit, ...filters } = input;
      appendFilterParams(searchParams, filters);

      const url = `${BASE_URL}/getcomplainsEmp?${searchParams.toString()}`;

      const validated = await fetchAndValidate(
        fetch(url, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${ctx.token}`,
            "Content-Type": "application/json",
          },
        }),
        getComplainsEmpResponseSchema
      );

      return validated;
    }),

  // get the complains of the worker
  // this will be used by the worker to see the complaints assigned to them
  getComplainsWorker: publicProcedure
    .query(async ({ ctx }) => {
      const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;
      // const res = await fetch(`${BASE_URL}/getcomplainsWorker`, {
      //   headers: {
      //     Authorization: `Bearer ${ctx.token}`,
      //   },
      // });
      // const json = await res.json() as unknown;
      // console.log("raw response", json);
      // const validated = getComplainsWorkerResponseSchema.parse(json);
      // console.log("validated response", validated);
      // return validated;

      const validated = await fetchAndValidate(
        fetch(`${BASE_URL}/getcomplainsWorker`, {
          method: "GET",
          headers: {
            Authorization: `Bearer ${ctx.token}`,
            "Content-Type": "application/json",
          },
        }),
          getComplainsWorkerResponseSchema
        );
        // console.log("validated response", validated);
        return validated;


    }),



});

