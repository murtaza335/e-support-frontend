import { z } from "zod";

/** Notification as sent on the socket and by GET /notifications (guide 5.7). */
export const notificationSchema = z
  .object({
    id: z.number(),
    type: z.string(),
    complaintId: z.number().nullable(),
    message: z.string(),
    data: z.unknown().optional(),
    isRead: z.boolean(),
    readAt: z.string().nullable(),
    createdAt: z.string(),
  })
  .passthrough();

export type AppNotification = z.infer<typeof notificationSchema>;

type Listener = (n: AppNotification) => void;

/** Tiny pub-sub so toasts, the bell and open complaint pages can react to live notices. */
export function createNotificationBus() {
  const listeners = new Set<Listener>();
  return {
    subscribe(fn: Listener) {
      listeners.add(fn);
      return () => {
        listeners.delete(fn);
      };
    },
    publish(n: AppNotification) {
      listeners.forEach((fn) => fn(n));
    },
  };
}

export const notificationBus = createNotificationBus();
