// import { stat } from "fs";
import {boolean, z} from "zod";
import { responseSchema } from "~/lib/responseSchema";
import { teamWorkerStatusEnum } from "../enums";
// import { P } from "node_modules/framer-motion/dist/types.d-Bq-Qm38R";

export const getTeamDataSchema = z.object({
    id: z.string(),
    name: z.string(),
    description: z.string().optional(),
    createdAt: z.string(),
    updatedAt: z.string(),
});

export const getTeamResponseSchema = z.object({
    data: getTeamDataSchema,
    message: z.string(),
    success: z.boolean(),
});

export const getTeamWorkersDataSchema = z.object({
    workers: z.array(
      z.object({
        workerId: z.number(),
        workerUserId: z.string(),
        workerPic: z.string().nullable().optional(), // string | null | undefined (Good)
        teamId: z.number(),
        workerName: z.string(),
        status: teamWorkerStatusEnum,
        // near: z.boolean().optional(), feature no longer supported
        queueCount: z.number().optional(),
        isAssignedToThisComplaint: z.boolean().optional(),
        Points: z.number().optional()
      })
    ).nullable().optional(),

    managers: z.array(
      z.object({
        id: z.string(),
        name: z.string(),
      })
    ).nullable().optional(),

    team: z.object({
      id: z.number().optional(),
      name: z.string().optional(),
    }).nullable().optional(),

});

export const getTeamsDataSchema = z.object({
 teams: z.array(z.object({
    id: z.number(),
    name: z.string(),
    managers : z.array(z.object({
        id: z.string(),
        name: z.string(),
    }).optional()).optional(),
})) });


export const getTeamsResponseSchema = responseSchema(getTeamsDataSchema);
export const getTeamWorkersResponseSchema = responseSchema(getTeamWorkersDataSchema);

export type GetTeamResponse = z.infer<typeof getTeamResponseSchema>;
export type GetTeamData = z.infer<typeof getTeamDataSchema>;
export type GetTeamWorkersResponse = z.infer<typeof getTeamWorkersResponseSchema>;
export type GetTeamWorkersData = z.infer<typeof getTeamWorkersDataSchema>;
export type GetTeamsResponse = z.infer<typeof getTeamsResponseSchema>;
export type GetTeamsData = z.infer<typeof getTeamsDataSchema>;

// get all workers


// {
//   "status": 200,
//   "success": true,
//   "message": "Workers fetched successfully",
//   "data": {
//     "workers": [
//       {
//         "id": "uuid-worker-1234-5678",
//         "workerName": "Alex Mercer",
//         "picUrl": "https://example.com/images/alex.png",
//         "status": "active",
//         "teams": [
//           {
//             "teamId": 5,
//             "teamName": "Hardware Maintenance",
//             "status": "active"
//           },
//           {
//             "teamId": 8,
//             "teamName": "Network Support",
//             "status": "busy"
//           }
//         ]
//       },
//       {
//         "id": "uuid-worker-9012-3456",
//         "workerName": "Sarah Connor",
//         "picUrl": null,
//         "status": "inactive",
//         "teams": [
//           {
//             "teamId": 5,
//             "teamName": "Hardware Maintenance",
//             "status": "inactive"
//           }
//         ]
//       }
//     ]
//   }
// }

export const getAllWorkersDataSchema = z.object({
    workers: z.array(
      z.object({
        id: z.string(),
        workerName: z.string(),
        picUrl: z.string().nullable(),
        status: z.enum(["active", "inactive"]),
        teams: z.array(
          z.object({
            teamId: z.number(),
            teamName: z.string(),
            status: z.enum(["active", "busy", "inactive"]),
          })
        ).optional(),
      })
    ),
});

export const getAllWorkersResponseSchema = responseSchema(getAllWorkersDataSchema);

