
import { createTRPCRouter, publicProcedure } from "../trpc";
import { z } from "zod";
import { responseWithoutDataSchema } from "~/lib/responseSchema";
import { unapprovedRegistrationsResponseSchema } from "~/types/responseTypes/adminDashResponses/adminDashResponses";
import { getAllUsersResponseSchema } from "~/types/user/allUsersSchema";
import { fetchAndValidate } from "../helpers/fetchAndValidate";
import { userRolesEnum } from "~/types/enums";
import { addUserResponseSchema } from "~/types/responseTypes/userResponses/addUser";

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

});

