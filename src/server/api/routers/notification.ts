// import { get } from "http";
import { createTRPCRouter, publicProcedure } from "../trpc";
import { z } from "zod";
import { responseWithoutDataSchema } from "~/lib/responseSchema";
import { NotificationResponseSchema } from "~/types/responseTypes/notificationsResponses";
import { fetchAndValidate } from "../helpers/fetchAndValidate";

export const notificationRouter = createTRPCRouter({
  // Define your notification-related procedures here

  getNotifications: publicProcedure
  .input(z.object({ offset: z.number().optional() })) // add zod input schema
  .query(async ({ ctx, input }) => {
    const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;
    const offset = input?.offset ?? 0; // default to 0 if not provided

    // const res = await fetch(`${BASE_URL}/getNotifications?offset=${offset}`, {
    //   headers: {
    //     'Content-Type': 'application/json',
    //     Authorization: `Bearer ${ctx.token}`,
    //   },
    // });

    // const json = await res.json() as unknown;
    // console.log("notifications: ", json);
    // // Validate the response against the NotificationResponseSchema
    // const validated = NotificationResponseSchema.parse(json);
    // console.log("validated response", validated.data);
    // return validated.data;

    return fetchAndValidate(
      fetch(`${BASE_URL}/getNotifications?offset=${offset}`, {
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${ctx.token}`,
        },
      }),
      NotificationResponseSchema
    );
  }),

//   mark single notification as read
    markNotificationAsRead: publicProcedure
    .input(z.object({ id: z.number() }))
    .mutation(async ({ ctx, input }) => {
        const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;
        // const res = await fetch(`${BASE_URL}/markAsRead/${input.id}`, {
        //   method: "PUT",
        //   headers: {
        //     "Content-Type": "application/json",
        //     Authorization: `Bearer ${ctx.token}`,
        //   },
        // });

        // const json = await res.json() as unknown;
        // console.log("raw response", json);
        // const validated = responseWithoutDataSchema.parse(json);
        // return validated;
        return fetchAndValidate(
            fetch(`${BASE_URL}/markAsRead/${input.id}`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${ctx.token}`,
                },
            }),
            responseWithoutDataSchema
        );
      }),

    // mark all notifications as read
    markAllNotificationsAsRead: publicProcedure
    .mutation(async ({ ctx }) => {
        const BASE_URL = `${process.env.NEXT_PUBLIC_API_BASE_URL}/api/dash`;
        // const res = await fetch(`${BASE_URL}/markAllAsRead`, {
        //   method: "PUT",
        //   headers: {
        //     "Content-Type": "application/json",
        //     Authorization: `Bearer ${ctx.token}`,
        //   },
        // });
        // const json = await res.json() as unknown;
        // console.log("raw response", json);
        // const validated = responseWithoutDataSchema.parse(json);
        // console.log("validated response", validated);
        // return validated;
        // }),

        const validated =  fetchAndValidate(
            fetch(`${BASE_URL}/markAllAsRead`, {
                method: "PUT",
                headers: {
                    "Content-Type": "application/json",
                    Authorization: `Bearer ${ctx.token}`,
                },
            }),
            responseWithoutDataSchema
        );
        return validated;
    }),
    
    });
