import { useState, useCallback, useEffect } from "react";
import { FieldSelectorPanel } from "@/components/ticket-debugger/FieldSelectorPanel";
import { PreviewForm } from "@/components/ticket-debugger/PreviewForm";
import { DebugPanel } from "@/components/ticket-debugger/DebugPanel";
import { SaveConfigDialog } from "@/components/ticket-debugger/SaveConfigDialog";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { useAccount } from "@/contexts/AccountContext";
import {
  listFormConfigs,
  createFormConfig,
  updateFormConfig,
  deleteFormConfig,
  type FormConfig,
} from "@/lib/form-configs";
import {
  formValuesToPayload,
  validateRequiredFields,
} from "@/lib/form-to-payload";
import type { RemoteTicketField } from "@/types";
import type { FormValues } from "@/lib/form-to-payload";
import { cn } from "@/lib/utils";
import { Link } from "react-router-dom";
import { Send, Trash2, Loader2, Save, Plus, UserPlus } from "lucide-react";
import { toast } from "sonner";

const REQUIRED_BASIC_KEYS: string[] = ["subject", "comment.body"];

export function TicketDebugger() {
  const { selectedAccountId, accounts } = useAccount();
  const [selectedKeys, setSelectedKeys] = useState<string[]>(() => []);
  const [formValues, setFormValues] = useState<FormValues>({});
  const [remoteFields, setRemoteFields] = useState<RemoteTicketField[]>([]);
  const [fieldsLoading, setFieldsLoading] = useState(false);
  const [fieldsFetchError, setFieldsFetchError] = useState(false);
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
  const [isFormDragging, setIsFormDragging] = useState(false);
  const [deleteConfigConfirmOpen, setDeleteConfigConfirmOpen] = useState(false);
  const [addNewConfirmOpen, setAddNewConfirmOpen] = useState(false);
  const [clearConfirmOpen, setClearConfirmOpen] = useState(false);

  useEffect(() => {
    if (!selectedAccountId) {
      setRemoteFields([]);
      setFieldsFetchError(false);
      return;
    }
    let cancelled = false;
    setFieldsLoading(true);
    setFieldsFetchError(false);
    window.electron.ticketFields
      .fetch(selectedAccountId)
      .then((fields) => {
        if (!cancelled) {
          setRemoteFields(fields);
          setFieldsFetchError(false);
        }
      })
      .catch(() => {
        if (!cancelled) {
          setRemoteFields([]);
          setFieldsFetchError(true);
          toast.error("字段加载失败", {
            description: "请检查账号配置或网络连接",
          });
        }
      })
      .finally(() => {
        if (!cancelled) setFieldsLoading(false);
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

  const getFormValuesToSave = useCallback(() => {
    const values: FormValues = {};
    for (const key of selectedKeys) {
      if (key in formValues) values[key] = formValues[key];
    }
    return values;
  }, [selectedKeys, formValues]);

  const handleSaveClick = useCallback(() => {
    if (editingConfig) {
      const valuesToSave = getFormValuesToSave();
      updateFormConfig(editingConfig.id, {
        selectedKeys,
        formValues: valuesToSave,
      });
      setEditingConfig({
        ...editingConfig,
        selectedKeys,
        formValues: valuesToSave,
      });
      refreshConfigs();
      toast.success("已更新");
      return;
    }
    setSaveDialogOpen(true);
  }, [selectedKeys, editingConfig, refreshConfigs, getFormValuesToSave]);

  const handleSaveConfirm = useCallback(
    (name: string) => {
      const valuesToSave = getFormValuesToSave();
      createFormConfig(name, selectedKeys, valuesToSave);
      setSaveDialogOpen(false);
      refreshConfigs();
      toast.success("已保存");
    },
    [selectedKeys, refreshConfigs, getFormValuesToSave],
  );

  const handleApplyConfig = useCallback((config: FormConfig) => {
    setEditingConfig(config);
    setSelectedKeys(config.selectedKeys);
    setFormValues((prev) => {
      const saved = config.formValues ?? {};
      const next: FormValues = {};
      for (const key of config.selectedKeys) {
        next[key] = key in saved ? saved[key] : key in prev ? prev[key] : "";
      }
      return next;
    });
    setDeleteConfigConfirmOpen(false);
  }, []);

  const isConfigSelected = useCallback(
    (config: FormConfig) => {
      if (config.selectedKeys.length !== selectedKeys.length) return false;
      return config.selectedKeys.every((k, i) => k === selectedKeys[i]);
    },
    [selectedKeys],
  );

  const currentFormName =
    configs.find((c) => isConfigSelected(c))?.name ??
    editingConfig?.name ??
    "无表单";

  const hasUnsavedChanges =
    selectedKeys.length > 0 &&
    (editingConfig
      ? (() => {
          if (selectedKeys.length !== editingConfig.selectedKeys.length)
            return true;
          if (
            !selectedKeys.every((k, i) => k === editingConfig!.selectedKeys[i])
          )
            return true;
          const saved = editingConfig.formValues ?? {};
          return selectedKeys.some(
            (k) => JSON.stringify(formValues[k]) !== JSON.stringify(saved[k]),
          );
        })()
      : !configs.some((c) => isConfigSelected(c)));

  const performDeleteConfig = useCallback(() => {
    if (!editingConfig) return;
    deleteFormConfig(editingConfig.id);
    setEditingConfig(null);
    setSelectedKeys([]);
    setDeleteConfigConfirmOpen(false);
    refreshConfigs();
    toast.success("已删除");
  }, [editingConfig, refreshConfigs]);

  const handleDeleteConfigClick = useCallback(() => {
    setDeleteConfigConfirmOpen(true);
  }, []);

  const performAddNewForm = useCallback(() => {
    setEditingConfig(null);
    setSelectedKeys([...REQUIRED_BASIC_KEYS]);
    setFormValues({});
    setResponse(null);
    setDeleteConfigConfirmOpen(false);
    setAddNewConfirmOpen(false);
  }, []);

  const handleAddNewForm = useCallback(() => {
    if (hasUnsavedChanges && selectedKeys.length > 0) {
      setAddNewConfirmOpen(true);
      return;
    }
    performAddNewForm();
  }, [hasUnsavedChanges, selectedKeys.length, performAddNewForm]);

  const handleRemoveField = useCallback((key: string) => {
    if (REQUIRED_BASIC_KEYS.includes(key)) return;
    setSelectedKeys((prev) => prev.filter((k) => k !== key));
  }, []);

  const handleReorderKeys = useCallback((keys: string[]) => {
    setSelectedKeys(keys);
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

  const performClear = useCallback(() => {
    setFormValues({});
    setResponse(null);
    setClearConfirmOpen(false);
  }, []);

  const handleClearClick = useCallback(() => {
    setClearConfirmOpen(true);
  }, []);

  const canSubmit =
    selectedAccountId &&
    formValues["subject"] &&
    formValues["comment.body"] &&
    !loading;

  if (accounts.length === 0) {
    return (
      <div className="flex h-full flex-col items-center justify-center gap-6 p-8">
        <div className="flex flex-col items-center gap-4 text-center max-w-sm">
          <div className="rounded-full bg-muted p-4">
            <UserPlus className="h-12 w-12 text-muted-foreground" />
          </div>
          <div className="space-y-1">
            <p className="text-base font-medium text-foreground">
              请先添加 Zendesk 账号
            </p>
            <p className="text-sm text-muted-foreground">
              添加账号后即可配置表单、创建测试工单
            </p>
          </div>
          <Button asChild variant="default" size="sm" className="gap-1.5">
            <Link to="/accounts">
              <UserPlus className="h-4 w-4" />
              添加账号
            </Link>
          </Button>
        </div>
      </div>
    );
  }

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
            fieldsLoading={fieldsLoading}
            fieldsFetchError={fieldsFetchError}
          />
        </div>
        <div className="flex-1 min-w-0 flex gap-4">
          <Card className="flex-1 overflow-hidden flex flex-col min-w-0 shadow-sm">
            <CardHeader className="sticky top-0 z-10 flex flex-row items-center justify-between gap-4 border-b bg-card pb-3 pt-4 shrink-0">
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
                        <Save className="h-4 w-4" />
                        更新
                      </>
                    ) : (
                      <>
                        <Plus className="h-4 w-4" />
                        保存表单
                      </>
                    )}
                  </Button>
                )}
                {Object.values(formValues).some(
                  (v) => v != null && String(v).trim() !== "",
                ) && (
                  <Button
                    variant="outline"
                    onClick={handleClearClick}
                    size="sm"
                  >
                    <Trash2 className="h-4 w-4" />
                    清空
                  </Button>
                )}
                {selectedKeys.length > 0 && (
                  <Button onClick={handleSubmit} disabled={!canSubmit} size="sm">
                    {loading ? (
                      <Loader2 className="h-4 w-4 animate-spin" />
                    ) : (
                      <Send className="h-4 w-4" />
                    )}
                    发送
                  </Button>
                )}
              </div>
            </CardHeader>
            <CardContent className="flex-1 px-6 pb-6 flex flex-col min-h-0">
              <div
                className={cn(
                  "flex-1 overflow-y-auto min-h-0",
                  isFormDragging && "overflow-x-hidden",
                )}
              >
                <PreviewForm
                  selectedKeys={selectedKeys}
                  values={formValues}
                  onChange={handleFormChange}
                  onRemoveField={handleRemoveField}
                  onReorder={handleReorderKeys}
                  onDragStateChange={setIsFormDragging}
                  remoteFields={remoteFields}
                  selectedAccountId={selectedAccountId}
                />
              </div>
              <div className="mt-4 pt-3 border-t flex items-center justify-between gap-2 shrink-0">
                <span className="text-xs text-muted-foreground">
                  当前表单：{currentFormName}
                </span>
                {editingConfig && (
                  <Button
                    type="button"
                    variant="destructive"
                    size="sm"
                    className="h-7 gap-1.5 text-xs"
                    onClick={handleDeleteConfigClick}
                    title={`删除「${editingConfig.name}」`}
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                    删除表单
                  </Button>
                )}
              </div>
            </CardContent>
          </Card>
          <SaveConfigDialog
            open={saveDialogOpen}
            defaultName=""
            onConfirm={handleSaveConfirm}
            onCancel={() => setSaveDialogOpen(false)}
          />
          <ConfirmDialog
            open={addNewConfirmOpen}
            title="放弃未保存的修改？"
            description={`当前表单「${currentFormName}」有未保存的修改。\n\n放弃并新建将丢失这些修改，是否继续？\n\n（选择「取消」可先保存当前配置）`}
            confirmText="放弃并新建"
            onConfirm={performAddNewForm}
            onCancel={() => setAddNewConfirmOpen(false)}
          />
          <ConfirmDialog
            open={clearConfirmOpen}
            title="清空表单？"
            description="确定清空所有已填写的测试数据？此操作不可恢复。"
            confirmText="确定清空"
            cancelText="取消"
            onConfirm={performClear}
            onCancel={() => setClearConfirmOpen(false)}
          />
          <ConfirmDialog
            open={deleteConfigConfirmOpen}
            title="删除表单配置？"
            description={`确定删除表单「${editingConfig?.name ?? ""}」？\n\n删除后无法恢复，是否继续？`}
            confirmText="确定删除"
            cancelText="取消"
            variant="destructive"
            onConfirm={performDeleteConfig}
            onCancel={() => setDeleteConfigConfirmOpen(false)}
          />
          <div className="w-[400px] shrink-0 overflow-hidden">
            <DebugPanel
              formValues={formValues}
              response={response}
              remoteFields={remoteFields}
              iconOnly
            />
          </div>
        </div>
      </div>
    </div>
  );
}
