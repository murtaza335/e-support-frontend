import { buildCustomFields, type Answers, type FormField } from "../../create/form";
import type { ComplaintCore, CustomFieldAnswer } from "../../types";
import type { EditComplaintBody } from "../../actions-api";

/** A filed answer as the string the inputs work with. */
export function answerToString(a: CustomFieldAnswer): string {
  if (a.value === null) return "";
  if (a.type === "yes_no") return a.value ? "yes" : "no";
  return String(a.value);
}

export const initialAnswers = (answers: CustomFieldAnswer[]): Answers =>
  Object.fromEntries(answers.map((a) => [a.key, answerToString(a)]));

/**
 * Split filed answers into those we can edit and those we cannot (plan Q2). An answer is editable
 * only if the category's current form still has that question with the same type; for `select`
 * the current options are what the person may choose from. Everything else stays read-only.
 */
export function splitAnswers(answers: CustomFieldAnswer[], form: FormField[] | undefined) {
  const editable: FormField[] = [];
  const readOnly: CustomFieldAnswer[] = [];
  for (const a of answers) {
    const f = form?.find((x) => x.key === a.key && x.type === a.type);
    if (f) editable.push(f);
    else readOnly.push(a);
  }
  return { editable, readOnly };
}

export interface EditValues {
  title: string;
  description: string;
  priority: string;
  locationId: string;
  answers: Answers;
}

/**
 * Only changed fields are sent, plus the version (R3, R6). Returns the request body, or the errors
 * to show. `body` is null when nothing changed, so no request is needed.
 */
export function buildEditBody(
  original: ComplaintCore,
  version: number,
  values: EditValues,
  editable: FormField[],
): { body: EditComplaintBody | null; errors: Record<string, string> } {
  const errors: Record<string, string> = {};
  const body: EditComplaintBody = { version };
  let changed = false;

  const title = values.title.trim();
  if (title.length < 1) errors.title = "Enter a title.";
  else if (title !== original.title) {
    body.title = title;
    changed = true;
  }

  const description = values.description.trim();
  if (description !== (original.description ?? "")) {
    body.description = description === "" ? null : description;
    changed = true;
  }

  if (values.priority !== "" && values.priority !== original.priority) {
    body.priority = values.priority;
    changed = true;
  }

  if (values.locationId !== "" && Number(values.locationId) !== original.location?.id) {
    body.locationId = Number(values.locationId);
    changed = true;
  }

  const before = initialAnswers(original.customFields);
  const built = buildCustomFields(editable, values.answers);
  Object.assign(errors, built.errors);
  const changedAnswers = Object.fromEntries(
    Object.entries(built.values).filter(([key]) => (values.answers[key] ?? "").trim() !== (before[key] ?? "")),
  );
  if (Object.keys(changedAnswers).length > 0) {
    body.customFields = changedAnswers;
    changed = true;
  }

  return { body: changed && Object.keys(errors).length === 0 ? body : null, errors };
}
