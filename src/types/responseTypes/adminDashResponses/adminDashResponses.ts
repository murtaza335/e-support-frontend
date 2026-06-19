import {z} from 'zod';
import { responseSchema } from '~/lib/responseSchema';
import { teamWorkerStatusEnum } from '~/types/enums';
import { teamWorkerSchema } from '~/types/teams/teamWorker';

// Schema for individual unapproved registration
export const unapprovedRegistrationSchema = z.object({
  id: z.string(),
  firstName: z.string(),
  lastName: z.string(),
  email: z.string().email(),
  picUrl: z.string().nullable(),
  phone: z.string().nullable(),
  role: z.string(),
  department: z.string(),
  officeNumber: z.string().nullable(),
  designation: z.string().nullable(),
  locationId: z.number(),
  location: z.string(),
  createdAt: z.string().datetime(),
  teamName: z.string().nullable(),
});

// Schema for the array of unapproved registrations
export const unapprovedRegistrationsDataSchema = z.object({
    unapprovedUsers: z.array(unapprovedRegistrationSchema),
});
export const unapprovedRegistrationsResponseSchema = responseSchema(unapprovedRegistrationsDataSchema);

const privilegesSchema = z.record(z.unknown());
export type Privileges = z.infer<typeof privilegesSchema>;
export const managerSchema = z.object({
  id: z.string(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  picUrl: z.string().nullable(),
  privileges: privilegesSchema.optional()
});
export type Manager = z.infer<typeof managerSchema>;
export const memberSchema = z.object({
  id: z.number(),
  name: z.string(),
  email: z.string().email(),
  phone: z.string().nullable(),
  picUrl: z.string().nullable(),
  status: teamWorkerStatusEnum,
  joinDate: z.string().date(),
  points: z.number()
});
export type Member = z.infer<typeof memberSchema>;

// "teams": [
//   {
//     "id": "number",
//     "name": "string",
//     "managers": [
//       {
//         "id": "string",
//         "name": "string",
//         "email": "string",
//         "phone": "string",
//         "picUrl": "string",
//         "privileges": {}
//       }
//     ],
//     "members": [...]
//   }
// ]

export const teamSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string(),
  createdDate: z.string().date(),
  managers: z.array(managerSchema).nullable(),
  members: z.array(memberSchema),
});
export type Team = z.infer<typeof teamSchema>;



export const getTeamHierarchyDataSchema = z.object({
  teams: z.array(teamSchema),
});

export const getTeamHierarchyResponseSchema = responseSchema(getTeamHierarchyDataSchema);

// {
//   "success": true,
//   "message": "Manager added to team successfully",
//   "data": {
//     "newManager": {
//       "id": "number",
//       "teamId": "number",
//       "managerId": "string",
//       "assignedAt": "string (ISO Date)"
//     }
//   }
// }

// export const addManagerToTeamDataSchema = responseSchema(z.object({
//   newManager: z.object({
//     id: z.number(),
//     teamId: z.number(),
//     managerId: z.string(),
//     assignedAt: z.string().datetime(),
//   }),
// }));

// export const addManagerToTeamResponseSchema = responseSchema(addManagerToTeamDataSchema);

// {
//   "status": 200,
//   "message": "Managers fetched successfully",
//   "success": true,
//   "data": {
//     "managers": [
//       {
//         "id": "uuid-string-here",
//         "managerName": "John Doe",
//         "teams": [
//           { "teamId": 2, "teamName": "Hardware Maintenance", "status": "active" },
//           { "teamId": 4, "teamName": "Network Admins", "status": "inactive" }
//         ],
//         "status": "active"
//       }
//     ]
//   }
// }
export const getManagersDataSchema = z.object({
  managers: z.array(z.object({
    id: z.string(),
    managerName: z.string(),
    teams: z.array(z.object({
      teamId: z.number(),
      teamName: z.string(),
      status: z.enum(['active', 'inactive']),
    })).nullable(),
    status: z.enum(['active', 'inactive']),
  })),
});

export const getManagersResponseSchema = responseSchema(getManagersDataSchema);