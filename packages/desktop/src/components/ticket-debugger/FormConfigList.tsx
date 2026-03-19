import { useState, useRef, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { cn } from "@/lib/utils";
import { deleteFormConfig, updateFormConfig, type FormConfig } from "@/lib/form-configs";
import { Plus, Trash2 } from "lucide-react";
import { toast } from "sonner";

interface FormConfigListProps {
  configs: FormConfig[];
  onRefresh: () => void;
  onApply: (config: FormConfig) => void;
  onAddNew?: () => void;
  isSelected?: (config: FormConfig) => boolean;
}

export function FormConfigList({ configs, onRefresh, onApply, onAddNew, isSelected }: FormConfigListProps) {
  const [renamingId, setRenamingId] = useState<string | null>(null);
  const [renameValue, setRenameValue] = useState("");
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (renamingId) {
      inputRef.current?.focus();
      inputRef.current?.select();
    }
  }, [renamingId]);
  const handleDelete = (config: FormConfig) => {
    if (!confirm(`确定删除「${config.name}」？`)) return;
    deleteFormConfig(config.id);
    onRefresh();
    toast.success("已删除");
  };

  const handleRenameStart = (config: FormConfig, e: React.MouseEvent) => {
    e.stopPropagation();
    setRenamingId(config.id);
    setRenameValue(config.name);
  };

  const handleRenameSubmit = (config: FormConfig) => {
    const trimmed = renameValue.trim();
    if (trimmed && trimmed !== config.name) {
      updateFormConfig(config.id, { name: trimmed });
      onRefresh();
      toast.success("已重命名");
    }
    setRenamingId(null);
  };

  if (configs.length === 0) {
    return (
      <div className="flex flex-1 flex-col items-center justify-center gap-4 py-12 text-center text-sm text-muted-foreground">
        <p>暂无已保存的表单</p>
        <p className="text-xs">在「字段选择」中配置后保存，或点击下方按钮新建</p>
        {onAddNew && (
          <Button variant="outline" size="sm" onClick={onAddNew} className="gap-1.5">
            <Plus className="h-4 w-4" />
            新增表单
          </Button>
        )}
      </div>
    );
  }

  return (
    <div className="flex flex-1 flex-col min-h-0">
      {onAddNew && (
        <Button
          variant="outline"
          size="sm"
          onClick={onAddNew}
          className="mb-2 w-full shrink-0 gap-1.5"
        >
          <Plus className="h-4 w-4" />
          新增表单
        </Button>
      )}
      <div className="space-y-2 overflow-y-auto py-2 flex-1 min-h-0">
      {configs.map((config) => (
        <div
          key={config.id}
          className={cn(
            "flex items-center gap-2 rounded-lg border px-3 py-2.5 transition-colors cursor-pointer hover:bg-muted/50",
            isSelected?.(config) ? "border-primary bg-primary/5" : "bg-card"
          )}
          onClick={() => onApply(config)}
        >
          {renamingId === config.id ? (
            <Input
              ref={inputRef}
              value={renameValue}
              onChange={(e) => setRenameValue(e.target.value)}
              onBlur={() => handleRenameSubmit(config)}
              onKeyDown={(e) => {
                if (e.key === "Enter") handleRenameSubmit(config);
                if (e.key === "Escape") setRenamingId(null);
              }}
              onClick={(e) => e.stopPropagation()}
              className="h-7 flex-1 min-w-0 text-sm"
            />
          ) : (
            <span
              className="min-w-0 flex-1 text-left text-sm font-medium truncate cursor-text hover:text-primary/80"
              title="点击修改名称"
              onClick={(e) => {
                e.stopPropagation();
                handleRenameStart(config, e);
              }}
            >
              {config.name}
            </span>
          )}
          <span className="text-xs text-muted-foreground shrink-0">
            {config.selectedKeys.length} 字段
          </span>
          <div className="flex shrink-0 gap-0.5">
            <Button
              type="button"
              variant="ghost"
              size="icon"
              className="h-7 w-7 text-muted-foreground hover:text-destructive"
              onClick={(e) => {
                e.stopPropagation();
                handleDelete(config);
              }}
              title="删除"
            >
              <Trash2 className="h-3.5 w-3.5" />
            </Button>
          </div>
        </div>
      ))}
      </div>
    </div>
  );
}
