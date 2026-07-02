import { z } from "zod";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import { getAllWorkersResponseSchema, getTeamsResponseSchema, getTeamWorkersResponseSchema } from "~/types/responseTypes/teamResponses";
import { getTeamHierarchyResponseSchema } from "~/types/responseTypes/adminDashResponses/adminDashResponses";
import { fetchAndValidate } from "../helpers/fetchAndValidate";
import { getManagersResponseSchema } from "~/types/responseTypes/adminDashResponses/adminDashResponses";
import { responseWithoutDataSchema } from "~/lib/responseSchema";
import { getCategoryDetailsResponseSchema } from "~/types/responseTypes/categories";
import { addUserResponseSchema } from "~/types/responseTypes/userResponses/addUser";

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
    // we also now have to pass the teamId as optional parameter to get the workers of a specific team, if not provided it will fetch the workers of the team of the logged in user
    getWorkersWhileAssignment: publicProcedure
        .input(z.object({ complaintId: z.number(), teamId: z.number().optional().nullable() }))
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
                fetch(`${BASE_URL}/getWorkers/${input.complaintId}${input.teamId ? `?teamId=${input.teamId}` : ''}`, {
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


    // now adding teamId as a query parameter to fetch the workers of a specific team, if not provided it will fetch the workers under the logged in manager's all teams
    myTeam: publicProcedure
        .input(z.object({ teamId: z.string().optional().nullable() }))
        .query(async ({ ctx, input }) => {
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
                fetch(`${BASE_URL}/myTeam?${input.teamId ? `teamId=${input.teamId}` : ''}`, {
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
                responseWithoutDataSchema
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

    //     Remove Manager From Team
    // Route: DELETE /api/team/removeManagerFromTeam
    // Auth: requireAuth, requireAdmin
    // Request Body:
    // JSON
    // {
    //   "teamId": "number",
    //   "managerId": "string"
    // }


    // Response:
    // JSON
    // {
    //   "success": true,
    //   "message": "Manager removed from team successfully."
    // }



    removeManagerFromTeam: publicProcedure
        .input(z.object({
            teamId: z.number(),
            managerId: z.string(),
        }))
        .mutation(async ({ ctx, input }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/team`;
            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/removeManagerFromTeam`, {
                    method: "DELETE",
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${ctx.token}`,
                    },
                    body: JSON.stringify(input),
                }),
                responseWithoutDataSchema
            );
            // console.log("validated response of remove manager from team", validated);
            return validated;
        }),

    //         Route: POST /api/complain/upsertCategory
    // Auth: requireAuth, requireAdmin
    // Request Body:

    // JSON
    // {
    //   "id": "number (optional, include only when updating an existing category)",
    //   "name": "string (required, the name of the category/team)",
    //   "description": "string (optional, applies the description to the automatically generated team)"
    // }


    // Response Notes:
    // Create (No id provided): The system automatically creates a new ComplaintCategory and a synchronized Team sharing the exact same id. If no description is provided, it defaults to null.
    // Update (id provided): The system updates the name of the specified ComplaintCategory and automatically syncs the update to the corresponding Team. The team's description is only updated if the description string is included in the payload.

    upsertCategory: publicProcedure
        .input(z.object({
            categoryId: z.number().optional(),
            name: z.string(),
            description: z.string().optional(),
        }))
        .mutation(async ({ ctx, input }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/complain`;
            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/upsertCategory`, {
                    method: "POST",
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${ctx.token}`,
                    },
                    body: JSON.stringify(input),
                }),
                responseWithoutDataSchema
            );
            // console.log("validated response of remove manager from team", validated);
            return validated;
        }),

    // Route: GET /api/complain/categoryDetails/:categoryId

    getCategoryDetails: publicProcedure
        .input(z.object({ categoryId: z.number() }))
        .query(async ({ ctx, input }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/complain`;
            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/categoryDetails/${input.categoryId}`, {
                    method: "GET",
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${ctx.token}`,
                    },
                }),
                getCategoryDetailsResponseSchema
            );
            // console.log("validated response of get category details", validated);
            return validated;
        }),

    massUpsertSubCategories: publicProcedure
        .input(z.object({
            categoryId: z.number(),
            subCategories: z.array(
                z.object({
                    id: z.number().optional(),
                    name: z.string(),
                    issueOptions: z
                        .array(
                            z.object({
                                id: z.number().optional(),
                                name: z.string(),
                            })
                        )
                        .optional()
                        .default([]),
                })
            ),
        }))
        .mutation(async ({ ctx, input }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/complain`;

            const validated = await fetchAndValidate(
                fetch(
                    `${BASE_URL}/massUpsertSubCategories/${input.categoryId}`,
                    {
                        method: "POST",
                        headers: {
                            "Content-Type": "application/json",
                            Authorization: `Bearer ${ctx.token}`,
                        },
                        body: JSON.stringify({
                            subCategories: input.subCategories,
                        }),
                    }
                ),
                responseWithoutDataSchema
            );

            return validated;
        }),


    // add worker to team 

    addWorkerToTeam: publicProcedure
        .input(z.object({
            teamId: z.number(),
            workerId: z.string(),
        }))
        .mutation(async ({ ctx, input }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/team`;
            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/addWorkerToTeam`, {
                    method: "POST",
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${ctx.token}`,
                    },
                    body: JSON.stringify(input),
                }),
                responseWithoutDataSchema
            );
            // console.log("validated response of add worker to team", validated);
            return validated;
        }),


    // remove worker from team
    removeWorkerFromTeam: publicProcedure
        .input(z.object({
            teamId: z.number(),
            workerId: z.string(),
        }))
        .mutation(async ({ ctx, input }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/team`;
            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/removeWorkerFromTeam`, {
                    method: "DELETE",
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${ctx.token}`,
                    },
                    body: JSON.stringify(input),
                }),
                responseWithoutDataSchema
            );
            // console.log("validated response of remove worker from team", validated);
            return validated;
        }),


    // create new worker
    createWorker: publicProcedure
        .input(z.object({
            email: z.string().email(),
            firstName: z.string().min(1),
            lastName: z.string().min(1),
            phone: z.string().min(1),
            teamId: z.number().optional(),
        }))
        .mutation(async ({ ctx, input }) => {

            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/users/create-worker`, {
                    method: "POST",
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${ctx.token}`,
                    },
                    body: JSON.stringify(input),
                }),
                addUserResponseSchema
            );
            return validated;
        }),


        getAllWorkers: publicProcedure
        .query(async ({ ctx }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/team`;
            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/getAllWorkers`, {
                    method: "GET",
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${ctx.token}`,
                    },
                }),
                getAllWorkersResponseSchema
            );
            // console.log("validated response of get all workers", validated);
            return validated;
        }),


});