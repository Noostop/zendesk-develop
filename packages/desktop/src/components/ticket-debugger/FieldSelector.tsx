import { useState } from "react";
import { Checkbox } from "@/components/ui/checkbox";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { CUSTOM_FIELD_PREFIX, getFieldDef } from "@/lib/ticket-fields";
import type { RemoteTicketField } from "@/types";
import { cn } from "@/lib/utils";
import { ChevronRight, Search } from "lucide-react";

interface FieldSelectorProps {
  selectedKeys: string[];
  onSelectionChange: (keys: string[]) => void;
  onSaveConfig?: () => void;
  /** 保存按钮文案，如「更新」表示正在编辑已有配置 */
  saveButtonLabel?: string;
  remoteFields: RemoteTicketField[];
  /** 嵌入模式，不渲染外层 Card */
  embedded?: boolean;
}

const BASIC_KEYS = ["subject", "comment.body"];
/** 基础分组中必选字段，不可取消勾选 */
const REQUIRED_BASIC_KEYS = ["subject", "comment.body"];
const EXTENDED_KEYS = [
  "requester",
  "priority",
  "type",
  "status",
  "assignee_id",
  "group_id",
  "tags",
  "external_id",
];
const ADVANCED_KEYS = [
  "requester_id",
  "submitter_id",
  "assignee_email",
  "organization_id",
  "brand_id",
  "ticket_form_id",
  "due_at",
  "custom_status_id",
  "custom_fields",
  "collaborator_ids",
  "macro_id",
  "via_followup_source_id",
];

function toggleKey(keys: string[], key: string, requiredKeys: string[] = []): string[] {
  if (keys.includes(key)) {
    if (requiredKeys.includes(key)) return keys;
    return keys.filter((k) => k !== key);
  }
  return [...keys, key];
}

function matchKeyword(key: string, keyword: string, remoteFields: RemoteTicketField[]): boolean {
  if (!keyword.trim()) return true;
  const def = getFieldDef(key, remoteFields);
  if (!def) return false;
  const q = keyword.trim().toLowerCase();
  return def.label.toLowerCase().includes(q) || key.toLowerCase().includes(q);
}

export function FieldSelector({
  selectedKeys,
  onSelectionChange,
  onSaveConfig,
  saveButtonLabel = "保存字段配置",
  remoteFields,
  embedded = false,
}: FieldSelectorProps) {
  const [keyword, setKeyword] = useState("");
  const remoteKeys = remoteFields.map((f) => `${CUSTOM_FIELD_PREFIX}${f.id}`);

  const renderGroup = (
    title: string,
    fieldKeys: string[],
    defaultOpen = false,
    requiredKeys: string[] = [],
  ) => {
    const filteredKeys = fieldKeys.filter((k) => matchKeyword(k, keyword, remoteFields));
    if (filteredKeys.length === 0) return null;
    return (
    <details
      className="group rounded-md border border-transparent"
      open={defaultOpen || !!keyword.trim()}
    >
      <summary className="flex cursor-pointer sticky top-11 z-10 bg-accent rounded-t-md list-none items-center gap-1.5 px-2 py-1.5 text-xs font-medium text-muted-foreground [&::-webkit-details-marker]:hidden">
        <ChevronRight className="h-4 w-4 shrink-0 transition-transform group-open:rotate-90" />
        <span>{title}</span>
        <span className="ml-auto text-muted-foreground/70">
          {filteredKeys.filter((k) => selectedKeys.includes(k)).length}/
          {filteredKeys.length}
        </span>
      </summary>
      <div className="mt-1.5 space-y-1.5 px-2 pb-2">
        {filteredKeys.map((key) => {
          const def = getFieldDef(key, remoteFields);
          if (!def) return null;
          const checked = selectedKeys.includes(key);
          const isRequired = requiredKeys.includes(key);
          return (
            <div
              key={key}
              className={cn(
                "flex items-center space-x-2 rounded-md px-2 py-1.5 hover:bg-muted/50",
                checked && "bg-muted/80",
              )}
            >
              <Checkbox
                id={key}
                checked={checked}
                disabled={isRequired}
                onCheckedChange={() =>
                  onSelectionChange(toggleKey(selectedKeys, key, requiredKeys))
                }
              />
              <Label
                htmlFor={key}
                className="flex-1 cursor-pointer text-sm font-normal"
              >
                {def.label}
                {def.required && <span className="text-destructive ml-1">*</span>}
              </Label>
            </div>
          );
        })}
      </div>
    </details>
  );
  };

  const content = (
    <>
      {!embedded && (
        <CardHeader className="shrink-0 pb-3 pt-4">
          <CardTitle className="text-sm font-medium">字段选择</CardTitle>
          <p className="text-xs text-muted-foreground mt-0.5">
            勾选要包含的字段，将生成对应表单
          </p>
        </CardHeader>
      )}
      <div className={cn("space-y-3 overflow-y-auto min-h-0 flex-1 pb-4", embedded ? "px-0" : "px-6 pt-0")}>
        <div className="sticky top-0 z-20 flex items-center gap-1.5 rounded-md border bg-background px-2 py-1.5 mb-2 shrink-0">
          <Search className="h-4 w-4 shrink-0 text-muted-foreground" />
          <Input
            type="search"
            placeholder="搜索字段..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            className="h-8 border-0 bg-transparent px-0 text-sm shadow-none focus-visible:ring-0"
          />
        </div>
        {renderGroup("基础", BASIC_KEYS, true, REQUIRED_BASIC_KEYS)}
        {/* <div className="border-t border-border/60 my-1" /> */}
        {renderGroup("扩展", EXTENDED_KEYS)}
        {/* <div className="border-t border-border/60 my-1" /> */}
        {renderGroup("高级", ADVANCED_KEYS)}
        {remoteKeys.length > 0 && (
          <>
            {/* <div className="border-t border-border/60 my-1" /> */}
            {renderGroup("远程自定义", remoteKeys)}
          </>
        )}
        {onSaveConfig && (
          <div className="pt-2">
            <Button
              variant="outline"
              size="sm"
              className="w-full"
              onClick={onSaveConfig}
            >
              {saveButtonLabel}
            </Button>
          </div>
        )}
      </div>
    </>
  );

  if (embedded) {
    return <div className="flex flex-col min-h-0 flex-1 overflow-hidden">{content}</div>;
  }

  return (
    <Card className="flex flex-col min-h-0 flex-1 overflow-hidden shadow-sm">
      {content}
    </Card>
  );
}
