import { z } from "zod";

export const fieldOptionSchema = z.object({ value: z.string(), label: z.string() });

export const formFieldSchema = z.object({
  key: z.string(),
  label: z.string(),
  helpText: z.string().nullable(),
  type: z.enum(["text", "number", "date", "select", "yes_no"]),
  required: z.boolean(),
  options: z.array(fieldOptionSchema).nullable(),
});
export type FormField = z.infer<typeof formFieldSchema>;

export const nodeFormSchema = z.object({ nodeId: z.number(), fields: z.array(formFieldSchema) });

export interface MenuNode {
  id: number;
  name: string;
  isSelectable: boolean;
  children: MenuNode[];
}
export const menuNodeSchema: z.ZodType<MenuNode> = z.lazy(() =>
  z.object({ id: z.number(), name: z.string(), isSelectable: z.boolean(), children: z.array(menuNodeSchema) }),
);

export const departmentMenuSchema = z.object({
  departmentId: z.number(),
  name: z.string(),
  modes: z.array(z.enum(["self", "on_behalf"])),
  nodes: z.array(menuNodeSchema),
});

/** Answers are kept as the strings typed or chosen; yes_no is "yes" or "no". */
export type Answers = Record<string, string>;
export type CustomFieldValue = string | number | boolean;

export const TEXT_MAX = 1000;

/** What the API's `invalidFields` codes mean for the person (R1: by code, never by message text). */
export const INVALID_FIELD_MESSAGE: Record<string, string> = {
  required: "This answer is required.",
  invalid_type: "This answer is not in the right format.",
  not_an_option: "Choose one of the listed options.",
  too_long: `Keep this answer under ${TEXT_MAX} characters.`,
  unknown_field: "This question is no longer part of the form.",
};
export const invalidFieldMessage = (code: string) => INVALID_FIELD_MESSAGE[code] ?? "This answer is not valid.";

/**
 * Turns typed answers into the API's `customFields`, and checks them locally first. Only questions
 * of the current form are sent (answers for a previous category are dropped). Empty optional
 * answers are left out.
 */
export function buildCustomFields(fields: FormField[], answers: Answers) {
  const values: Record<string, CustomFieldValue> = {};
  const errors: Record<string, string> = {};

  for (const f of fields) {
    const raw = (answers[f.key] ?? "").trim();
    if (raw === "") {
      if (f.required) errors[f.key] = invalidFieldMessage("required");
      continue;
    }
    switch (f.type) {
      case "text":
        if (raw.length > TEXT_MAX) errors[f.key] = invalidFieldMessage("too_long");
        else values[f.key] = raw;
        break;
      case "number": {
        const n = Number(raw);
        if (Number.isFinite(n)) values[f.key] = n;
        else errors[f.key] = invalidFieldMessage("invalid_type");
        break;
      }
      case "date":
        // Custom date fields use YYYY-MM-DD, which is what a date input yields.
        if (/^\d{4}-\d{2}-\d{2}$/.test(raw)) values[f.key] = raw;
        else errors[f.key] = invalidFieldMessage("invalid_type");
        break;
      case "select":
        if (f.options?.some((o) => o.value === raw)) values[f.key] = raw;
        else errors[f.key] = invalidFieldMessage("not_an_option");
        break;
      case "yes_no":
        if (raw === "yes" || raw === "no") values[f.key] = raw === "yes";
        else errors[f.key] = invalidFieldMessage("invalid_type");
        break;
    }
  }
  return { values, errors };
}

/** The chain of nodes for a chosen path of ids, or null if the path does not match the tree. */
export function nodesAlongPath(tree: MenuNode[], path: number[]): MenuNode[] | null {
  const out: MenuNode[] = [];
  let level = tree;
  for (const id of path) {
    const node = level.find((n) => n.id === id);
    if (!node) return null;
    out.push(node);
    level = node.children;
  }
  return out;
}

/** The category the person ended on, if it can be chosen (selectable). */
export function chosenNode(tree: MenuNode[], path: number[]): MenuNode | null {
  const chain = nodesAlongPath(tree, path);
  const last = chain?.[chain.length - 1];
  return last?.isSelectable ? last : null;
}

export const TITLE_MAX = 200;
export const DESCRIPTION_MAX = 5000;
