import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { getTeamsResponseSchema, getTeamWorkersResponseSchema } from "~/types/responseTypes/teamResponses";
import { addManagerToTeamResponseSchema, getTeamHierarchyResponseSchema } from "~/types/responseTypes/adminDashResponses/adminDashResponses";
import { fetchAndValidate } from "../helpers/fetchAndValidate";
import { getManagersResponseSchema } from "~/types/responseTypes/adminDashResponses/adminDashResponses";

export const teamsRouter = createTRPCRouter({
    // This procedure fetches all teams
    getTeams: publicProcedure.query(async ({ ctx }) => {
        const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/team`;
        // const res = await fetch(`${BASE_URL}/getTeams`, {
        //     method: "GET",
        //     headers: {
        //         Authorization: `Bearer ${ctx.token}`,
        //         "Content-Type": "application/json",
        //     },
        // });
        // const json = await res.json() as unknown;
        // console.log("raw TEAM GET response", json);
        // const validated = getTeamsResponseSchema.parse(json);
        // console.log("validated response", validated);
        // return validated;

        const validated = await fetchAndValidate(
            fetch(`${BASE_URL}/getTeams`, {
                method: "GET",
                headers: {
                    Authorization: `Bearer ${ctx.token}`,
                    "Content-Type": "application/json",
                },
            }),
            getTeamsResponseSchema
        );
        // console.log("validated TEAM GET response", validated);
        return validated;
    }),


    // to fetch the worker of a team
    getWorkersWhileAssignment: publicProcedure
        .input(z.object({ complaintId: z.number() }))
        .query(async ({ ctx, input }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/team`;
            // const res = await fetch(`${BASE_URL}/getWorkers/${input.complaintId}`, {
            //     method: "GET",
            //     headers: {
            //         Authorization: `Bearer ${ctx.token}`,
            //         "Content-Type": "application/json",
            //     },
            // });
            // const json = await res.json() as unknown;
            // console.log("raw response workers", json);
            // const validated = getTeamWorkersResponseSchema.parse(json);
            // console.log("validated response", validated);
            // return validated;

            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/getWorkers/${input.complaintId}`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${ctx.token}`,
                        "Content-Type": "application/json",
                    },
                }),
                getTeamWorkersResponseSchema
            );
            // console.log("validated response of workers while assignment", validated);
            return validated;
        }),



    myTeam: publicProcedure
        .query(async ({ ctx }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/team`;
            // const res = await fetch(`${BASE_URL}/myTeam`, {
            //     method: "GET",
            //     headers: {
            //         Authorization: `Bearer ${ctx.token}`,
            //         "Content-Type": "application/json",
            //     },
            // });
            // const json = await res.json() as unknown;
            // console.log("raw response", json);
            // const validated = getTeamWorkersResponseSchema.parse(json);
            // console.log("validated response", validated);
            // console.log("my team workers", validated?.data?.workers);
            // return validated;

            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/myTeam`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${ctx.token}`,
                        "Content-Type": "application/json",
                    },
                }),
                getTeamWorkersResponseSchema
            );
            // console.log("validated response", validated);
            // console.log("my team workers", validated?.data?.workers);
            return validated;
        }),

    getTeamHierarchy: publicProcedure
        .query(async ({ ctx }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/team`;
            // const res = await fetch(`${BASE_URL}/getTeamHierarchy`, {
            //     method: "GET",
            //     headers: {
            //         Authorization: `Bearer ${ctx.token}`,
            //         "Content-Type": "application/json",
            //     },
            // });
            // const json = await res.json() as unknown;
            // console.log("raw response", json);
            // const validated = getTeamHierarchyResponseSchema.parse(json);
            // console.log("validated response", validated);
            // return validated;

            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/getTeamHierarchy`, {
                    method: "GET",
                    headers: {
                        Authorization: `Bearer ${ctx.token}`,
                        "Content-Type": "application/json",
                    },
                }),
                getTeamHierarchyResponseSchema
            );
            // console.log("validated response", validated);
            return validated;
        }),

    // /api/team/addManagerToTeam
    addManagerToTeam: publicProcedure
        .input(z.object({
            teamId: z.number(),
            managerId: z.string(),
        }))
        .mutation(async ({ ctx, input }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/team`;
            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/addManagerToTeam`, {
                    method: "POST",
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${ctx.token}`,
                    },
                    body: JSON.stringify(input),
                }),
                addManagerToTeamResponseSchema
            );
            // console.log("validated response of add manager to team", validated);
            return validated;
        }),


        // /teams/getManagers
    getManagers: publicProcedure
    // 1. Allow teamId to be null or undefined
    .input(z.object({ teamId: z.number().nullable().optional() }))
    .query(async ({ ctx, input }) => {
        const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/team`;
        
        // 2. Conditionally append the query parameter if it exists
        const url = input.teamId != null 
            ? `${BASE_URL}/getManagers?teamId=${input.teamId}`
            : `${BASE_URL}/getManagers`;

        const validated = await fetchAndValidate(
            fetch(url, {
                method: "GET",
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${ctx.token}`,
                },
            }),
            getManagersResponseSchema
        );
        return validated;
    }),
});