import { useState, useEffect, useRef } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";

interface SaveConfigDialogProps {
  open: boolean;
  defaultName?: string;
  onConfirm: (name: string) => void;
  onCancel: () => void;
}

export function SaveConfigDialog({ open, defaultName = "", onConfirm, onCancel }: SaveConfigDialogProps) {
  const [name, setName] = useState(defaultName);
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    setName(defaultName);
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 0);
    }
  }, [open, defaultName]);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = name.trim();
    if (trimmed) onConfirm(trimmed);
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center">
      <div className="absolute inset-0 bg-black/40" onClick={onCancel} />
      <div className="relative z-10 w-full max-w-sm rounded-lg border bg-card p-4 shadow-lg">
        <form onSubmit={handleSubmit} className="space-y-4">
          <div className="space-y-2">
            <Label htmlFor="config-name">表单名称</Label>
            <Input
              id="config-name"
              ref={inputRef}
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="输入表单名称"
              className="w-full"
            />
          </div>
          <div className="flex justify-end gap-2">
            <Button type="button" variant="outline" size="sm" onClick={onCancel}>
              取消
            </Button>
            <Button type="submit" size="sm" disabled={!name.trim()}>
              保存
            </Button>
          </div>
        </form>
      </div>
    </div>
  );
}
