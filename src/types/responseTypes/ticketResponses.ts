import { attachmentSchema } from "../attachments";
import { z } from 'zod';
import { ticketDetailsSchema } from "../tickets/ticketDetails";
import { responseSchema } from "~/lib/responseSchema";
import { complaintStatusEnum } from "../enums";
// import { timeStamp } from "console";

// "resolvedSummariesData": [
//                 {
//                     "workerId": 49,
//                     "resolvedSummary": "I have resolved this particular complaint by resolving it.",
//                     "workerName": "Saud Omais Khan"
//                 }
//             ]
//         },

// Schema for the data object of the response of 'getComplainInfo' containing ticket details and attachments
export const getComplainInfoDataObjectSchema = z.object({
    complaint: ticketDetailsSchema,
    formattedAttachments: z.object({
        employeeAttachments: z.array(attachmentSchema),
        workerAttachments: z.array(attachmentSchema),
    }),
    
});

// Schema for the response of 'getComplainInfo' API
export const getComplainInfoResponseSchema = responseSchema(getComplainInfoDataObjectSchema);

export const generateComplainDataSchema = z.object({
    complainId: z.number(),
});

export const generateComplainResponseSchema = responseSchema(generateComplainDataSchema);

export const getComplaintLogsDataSchema = z.object({
    logs: z.array(z.object( {
        id: z.number(),
        complaintId: z.number(),
        comment: z.string(),
        status: complaintStatusEnum,
        changedByName: z.string(),
        timeStamp: z.string(),
    })),
});

export const getComplaintLogsResponseSchema = responseSchema(getComplaintLogsDataSchema);

export const complaintStatusSummarySchema = z.object({
    waiting_assignmentCount: z.number(),
    in_queueCount: z.number(),
    in_progressCount: z.number(),
    resolvedCount: z.number(),
    closedCount: z.number(),
    reopenedCount: z.number(),
    need_attentionCount: z.number().optional(), // Only present for Managers & Admins
});

export const summaryApiResponseSchema = responseSchema(
    z.object({
        summary: complaintStatusSummarySchema,
    }));
