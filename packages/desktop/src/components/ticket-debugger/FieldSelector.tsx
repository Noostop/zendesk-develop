import { Checkbox } from "@/components/ui/checkbox";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { TICKET_FIELD_DEFS } from "@/lib/ticket-fields";
import { cn } from "@/lib/utils";

interface FieldSelectorProps {
  selectedKeys: string[];
  onSelectionChange: (keys: string[]) => void;
  onSaveConfig?: () => void;
}

const BASIC_KEYS = ["subject", "comment.body"];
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

function toggleKey(keys: string[], key: string): string[] {
  if (keys.includes(key)) return keys.filter((k) => k !== key);
  return [...keys, key];
}

export function FieldSelector({
  selectedKeys,
  onSelectionChange,
  onSaveConfig,
}: FieldSelectorProps) {
  const renderGroup = (title: string, fieldKeys: string[]) => (
    <div className="space-y-2">
      <p className="text-xs font-medium text-muted-foreground">{title}</p>
      <div className="space-y-1.5">
        {fieldKeys.map((key) => {
          const def = TICKET_FIELD_DEFS.find((f) => f.key === key);
          if (!def) return null;
          const checked = selectedKeys.includes(key);
          return (
            <div
              key={key}
              className={cn(
                "flex items-center space-x-2 rounded-md px-2 py-1.5 hover:bg-muted/50",
                checked && "bg-muted/80"
              )}
            >
              <Checkbox
                id={key}
                checked={checked}
                onCheckedChange={() => onSelectionChange(toggleKey(selectedKeys, key))}
              />
              <Label
                htmlFor={key}
                className="flex-1 cursor-pointer text-sm font-normal"
              >
                {def.label}
              </Label>
            </div>
          );
        })}
      </div>
    </div>
  );

  return (
    <Card className="h-full">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">字段选择</CardTitle>
        <p className="text-xs text-muted-foreground">
          勾选要包含的字段，将生成对应表单
        </p>
      </CardHeader>
      <CardContent className="space-y-4 overflow-y-auto">
        {renderGroup("基础", BASIC_KEYS)}
        {renderGroup("扩展", EXTENDED_KEYS)}
        {renderGroup("高级", ADVANCED_KEYS)}
        {onSaveConfig && (
          <Button variant="outline" size="sm" className="w-full" onClick={onSaveConfig}>
            保存字段配置
          </Button>
        )}
      </CardContent>
    </Card>
  );
}
