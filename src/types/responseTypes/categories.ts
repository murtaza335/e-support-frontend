import { categorySchema } from "../categories/category";
import { subCategorySchema } from "../categories/subCategory";
import { issueOptionSchema } from "../categories/issueOptions";
import { z } from "zod";
import { responseSchema } from "~/lib/responseSchema";

export const getCategoryResponseSchema = responseSchema(z.object({
    categories: z.array(categorySchema),
  }));
export const getSubCategoryResponseSchema = responseSchema(z.object({
    subCategories: z.array(subCategorySchema),
  }));
export const getIssueOptionResponseSchema = responseSchema(z.object({
    issueOptions: z.array(issueOptionSchema),
  }));
export type GetCategoryResponse = z.infer<typeof getCategoryResponseSchema>;
export type GetSubCategoryResponse = z.infer<typeof getSubCategoryResponseSchema>;
export type GetIssueOptionResponse = z.infer<typeof getIssueOptionResponseSchema>;

// {
//   "status": 200,
//   "message": "Fetched subcategories and issue options successfully",
//   "success": true,
//   "data": {
//     "subCategories": [
//       {
//         "id": 1,
//         "name": "Hardware",
//         "issueOptions": [
//           { "id": 10, "name": "Broken Monitor" },
//           { "id": 11, "name": "Keyboard unresponsive" }
//         ]
//       },
//       {
//         "id": 2,
//         "name": "Other",
//         "issueOptions": [
//           { "id": 12, "name": "Other (specify)" }
//         ]
//       }
//     ]
//   }
// }


export const getCategoryDetailsDataSchema = z.object({
    subCategories : z.array(z.object({
        id: z.number(),
        name: z.string(),
        issueOptions: z.array(issueOptionSchema)
    }))
  });
export type CategoryWithIssueOptions = z.infer<typeof getCategoryDetailsDataSchema>;

export const getCategoryDetailsResponseSchema = responseSchema(getCategoryDetailsDataSchema);
