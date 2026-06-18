import z from "zod";
import { responseSchema } from "~/lib/responseSchema";

// {
//   "exist": true,
//   "isCodeGenerated": 0,    // 0 = Needs to generate codes (Onboarding), 1 = Codes already generated
//   "id": "123e4567-e89b-12d3-a456-426614174000",
//   "firstName": "Jane",
//   "lastName": "Doe",
//   "email": "jane.doe@example.com",
//   "phone": "+923001234567",
//   "role": "manager",       // "admin" | "manager" | "worker" | "employee"
//   "department": "ICT-Support",
//   "designation": "5",      // Represents Team ID for Managers/Workers
//   "locationId": 81
// }

export const UserMetadataSchema = z.object({
    isCodeGenerated: z.number(),
        id: z.string(),
        firstName: z.string(),
        lastName: z.string(),
        email: z.string().email(),
        phone: z.string(),
        role: z.string(),
        department: z.string(),
        designation: z.string(),
        locationId: z.number(),
        teams : z.array(z.object({
            id: z.string(),
            name: z.string(),
        }))
});

export const getUserMetadataDataSchema = z.object({
    user: UserMetadataSchema,
});

export type getUserMetadata= z.infer<typeof getUserMetadataDataSchema>;
export const getUserMetadataResponseSchema = responseSchema(getUserMetadataDataSchema);
export type getUesrMetadataResponse = z.infer<typeof getUserMetadataResponseSchema>;
// infer the type from the schema
export type userMetadata = z.infer<typeof UserMetadataSchema>;
