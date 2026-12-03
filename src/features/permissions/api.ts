import { z } from "zod";

import { request } from "~/lib/api/client";

import { metadataSchema } from "./types";

export const fetchMetadata = () => request("/auth/metadata", { schema: metadataSchema });

const submittableSchema = z.array(
  z
    .object({
      id: z.number(),
      name: z.string(),
      modes: z.array(z.enum(["self", "on_behalf"])),
    })
    .passthrough(),
);

export type SubmittableDepartment = z.infer<typeof submittableSchema>[number];

export const fetchSubmittable = () => request("/departments/submittable", { schema: submittableSchema });
