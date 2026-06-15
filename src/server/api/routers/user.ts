import { createTRPCRouter, publicProcedure } from "../trpc";
import { unknown, z } from "zod";
import type { userMetadata } from "~/store/user-metadata-store";
import { getMyInfoResponseSchema, getUserInfoResponseSchema } from "~/types/responseTypes/userResponses/user";
import { getAllUsersResponseSchema } from "~/types/user/allUsersSchema";
import { getUserMetadataResponseSchema } from "~/types/responseTypes/userResponses/metadata";
import { fetchAndValidate } from "../helpers/fetchAndValidate";

export const userRouter = createTRPCRouter({

    // get all users
    getAllUsers: publicProcedure.query(async ({ ctx }) => {
        const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;
        // const res = await fetch(`${BASE_URL}/getAllUsers`, {
        //     headers: {
        //         Authorization: `Bearer ${ctx.token}`,
        //         "Content-Type": "application/json",
        //     },
        // });
        // const json = await res.json() as unknown;
        // // console.log("raw response of get all users", json);
        // // Validate the response with our schema
        // const validated = getAllUsersResponseSchema.parse(json);
        // console.log("validated response of get all users", validated);
        // return validated.success ? validated : null;

        const validated = await fetchAndValidate(
            fetch(`${BASE_URL}/getAllUsers`, {
                headers: {
                    Authorization: `Bearer ${ctx.token}`,
                    "Content-Type": "application/json",
                },
            }),
            getAllUsersResponseSchema
        );
        // console.log("validated response of get all users", validated);
        return validated;
    }),

    // get my info
    getMyInfo: publicProcedure
        .query(async ({ ctx }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;
            // const res = await fetch(`${BASE_URL}/getMyInfo`, {
            //     headers: {
            //         Authorization: `Bearer ${ctx.token}`,
            //     },
            // });
            // const json = await res.json() as unknown;
            // console.log("raw response", json);
            // const validated = getMyInfoResponseSchema.parse(json);
            // return validated.success ? validated : null;

            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/getMyInfo`, {
                    headers: {
                        Authorization: `Bearer ${ctx.token}`,
                    },
                }),
                getMyInfoResponseSchema
            );
            return validated;
        }),

    // get user info by id
    getUserInfo: publicProcedure
        .input(z.object({ id: z.string() }))
        .query(async ({ ctx, input }) => {
            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;
            // const res = await fetch(`${BASE_URL}/getUserInfo/${input.id}`, {
            //     headers: {
            //         Authorization: `Bearer ${ctx.token}`,
            //     },
            // });
            // const json = await res.json() as unknown;
            // console.log("raw response", json);
            // const validated = getUserInfoResponseSchema.parse(json);
            // return validated.success ? validated : null;

            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/getUserInfo/${input.id}`, {
                    headers: {
                        Authorization: `Bearer ${ctx.token}`,
                    },
                }),
                getUserInfoResponseSchema
            );
            return validated;
        }),

    // get user metadata
    getUserMetadata: publicProcedure
        .query(async ({ ctx }) => {

            const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/auth`;
            // const res = await fetch(`${BASE_URL}/metadata`, {
            //     headers: {
            //         Authorization: `Bearer ${ctx.token}`,
            //     },
            // });
            // const json = await res.json() as unknown;
            // console.log("raw response of user metadata: ", json);
            // const validated = getUserMetadataResponseSchema.parse(json);
            // return validated.success ? validated : null;

            const validated = await fetchAndValidate(
                fetch(`${BASE_URL}/metadata`, {
                    headers: {
                        Authorization: `Bearer ${ctx.token}`,
                    },
                }),
                getUserMetadataResponseSchema
            );
            return validated;
        }),
});
