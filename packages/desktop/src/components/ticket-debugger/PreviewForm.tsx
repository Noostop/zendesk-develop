import { useCallback, useState, useEffect, useRef } from "react";
import { Input } from "@/components/ui/input";
import { Loader2, ChevronDown, X } from "lucide-react";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Checkbox } from "@/components/ui/checkbox";
import { Button } from "@/components/ui/button";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { getFieldDef } from "@/lib/ticket-fields";
import type { FormValues } from "@/lib/form-to-payload";
import type { RemoteTicketField } from "@/types";
import { cn } from "@/lib/utils";

function MultiSelectDropdown({
  fieldKey,
  label,
  required,
  options,
  value,
  onChange,
  placeholder,
}: {
  fieldKey: string;
  label: string;
  required?: boolean;
  options: { value: string; label: string }[];
  value: string[];
  onChange: (v: string[]) => void;
  placeholder?: string;
}) {
  const [open, setOpen] = useState(false);
  const ref = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const handleClickOutside = (e: MouseEvent) => {
      if (ref.current?.contains(e.target as Node)) return;
      setOpen(false);
    };
    document.addEventListener("click", handleClickOutside);
    return () => document.removeEventListener("click", handleClickOutside);
  }, [open]);

  const toggle = (optValue: string) => {
    const next = value.includes(optValue)
      ? value.filter((v) => v !== optValue)
      : [...value, optValue];
    onChange(next);
  };

  const displayText = value.length
    ? value
        .map((v) => options.find((o) => o.value === v)?.label ?? v)
        .join(", ")
    : placeholder;

  return (
    <div key={fieldKey} className="space-y-2">
      <Label htmlFor={fieldKey}>
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </Label>
      <div ref={ref} className="relative">
        <button
          type="button"
          id={fieldKey}
          onClick={() => setOpen(!open)}
          className="flex h-9 w-full items-center justify-between whitespace-nowrap rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-sm ring-offset-background placeholder:text-muted-foreground focus:outline-none focus:ring-2 focus:ring-ring disabled:cursor-not-allowed disabled:opacity-50 [&>span]:line-clamp-1 text-left"
        >
          <span className={value.length ? "" : "text-muted-foreground"}>{displayText}</span>
          <ChevronDown className="h-4 w-4 opacity-50" />
        </button>
        {open && options.length > 0 && (
          <div className="absolute top-full left-0 right-0 z-50 mt-1 max-h-60 overflow-auto rounded-md border bg-popover p-1 shadow-md">
            {options.map((opt) => {
              const checked = value.includes(opt.value);
              return (
                <div
                  key={opt.value}
                  role="button"
                  tabIndex={0}
                  className="flex cursor-pointer items-center space-x-2 rounded-sm px-2 py-1.5 text-sm hover:bg-accent"
                  onClick={(e) => {
                    e.stopPropagation();
                    toggle(opt.value);
                  }}
                >
                  <Checkbox checked={checked} className="pointer-events-none" />
                  <span>{opt.label}</span>
                </div>
              );
            })}
          </div>
        )}
        {open && options.length === 0 && (
          <div className="absolute top-full left-0 right-0 z-50 mt-1 rounded-md border bg-popover p-2 text-sm text-muted-foreground shadow-md">
            无预定义选项
          </div>
        )}
      </div>
    </div>
  );
}

function DynamicLookupSelect({
  fieldKey,
  label,
  required,
  value,
  onChange,
  options,
  loading,
  placeholder,
  targetType,
  accountId,
  onLoadOptions,
}: {
  fieldKey: string;
  label: string;
  required?: boolean;
  value: string;
  onChange: (v: string) => void;
  options: { value: string; name: string }[];
  loading: boolean;
  placeholder?: string;
  targetType: string;
  accountId?: string;
  onLoadOptions: (query?: string) => Promise<void>;
}) {
  const [query, setQuery] = useState("");
  const typeLabel =
    targetType === "zen:user"
      ? "用户"
      : targetType === "zen:organization"
        ? "组织"
        : targetType === "zen:ticket"
          ? "工单"
          : "选项";
  return (
    <div className="space-y-2">
      <Label htmlFor={fieldKey}>
        {label}
        {required && <span className="text-destructive ml-1">*</span>}
      </Label>
      <div className="flex gap-2">
        <Input
          placeholder={`输入关键词搜索${typeLabel}`}
          value={query}
          onChange={(e) => setQuery(e.target.value)}
          onKeyDown={(e) => e.key === "Enter" && onLoadOptions(query)}
        />
        <Button
          type="button"
          variant="outline"
          size="sm"
          disabled={!accountId || loading}
          onClick={() => onLoadOptions(query)}
        >
          {loading ? <Loader2 className="h-4 w-4 animate-spin" /> : "加载"}
        </Button>
      </div>
      <Select value={value} onValueChange={onChange}>
        <SelectTrigger id={fieldKey}>
          <SelectValue placeholder={placeholder ?? "请选择"} />
        </SelectTrigger>
        <SelectContent>
          {options.map((opt) => (
            <SelectItem key={opt.value} value={opt.value}>
              {opt.name}
            </SelectItem>
          ))}
        </SelectContent>
      </Select>
    </div>
  );
}

const REQUIRED_BASIC_KEYS = ["subject", "comment.body"];

interface PreviewFormProps {
  selectedKeys: string[];
  values: FormValues;
  onChange: (values: FormValues) => void;
  onRemoveField?: (key: string) => void;
  remoteFields?: RemoteTicketField[];
  selectedAccountId?: string;
}

