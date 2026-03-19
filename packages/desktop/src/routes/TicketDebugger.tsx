import { useState, useCallback, useEffect } from "react";
import { Link } from "react-router-dom";
import { FieldSelector } from "@/components/ticket-debugger/FieldSelector";
import { PreviewForm } from "@/components/ticket-debugger/PreviewForm";
import { DebugPanel } from "@/components/ticket-debugger/DebugPanel";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { formValuesToPayload } from "@/lib/form-to-payload";
import type { ZendeskAccount } from "@/types";
import type { FormValues } from "@/lib/form-to-payload";
import { Send, Trash2 } from "lucide-react";

const FIELD_CONFIG_KEY = "zendesk-debugger-field-config";

function loadFieldConfig(): string[] {
  try {
    const s = localStorage.getItem(FIELD_CONFIG_KEY);
    if (s) {
      const arr = JSON.parse(s);
      return Array.isArray(arr) ? arr : ["subject", "comment.body"];
    }
  } catch {}
  return ["subject", "comment.body"];
}

function saveFieldConfig(keys: string[]) {
  localStorage.setItem(FIELD_CONFIG_KEY, JSON.stringify(keys));
}

export function TicketDebugger() {
  const [accounts, setAccounts] = useState<ZendeskAccount[]>([]);
  const [selectedAccountId, setSelectedAccountId] = useState<string>("");
  const [selectedKeys, setSelectedKeys] = useState<string[]>(loadFieldConfig);
  const [formValues, setFormValues] = useState<FormValues>({});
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
    window.electron.accounts.list().then(setAccounts);
  }, []);

  useEffect(() => {
    if (accounts.length > 0 && !selectedAccountId) {
      setSelectedAccountId(accounts[0].id);
    }
  }, [accounts, selectedAccountId]);

  const handleSaveFieldConfig = useCallback(() => {
    saveFieldConfig(selectedKeys);
  }, [selectedKeys]);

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
    const { ticket } = formValuesToPayload(formValues);
    if (!ticket.subject || !ticket.comment?.body) {
      alert("请填写必填字段：主题、描述");
      return;
    }
    setLoading(true);
    setResponse(null);
    try {
      const result = await window.electron.tickets.create(selectedAccountId, ticket);
      setResponse({
        success: true,
        ticketId: result.ticketId,
        body: result.body as object,
        duration: result.duration,
      });
    } catch (err: unknown) {
      const e = err as { status?: number; message?: string; response?: { body?: object } };
      setResponse({
        success: false,
        statusCode: e.status,
        error: e.message,
        body: e.response?.body as object | undefined,
      });
    } finally {
      setLoading(false);
    }
  }, [selectedAccountId, formValues]);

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
      <div className="flex items-center gap-4 pb-4">
        <Select
          value={selectedAccountId}
          onValueChange={setSelectedAccountId}
        >
          <SelectTrigger className="w-64">
            <SelectValue placeholder="选择 Zendesk 账号" />
          </SelectTrigger>
          <SelectContent>
            {accounts.map((acc) => (
              <SelectItem key={acc.id} value={acc.id}>
                {acc.name} ({acc.subdomain})
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {accounts.length === 0 && (
          <Button asChild variant="outline">
            <Link to="/accounts">添加账号</Link>
          </Button>
        )}
        <Button onClick={handleSubmit} disabled={!canSubmit}>
          <Send className="mr-2 h-4 w-4" />
          发送
        </Button>
        <Button variant="outline" onClick={handleClear}>
          <Trash2 className="mr-2 h-4 w-4" />
          清空
        </Button>
      </div>

      <div className="flex flex-1 gap-4 min-h-0">
        <div className="w-56 shrink-0 overflow-hidden">
          <FieldSelector
            selectedKeys={selectedKeys}
            onSelectionChange={setSelectedKeys}
            onSaveConfig={handleSaveFieldConfig}
          />
        </div>
        <div className="flex-1 min-w-0 flex gap-4">
          <Card className="flex-1 overflow-hidden flex flex-col min-w-0">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm">预览表单</CardTitle>
            </CardHeader>
            <CardContent className="overflow-y-auto flex-1">
              <PreviewForm
                selectedKeys={selectedKeys}
                values={formValues}
                onChange={handleFormChange}
              />
            </CardContent>
          </Card>
          <div className="w-96 shrink-0 overflow-hidden">
            <DebugPanel formValues={formValues} response={response} />
          </div>
        </div>
      </div>
    </div>
  );
}
