import { useCallback } from "react";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getFieldDef } from "@/lib/ticket-fields";
import type { FormValues } from "@/lib/form-to-payload";
import { cn } from "@/lib/utils";

interface PreviewFormProps {
  selectedKeys: string[];
  values: FormValues;
  onChange: (values: FormValues) => void;
}

export function PreviewForm({ selectedKeys, values, onChange }: PreviewFormProps) {
  const update = useCallback(
    (key: string, value: string | number | string[]) => {
      onChange({ ...values, [key]: value });
    },
    [values, onChange]
  );

  if (selectedKeys.length === 0) {
    return (
      <div className="flex h-64 items-center justify-center rounded-lg border border-dashed text-muted-foreground">
        请在左侧选择要包含的字段
      </div>
    );
  }

  return (
    <div className="space-y-4">
      {selectedKeys.map((key) => {
        const def = getFieldDef(key);
        if (!def) return null;

        const value = values[key] ?? "";

        if (def.inputType === "textarea") {
          return (
            <div key={key} className="space-y-2">
              <Label htmlFor={key}>
                {def.label}
                {def.required && <span className="text-destructive ml-1">*</span>}
              </Label>
              <Textarea
                id={key}
                value={String(value)}
                onChange={(e) => update(key, e.target.value)}
                placeholder={def.placeholder}
                rows={4}
                className="resize-none"
              />
            </div>
          );
        }

        if (def.inputType === "select") {
          return (
            <div key={key} className="space-y-2">
              <Label htmlFor={key}>{def.label}</Label>
              <Select
                value={String(value)}
                onValueChange={(v) => update(key, v)}
              >
                <SelectTrigger id={key}>
                  <SelectValue placeholder={def.placeholder ?? "请选择"} />
                </SelectTrigger>
                <SelectContent>
                  {(def.options ?? []).map((opt) => (
                    <SelectItem key={opt.value} value={opt.value}>
                      {opt.label}
                    </SelectItem>
                  ))}
                </SelectContent>
              </Select>
            </div>
          );
        }

        if (def.inputType === "number") {
          return (
            <div key={key} className="space-y-2">
              <Label htmlFor={key}>{def.label}</Label>
              <Input
                id={key}
                type="number"
                value={value === "" ? "" : Number(value)}
                onChange={(e) => {
                  const v = e.target.value;
                  update(key, v === "" ? "" : parseInt(v, 10));
                }}
                placeholder={def.placeholder}
              />
            </div>
          );
        }

        if (def.inputType === "tags") {
          const tags = Array.isArray(value) ? value : String(value).split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
          return (
            <div key={key} className="space-y-2">
              <Label htmlFor={key}>{def.label}</Label>
              <Textarea
                id={key}
                value={tags.join(", ")}
                onChange={(e) => {
                  const v = e.target.value.split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
                  update(key, v);
                }}
                placeholder={def.placeholder}
                rows={2}
              />
            </div>
          );
        }

        if (def.inputType === "json") {
          return (
            <div key={key} className="space-y-2">
              <Label htmlFor={key}>{def.label}</Label>
              <Textarea
                id={key}
                value={typeof value === "string" ? value : JSON.stringify(value, null, 2)}
                onChange={(e) => update(key, e.target.value)}
                placeholder={def.placeholder}
                rows={4}
                className="font-mono text-xs"
              />
            </div>
          );
        }

        return (
          <div key={key} className="space-y-2">
            <Label htmlFor={key}>
              {def.label}
              {def.required && <span className="text-destructive ml-1">*</span>}
            </Label>
            <Input
              id={key}
              type="text"
              value={String(value)}
              onChange={(e) => update(key, e.target.value)}
              placeholder={def.placeholder}
            />
          </div>
        );
      })}
    </div>
  );
}
