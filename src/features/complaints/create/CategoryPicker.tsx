"use client";

import { Field, Select } from "~/components/ui";

import { nodesAlongPath, type MenuNode } from "./form";

export interface CategoryPickerProps {
  tree: MenuNode[];
  path: number[];
  onChange: (path: number[]) => void;
  error?: string;
}

/**
 * One drop-down per level, to any depth. A selectable parent can be the final choice ("general
 * issue / not sure"); a parent that is not selectable must be narrowed further. There is no "Other".
 */
export function CategoryPicker({ tree, path, onChange, error }: CategoryPickerProps) {
  const chain = nodesAlongPath(tree, path) ?? [];
  // Levels to show: the root list, then the children of each chosen node that has any.
  const levels: { options: MenuNode[]; value: number | "" }[] = [{ options: tree, value: path[0] ?? "" }];
  chain.forEach((node, i) => {
    if (node.children.length > 0) levels.push({ options: node.children, value: path[i + 1] ?? "" });
  });

  return (
    <div className="space-y-3">
      {levels.map((level, depth) => (
        <Field
          key={depth}
          label={depth === 0 ? "Category" : "More specific"}
          required={depth === 0}
          error={depth === levels.length - 1 ? error : undefined}
        >
          <Select
            placeholder={depth === 0 ? "Choose a category" : "Choose…"}
            value={level.value}
            onChange={(e) => {
              const id = Number(e.target.value);
              // Changing a level drops everything below it.
              onChange(e.target.value === "" ? path.slice(0, depth) : [...path.slice(0, depth), id]);
            }}
            options={level.options.map((n) => ({ value: n.id, label: n.name }))}
          />
        </Field>
      ))}
    </div>
  );
}
