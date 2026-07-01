"use client";

import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";

interface FieldOption {
  key: string;
  label: string;
}

interface ColumnPickerProps {
  fields: FieldOption[];
  selected: Set<string>;
  onToggle: (key: string, checked: boolean) => void;
}

/** Checklist of standard email fields to include as columns. */
export function ColumnPicker({ fields, selected, onToggle }: ColumnPickerProps) {
  return (
    <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
      {fields.map((field) => (
        <div key={field.key} className="flex items-center gap-2">
          <Checkbox
            id={`field-${field.key}`}
            checked={selected.has(field.key)}
            onCheckedChange={(checked) => onToggle(field.key, checked === true)}
          />
          <Label htmlFor={`field-${field.key}`} className="cursor-pointer text-sm font-normal">
            {field.label}
          </Label>
        </div>
      ))}
    </div>
  );
}
