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


export const teamSchema = z.object({
  id: z.number(),
  name: z.string(),
  description: z.string(),
  categoryId: z.number(),
  createdDate: z.string().date(),
  managers: z.array(managerSchema).nullable(),
  members: z.array(memberSchema),
});
export type Team = z.infer<typeof teamSchema>;



export const getTeamHierarchyDataSchema = z.object({
  teams: z.array(teamSchema),
});

export const getTeamHierarchyResponseSchema = responseSchema(getTeamHierarchyDataSchema);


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