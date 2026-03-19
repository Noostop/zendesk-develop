import { useState, useCallback, useEffect } from "react";
import { FieldSelectorPanel } from "@/components/ticket-debugger/FieldSelectorPanel";
import { PreviewForm } from "@/components/ticket-debugger/PreviewForm";
import { DebugPanel } from "@/components/ticket-debugger/DebugPanel";
import { SaveConfigDialog } from "@/components/ticket-debugger/SaveConfigDialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAccount } from "@/contexts/AccountContext";
import {
  listFormConfigs,
  createFormConfig,
  updateFormConfig,
  type FormConfig,
} from "@/lib/form-configs";
import {
  formValuesToPayload,
  validateRequiredFields,
} from "@/lib/form-to-payload";
import type { RemoteTicketField } from "@/types";
import type { FormValues } from "@/lib/form-to-payload";
import { Send, Trash2, Loader2, Save, Plus } from "lucide-react";
import { toast } from "sonner";

const REQUIRED_BASIC_KEYS: string[] = ["subject", "comment.body"];

export function TicketDebugger() {
  const { selectedAccountId } = useAccount();
  const [selectedKeys, setSelectedKeys] = useState<string[]>(() => [
    ...REQUIRED_BASIC_KEYS,
  ]);
  const [formValues, setFormValues] = useState<FormValues>({});
  const [remoteFields, setRemoteFields] = useState<RemoteTicketField[]>([]);
  const [configs, setConfigs] = useState<FormConfig[]>(() => listFormConfigs());
  const [editingConfig, setEditingConfig] = useState<FormConfig | null>(null);
  const [saveDialogOpen, setSaveDialogOpen] = useState(false);
  const [response, setResponse] = useState<{
    success: boolean;
    statusCode?: number;
    ticketId?: number;
    body?: object;
    error?: string;
    duration?: number;
  } | null>(null);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!selectedAccountId) {
      setRemoteFields([]);
      return;
    }
    let cancelled = false;
    window.electron.ticketFields
      .fetch(selectedAccountId)
      .then((fields) => {
        if (!cancelled) setRemoteFields(fields);
      })
      .catch(() => {
        if (!cancelled) setRemoteFields([]);
      });
    return () => {
      cancelled = true;
    };
  }, [selectedAccountId]);

  const refreshConfigs = useCallback(() => {
    setConfigs(listFormConfigs());
  }, []);

  const handleSelectionChange = useCallback((keys: string[]) => {
    setSelectedKeys([...new Set([...REQUIRED_BASIC_KEYS, ...keys])]);
  }, []);

  const handleSaveClick = useCallback(() => {
    if (editingConfig) {
      const keys = [...new Set([...REQUIRED_BASIC_KEYS, ...selectedKeys])];
      updateFormConfig(editingConfig.id, { selectedKeys: keys });
      setEditingConfig({ ...editingConfig, selectedKeys: keys });
      refreshConfigs();
      toast.success("已更新");
      return;
    }
    setSaveDialogOpen(true);
  }, [selectedKeys, editingConfig, refreshConfigs]);

  const handleSaveConfirm = useCallback(
    (name: string) => {
      const keys = [...new Set([...REQUIRED_BASIC_KEYS, ...selectedKeys])];
      createFormConfig(name, keys);
      setSaveDialogOpen(false);
      refreshConfigs();
      toast.success("已保存");
    },
    [selectedKeys, refreshConfigs],
  );

  const handleApplyConfig = useCallback((config: FormConfig) => {
    setEditingConfig(config);
    setSelectedKeys(config.selectedKeys);
  }, []);

  const isConfigSelected = useCallback(
    (config: FormConfig) => {
      if (config.selectedKeys.length !== selectedKeys.length) return false;
      const set = new Set(selectedKeys);
      return config.selectedKeys.every((k) => set.has(k));
    },
    [selectedKeys],
  );

  const currentFormName =
    configs.find((c) => isConfigSelected(c))?.name ??
    editingConfig?.name ??
    "自定义";

  const hasUnsavedChanges = editingConfig
    ? (() => {
        if (selectedKeys.length !== editingConfig.selectedKeys.length)
          return true;
        const set = new Set(editingConfig.selectedKeys);
        return !selectedKeys.every((k) => set.has(k));
      })()
    : !configs.some((c) => isConfigSelected(c));

  const handleAddNewForm = useCallback(() => {
    if (hasUnsavedChanges) {
      const msg = `当前表单「${currentFormName}」有未保存的修改。\n\n放弃并新建将丢失这些修改，是否继续？\n\n（选择「取消」可先保存当前配置）`;
      if (!confirm(msg)) return;
    }
    setEditingConfig(null);
    setSelectedKeys([...REQUIRED_BASIC_KEYS]);
  }, [hasUnsavedChanges, currentFormName]);

  const handleRemoveField = useCallback((key: string) => {
    if (REQUIRED_BASIC_KEYS.includes(key)) return;
    setSelectedKeys((prev) => prev.filter((k) => k !== key));
  }, []);

  useEffect(() => {
    setFormValues((prev) => {
      const next: FormValues = {};
      for (const key of selectedKeys) {
        next[key] = key in prev ? prev[key] : "";
      }
      return next;
    });
  }, [selectedKeys.join(",")]);

  const handleFormChange = useCallback((values: FormValues) => {
    setFormValues(values);
  }, []);

  const handleSubmit = useCallback(async () => {
    if (!selectedAccountId) return;
    const missing = validateRequiredFields(
      selectedKeys,
      formValues,
      remoteFields,
    );
    if (missing.length > 0) {
      toast.error("请填写必填字段", { description: missing.join("、") });
      return;
    }
    const { ticket } = formValuesToPayload(formValues, remoteFields);
    setLoading(true);
    setResponse(null);
    try {
      const result = await window.electron.tickets.create(
        selectedAccountId,
        ticket,
      );
      setResponse({
        success: true,
        ticketId: result.ticketId,
        body: result.body as object,
        duration: result.duration,
      });
      toast.success("工单创建成功", {
        description: `工单 ID: ${result.ticketId}${result.duration != null ? ` · 耗时 ${result.duration}ms` : ""}`,
      });
    } catch (err: unknown) {
      const e = err as {
        status?: number;
        message?: string;
        response?: { body?: object };
      };
      setResponse({
        success: false,
        statusCode: e.status,
        error: e.message,
        body: e.response?.body as object | undefined,
      });
      toast.error("请求失败", {
        description: e.status
          ? `HTTP ${e.status}: ${e.message ?? "未知错误"}`
          : (e.message ?? "未知错误"),
      });
    } finally {
      setLoading(false);
    }
  }, [selectedAccountId, selectedKeys, formValues, remoteFields]);

  const handleClear = useCallback(() => {
    setFormValues({});
    setResponse(null);
  }, []);

  const canSubmit =
    selectedAccountId &&
    formValues["subject"] &&
    formValues["comment.body"] &&
    !loading;

  return (
    <div className="flex h-full flex-col p-4">
      <div className="flex flex-1 gap-4 min-h-0">
        <div className="w-72 shrink-0 min-h-0 flex flex-col">
          <FieldSelectorPanel
            selectedKeys={selectedKeys}
            onSelectionChange={handleSelectionChange}
            remoteFields={remoteFields}
            configs={configs}
            editingConfig={editingConfig}
            onRefreshConfigs={refreshConfigs}
            onApplyConfig={handleApplyConfig}
            onAddNewForm={handleAddNewForm}
            isConfigSelected={isConfigSelected}
          />
        </div>
        <div className="flex-1 min-w-0 flex gap-4">
          <Card className="flex-1 overflow-hidden flex flex-col min-w-0 shadow-sm">
            <CardHeader className="sticky top-0 z-10 flex flex-row items-center justify-between gap-4 border-b bg-card/95 backdrop-blur supports-backdrop-filter:bg-card/80 pb-3 pt-4 shrink-0">
              <CardTitle className="text-sm">预览表单</CardTitle>
              <div className="flex items-center gap-2">
                {hasUnsavedChanges && (
                  <Button
                    variant="default"
                    size="sm"
                    onClick={handleSaveClick}
                    title={editingConfig ? "更新配置" : "新增配置"}
                  >
                    {editingConfig ? (
                      <>
                        <Save className="mr-1.5 h-4 w-4" />
                        更新
                      </>
                    ) : (
                      <>
                        <Plus className="mr-1.5 h-4 w-4" />
                        新增
                      </>
                    )}
                  </Button>
                )}
                {Object.values(formValues).some((v) => v != null && String(v).trim() !== "") && (
                  <Button variant="outline" onClick={handleClear} size="sm">
                    <Trash2 className="mr-1.5 h-4 w-4" />
                    清空
                  </Button>
                )}
                <Button onClick={handleSubmit} disabled={!canSubmit} size="sm">
                  {loading ? (
                    <Loader2 className="mr-1.5 h-4 w-4 animate-spin" />
                  ) : (
                    <Send className="mr-1.5 h-4 w-4" />
                  )}
                  发送
                </Button>
              </div>
            </CardHeader>
            <CardContent className="flex-1 px-6 pb-6 flex flex-col min-h-0">
              <div className="flex-1 overflow-y-auto min-h-0">
                <PreviewForm
                  selectedKeys={selectedKeys}
                  values={formValues}
                  onChange={handleFormChange}
                  onRemoveField={handleRemoveField}
                  remoteFields={remoteFields}
                  selectedAccountId={selectedAccountId}
                />
              </div>
              <div className="mt-4 pt-3 border-t text-xs text-muted-foreground shrink-0">
                当前表单：{currentFormName}
              </div>
            </CardContent>
          </Card>
          <SaveConfigDialog
            open={saveDialogOpen}
            defaultName=""
            onConfirm={handleSaveConfirm}
            onCancel={() => setSaveDialogOpen(false)}
          />
          <div className="w-[400px] shrink-0 overflow-hidden">
            <DebugPanel
              formValues={formValues}
              response={response}
              remoteFields={remoteFields}
            />
          </div>
        </div>
      </div>
    </div>
  );
}
