import { z } from 'zod';
import { userRolesEnum } from '../enums';
import { responseSchema } from '~/lib/responseSchema';

// {
//   "message": "Users fetched successfully",
//   "success": true,
//   "data": {
//     "users": [
//       {
//         "id": "string",
//         "firstName": "string",
//         "lastName": "string",
//         "email": "string",
//         "picUrl": "string",
//         "officeNumber": "string",
//         "department": "string",
//         "designation": "string",
//         "phone": "string",
//         "locationName": "string",
//         "role": "string",
//         "codesGenerated": 0,
//         "createdAt": "string (ISO)",
//         "updatedAt": "string (ISO)",
//         "teams": [
//           {
//             "id": 1,
//             "name": "ICT Support"
//           },
//           {
//             "id": 3,
//             "name": "Hardware Maintenance"
//           }
//         ],
//         "points": 15
//       }
//     ]
//   }
// }


export const userSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  picUrl: z.string().optional(),
  officeNumber: z.string().optional().nullable(),
  department: z.string().optional().nullable(),
  designation: z.string().optional().nullable(),
  phone: z.string(),
  locationName: z.string().optional(),
  role: userRolesEnum,
  codesGenerated: z.number().optional(),
  createdAt: z.string(),
  updatedAt: z.string(),
  points: z.number().nullable(),
  teams: z.array(z.object({
    id: z.number().optional(),
    name: z.string().optional(),
  })).nullable().optional(),
});

export const getAllUsersResponseSchema = responseSchema(z.object({
  users: z.array(userSchema),
}));

export type User = z.infer<typeof userSchema>;
export type GetAllUsersResponse = z.infer<typeof getAllUsersResponseSchema>;