export function PreviewForm({ selectedKeys, values, onChange, onRemoveField, remoteFields, selectedAccountId }: PreviewFormProps) {
  const [dynamicOptions, setDynamicOptions] = useState<Record<string, { value: string; name: string }[]>>({});
  const [loadingOptions, setLoadingOptions] = useState<Record<string, boolean>>({});

  const update = useCallback(
    (key: string, value: string | number | string[] | boolean) => {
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

  const wrapField = (key: string, content: React.ReactNode) => {
    const canRemove = !REQUIRED_BASIC_KEYS.includes(key) && onRemoveField;
    return (
      <div
        key={key}
        className={cn(
          "group/field flex items-start gap-2 rounded-lg px-2 py-3 transition-colors",
          canRemove && "hover:bg-muted/50"
        )}
      >
        <div className="w-8 shrink-0 flex items-center justify-center">
          {canRemove ? (
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 opacity-0 group-hover/field:opacity-100 text-muted-foreground/50 hover:text-muted-foreground hover:bg-muted/80 transition-opacity"
              onClick={() => onRemoveField(key)}
              title="删除此字段"
            >
              <X className="h-3 w-3" />
            </Button>
          ) : null}
        </div>
        <div className="flex-1 min-w-0">{content}</div>
      </div>
    );
  };

  return (
    <div className="space-y-2 py-2">
      {selectedKeys.map((key) => {
        const def = getFieldDef(key, remoteFields);
        if (!def) return null;

        const value = values[key] ?? "";

        if (def.inputType === "textarea") {
          return wrapField(
            key,
            <div className="space-y-2">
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
          const isDynamic = def.relationshipTargetType && (!def.options || def.options.length === 0);
          const options = isDynamic ? (dynamicOptions[key] ?? []) : (def.options ?? []);

          if (isDynamic) {
            return wrapField(
              key,
              <DynamicLookupSelect
                key={key}
                fieldKey={key}
                label={def.label}
                required={def.required}
                value={String(value)}
                onChange={(v) => update(key, v)}
                options={options}
                loading={loadingOptions[key]}
                placeholder={def.placeholder}
                targetType={def.relationshipTargetType!}
                accountId={selectedAccountId}
                onLoadOptions={async (query) => {
                  if (!selectedAccountId) return;
                  setLoadingOptions((p) => ({ ...p, [key]: true }));
                  try {
                    const opts = await window.electron.lookupOptions.fetch(
                      selectedAccountId,
                      def.relationshipTargetType!,
                      query
                    );
                    setDynamicOptions((p) => ({ ...p, [key]: opts }));
                  } finally {
                    setLoadingOptions((p) => ({ ...p, [key]: false }));
                  }
                }}
              />
            );
          }

          return wrapField(
            key,
            <div className="space-y-2">
              <Label htmlFor={key}>
                {def.label}
                {def.required && <span className="text-destructive ml-1">*</span>}
              </Label>
              <Select
                value={String(value)}
                onValueChange={(v) => update(key, v)}
              >
                <SelectTrigger id={key}>
                  <SelectValue placeholder={def.placeholder ?? "请选择"} />
                </SelectTrigger>
                <SelectContent>
                  {options.map((opt) => (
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
          const isDecimal = def.zendeskType === "decimal";
          return wrapField(
            key,
            <div className="space-y-2">
              <Label htmlFor={key}>
                {def.label}
                {def.required && <span className="text-destructive ml-1">*</span>}
              </Label>
              <Input
                id={key}
                type="number"
                step={isDecimal ? "any" : "1"}
                value={value === "" ? "" : Number(value)}
                onChange={(e) => {
                  const v = e.target.value;
                  update(key, v === "" ? "" : (isDecimal ? parseFloat(v) : parseInt(v, 10)));
                }}
                placeholder={def.placeholder}
              />
            </div>
          );
        }

        if (def.inputType === "date") {
          return wrapField(
            key,
            <div className="space-y-2">
              <Label htmlFor={key}>
                {def.label}
                {def.required && <span className="text-destructive ml-1">*</span>}
              </Label>
              <Input
                id={key}
                type="date"
                value={typeof value === "string" ? value : ""}
                onChange={(e) => update(key, e.target.value)}
              />
            </div>
          );
        }

        if (def.inputType === "checkbox") {
          const checked = value === true || value === "true";
          return wrapField(
            key,
            <div className="flex items-center space-x-2">
              <Checkbox
                id={key}
                checked={checked}
                onCheckedChange={(c) => update(key, !!c)}
              />
              <Label htmlFor={key} className="cursor-pointer text-sm font-normal">
                {def.label}
                {def.required && <span className="text-destructive ml-1">*</span>}
              </Label>
            </div>
          );
        }

        if (def.inputType === "multiselect") {
          return wrapField(
            key,
            <MultiSelectDropdown
              key={key}
              fieldKey={key}
              label={def.label}
              required={def.required}
              options={def.options ?? []}
              value={Array.isArray(value) ? value : (value ? String(value).split(/[,\n]/).map((s) => s.trim()).filter(Boolean) : [])}
              onChange={(v) => update(key, v)}
              placeholder={def.placeholder ?? "请选择"}
            />
          );
        }

        if (def.inputType === "tags") {
          const tags = Array.isArray(value) ? value : String(value).split(/[,\n]/).map((s) => s.trim()).filter(Boolean);
          return wrapField(
            key,
            <div className="space-y-2">
              <Label htmlFor={key}>
                {def.label}
                {def.required && <span className="text-destructive ml-1">*</span>}
              </Label>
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
          return wrapField(
            key,
            <div className="space-y-2">
              <Label htmlFor={key}>
                {def.label}
                {def.required && <span className="text-destructive ml-1">*</span>}
              </Label>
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

        return wrapField(
          key,
          <div className="space-y-2">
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
