import z from "zod";
import { responseSchema } from "~/lib/responseSchema";
// {
//   "userId": "uuid-string-here",
//   "email": "jane.smith@example.com",
//   "temporaryPassword": "base64StringX1!"
// }

export const addUserDataSchema = z.object({
    userId: z.string(),
    email: z.string().email(),
    temporaryPassword: z.string(),
});

export type AddUserData = z.infer<typeof addUserDataSchema>;

export const addUserResponseSchema = responseSchema(addUserDataSchema);
export type AddUserResponse = z.infer<typeof addUserResponseSchema>;
