
import { createTRPCRouter, publicProcedure } from "../trpc";
import { z } from "zod";
import { responseWithoutDataSchema } from "~/lib/responseSchema";
import { unapprovedRegistrationsResponseSchema } from "~/types/responseTypes/adminDashResponses/adminDashResponses";
import { getAllUsersResponseSchema } from "~/types/user/allUsersSchema";
import { fetchAndValidate } from "../helpers/fetchAndValidate";
import { userRolesEnum } from "~/types/enums";
import { addUserResponseSchema } from "~/types/responseTypes/userResponses/addUser";
import { filterParamsSchema } from "~/types/searchParams";
import { appendFilterParams } from "~/types/searchParams";

// const validated = await fetchAndValidate(
//             fetch(`${BASE_URL}/activateComplaint`, {
//                 method: "PUT",
//                 headers: {
//                     'Content-Type': 'application/json',
//                     Authorization: `Bearer ${ctx.token}`,
//                 },
//                 body: JSON.stringify(input),
//             }),
//             responseWithoutDataSchema
//         );


export const adminDashRouter = createTRPCRouter({
    // Add your admin dashboard related procedures here

    // fetch all unapproved user registrations
    getUnapprovedRegistrations: publicProcedure.query(async ({ ctx }) => {
        const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;
        // const res = await fetch(`${BASE_URL}/getUnapprovedUsers`, {
        //     headers: {
        //         Authorization: `Bearer ${ctx.token}`,
        //         "Content-Type": "application/json",
        //     },
        // });
        // const json = await res.json() as unknown;
        // console.log("raw response", json);
        // console.log("unapproved registrations", json);
        // const validated = unapprovedRegistrationsResponseSchema.parse(json);
        // if (!validated?.data?.success) {
        //     console.error("Validation error", validated.error);
        //     throw new Error("Invalid response from API");
        // }

        const validated = await fetchAndValidate(
            fetch(`${BASE_URL}/getUnapprovedUsers`, {
                method: "GET",
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${ctx.token}`,
                },
            }),
            unapprovedRegistrationsResponseSchema
        );
        console.log("validated response of unapproved registrations", validated);

        return validated;
    }),

    // approve the user 
    approveUser: publicProcedure
        .input(z.object({ USERID: z.string() }))
        .mutation(async ({ ctx, input }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
            // const res = await fetch(`${BASE_URL}/approve-user`, {    
            //     method: "POST",
            //     headers: {
            //         Authorization: `Bearer ${ctx.token}`,
            //         "Content-Type": "application/json",
            //     },
            //     body: JSON.stringify({ USERID: input.USERID }),
            // });
            // const json = await res.json() as unknown;
            // console.log("raw response of approve user", json);
            // const validated = responseWithoutDataSchema.parse(json);
            // console.log("validated response of approve user", validated);

            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/approve-user`, {
                    method: "POST",
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${ctx.token}`,
                    },
                    body: JSON.stringify({ USERID: input.USERID }),
                }),
                responseWithoutDataSchema
            );
            console.log("validated response of approve user", validated);
            return validated;

        }),


    // reject a user
    rejectUser: publicProcedure
        .input(z.object({ USERID: z.string() }))
        .mutation(async ({ ctx, input }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
            // const res = await fetch(`${BASE_URL}/reject-user`, {
            //     method: "DELETE",
            //     headers: {
            //         Authorization: `Bearer ${ctx.token}`,
            //         "Content-Type": "application/json",
            //     },
            //     body: JSON.stringify({ USERID: input.USERID }),
            // });
            // const json = await res.json() as unknown;
            // console.log("raw response of reject user", json);
            // const validated = responseWithoutDataSchema.parse(json);
            // console.log("validated response of reject user", validated);

            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/reject-user`, {
                    method: "DELETE",
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${ctx.token}`,
                    },
                    body: JSON.stringify({ USERID: input.USERID }),
                }),
                responseWithoutDataSchema
            );
            console.log("validated response of reject user", validated);
            return validated;
        }),



    // getAll users 
    getAllUsers: publicProcedure.query(async ({ ctx }) => {
        const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;
        // const res = await fetch(`${BASE_URL}/getAllUsers`, {
        //     headers: {
        //         Authorization: `Bearer ${ctx.token}`,
        //         "Content-Type": "application/json",
        //     },
        // });
        // const json = await res.json() as unknown;
        // console.log("raw response of get all users", json);
        // const validated = getAllUsersResponseSchema.parse(json);
        // console.log("validated response of get all users", validated);

        // const validated = await fetchAndValidate(
        //     fetch(`${BASE_URL}/getAllUsers`, {
        //         method: "GET",
        //         headers: {
        //             'Content-Type': 'application/json',
        //             Authorization: `Bearer ${ctx.token}`,
        //         },
        //     }),
        //     getAllUsersResponseSchema    
        // );
        // console.log("validated response of get all users", validated);
        // return validated;

        const validated = await fetchAndValidate(
            fetch(`${BASE_URL}/getAllUsers`, {
                method: "GET",
                headers: {
                    'Content-Type': 'application/json',
                    Authorization: `Bearer ${ctx.token}`,
                },
            }),
            getAllUsersResponseSchema
        );
        return validated;
    }),

    //     {
    //   "firstName": "Jane",
    //   "lastName": "Smith",
    //   "email": "jane.smith@example.com",
    //   "phone": "+923001234567",
    //   "role": "manager",       // Strictly "employee" or "manager"
    //   "locationId": 81,        // Number (Optional if Manager, defaults to 81)
    //   "teamId": 5,             // Number (Required if role is "manager")
    //   "department": "HR",      // String (Optional, ignored if manager)
    //   "designation": "Lead",   // String (Optional, ignored if manager)
    //   "officeNumber": "101A"   // String (Optional)
    // }

    addUser: publicProcedure
        .input(z.object({
            email: z.string().email(),
            firstName: z.string().min(1),
            lastName: z.string().min(1),
            phone: z.string().min(1),
            role: userRolesEnum,
            locationId: z.number().optional(),
            teamId: z.number().optional(),
            department: z.string().optional(),
            designation: z.string().optional(),
            officeNumber: z.string().optional(),
        }))
        .mutation(async ({ ctx, input }) => {

            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/users/create`, {
                    method: "POST",
                    headers: {
                        'Content-Type': 'application/json',
                        Authorization: `Bearer ${ctx.token}`,
                    },
                    body: JSON.stringify(input),
                }),
                addUserResponseSchema
            );
            console.log("validated response of add user", validated);
            return validated;
        }),

    // Small helper for assigned worker objects returned by the query
    // export interface AssignedWorker {
    //   workerId: number | null;
    //   workerName: string | null;
    // }

    // // Single complaint item returned in the complaints array
    // export interface ComplaintItem {
    //   id: number;
    //   title: string;
    //   employeeId: string;
    //   employeeName: string;
    //   categoryId: number;
    //   subCategoryId: number;
    //   issueOptionId?: number | null;
    //   customDescription?: string | null;
    //   device?: string | null;
    //   submissionPreference?: 'remote' | 'on_site' | 'call_back' | string;
    //   assignedWorkers: AssignedWorker[]; // JSON array from DB, '[]' when none
    //   status: string;
    //   priority: 'low' | 'medium' | 'high' | 'urgent' | string;
    //   teamId?: number | null;
    //   escalationLevel?: number | null;
    //   createdAt: string; // ISO timestamp (serialize/format as needed)
    //   categoryName?: string | null;
    //   subCategoryName?: string | null;
    //   issueOptionName?: string | null;
    // }

    // // Full response shape from the controller getComplainsAdmin
    // export interface GetComplainsAdminResponse {
    //   message: string;
    //   success: boolean;
    //   data: {
    //     complaints: ComplaintItem[];
    //     pagination: {
    //       page: number;
    //       limit: number;
    //       total: number;
    //       hasMore: boolean;
    //     };
    //   };
    // }

    getAllComplaintsAdmin: publicProcedure
    .input(
        z.object({
            page: z.number().int().positive().default(1),
            limit: z.number().int().positive().default(10),
            teamId: z.number().int().positive().optional(),
        }).merge(filterParamsSchema).optional()
    )
    .query(async ({ ctx, input }) => {
        const page = input?.page ?? 1;
        const limit = input?.limit ?? 10;
        const teamId = input?.teamId;

        const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;

        const params = new URLSearchParams({
            page: String(page),
            limit: String(limit),
            ...(teamId !== undefined && { teamId: String(teamId) }),
        });

        if (input) {
          const { page: _, limit: __, teamId: ___, ...filters } = input;
          appendFilterParams(params, filters);
        }

        const validated = await fetchAndValidate(
            fetch(`${BASE_URL}/getComplainsAdmin?${params.toString()}`, {
                method: "GET",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${ctx.token}`,
                },
            }),
            z.object({
                message: z.string(),
                success: z.boolean(),
                data: z.object({
                    complaints: z.array(
                        z.object({
                            id: z.number(),
                            title: z.string(),
                            employeeId: z.string(),
                            employeeName: z.string(),
                            categoryId: z.number(),
                            subCategoryId: z.number(),
                            issueOptionId: z.number().nullable().optional(),
                            customDescription: z.string().nullable().optional(),
                            device: z.string().nullable().optional(),
                            submissionPreference: z.string(), // Captures 'remote' | 'on_site' | etc.
                            assignedWorkers: z.array(
                                z.object({
                                    workerId: z.number().nullable(),
                                    workerName: z.string().nullable(),
                                })
                            ),
                            status: z.string(),
                            priority: z.string(), // Captures 'low' | 'medium' | 'high' | 'urgent' | etc.
                            teamId: z.number().nullable().optional(),
                            escalationLevel: z.number().nullable().optional(),
                            createdAt: z.string(),
                            categoryName: z.string().nullable().optional(),
                            subCategoryName: z.string().nullable().optional(),
                            issueOptionName: z.string().nullable().optional(),
                        })
                    ),
                    pagination: z.object({
                        page: z.number(),
                        limit: z.number(),
                        total: z.coerce.number(), // Coerces database count string to number safely
                        hasMore: z.boolean(),
                    }),
                }),
            })
        );

        console.log("validated response of get all complaints admin", validated);

        return validated;
    }),



});

