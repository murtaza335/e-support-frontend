// this file contains the type decalarations for the auth responses using zod
import { z } from 'zod';
import { responseSchema } from '~/lib/responseSchema';
import { userRolesEnum } from '../enums';


// login response data schema 
export const loginDataSchema = z.object({
  accessToken: z.string().optional(),
  user: z.object({
    id: z.string(),
    firstName: z.string(),
    lastName: z.string(),
    email: z.string().email(),
    role: userRolesEnum,
    department: z.string(),
    designation: z.string(),
    locationId: z.number(),
    isCodeGenerated: z.number(),
    teams: z.array(
      z.object({
        id: z.number(),
        name: z.string(),
      })
    ).optional(),
  }).nullable().optional()
});

export const loginResponseSchema = responseSchema(loginDataSchema);
export type LoginData = z.infer<typeof loginDataSchema>;
export type LoginResponse = z.infer<typeof loginResponseSchema>;


// change password repsponse data schema
export const changePasswordDataSchema = z.object({
  message : z.string(),
});
export const changePasswordResponseSchema = responseSchema(changePasswordDataSchema);
export type ChangePasswordData = z.infer<typeof changePasswordDataSchema>;
export type ChangePasswordResponse = z.infer<typeof changePasswordResponseSchema>;


// approve user response data schema
export const approveUserDataSchema = z.object({
  message: z.string(),
});
export type ApproveUserResponse = z.infer<typeof approveUserDataSchema>;
export type approveUserResponse = z.infer<typeof approveUserDataSchema>;

// generate codes response data schema
export const generateCodesDataSchema = z.object({
  codes: z.array(z.string()),
});
export const generateCodesResponseSchema = responseSchema(generateCodesDataSchema);
export type GenerateCodesData = z.infer<typeof generateCodesDataSchema>;
export type GenerateCodesResponse = z.infer<typeof generateCodesResponseSchema>;


export const loginWithCodeResponseSchema = responseSchema(z.object({
  resetToken: z.string(),
}));

