import { useState, useEffect, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { ConfirmDialog } from "@/components/ui/confirm-dialog";
import { useAccount } from "@/contexts/AccountContext";
import { cn } from "@/lib/utils";
import {
  Plus,
  Trash2,
  Check,
  RefreshCw,
  Users,
  UserPlus,
  Eye,
  EyeOff,
} from "lucide-react";
import { toast } from "sonner";

type AccountStatus = "pending" | "ok" | "error";

export function Accounts() {
  const { accounts, selectedAccountId, setSelectedAccountId, refreshAccounts } =
    useAccount();
  const [showForm, setShowForm] = useState(false);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [statusMap, setStatusMap] = useState<Record<string, AccountStatus>>({});
  const [verifying, setVerifying] = useState(false);
  const [showToken, setShowToken] = useState(false);
  const [removeConfirmOpen, setRemoveConfirmOpen] = useState(false);

  const verifyAccounts = useCallback(async () => {
    if (accounts.length === 0) return;
    setVerifying(true);
    const next: Record<string, AccountStatus> = {};
    for (const acc of accounts) {
      next[acc.id] = "pending";
    }
    setStatusMap(next);
    await Promise.all(
      accounts.map(async (acc) => {
        try {
          await window.electron.ticketFields.fetch(acc.id);
          setStatusMap((prev) => ({ ...prev, [acc.id]: "ok" }));
        } catch {
          setStatusMap((prev) => ({ ...prev, [acc.id]: "error" }));
        }
      }),
    );
    setVerifying(false);
  }, [accounts]);

  useEffect(() => {
    if (accounts.length === 0) {
      setStatusMap({});
      return;
    }
    verifyAccounts();
  }, [accounts, verifyAccounts]);
  const [form, setForm] = useState({
    name: "",
    subdomain: "",
    username: "",
    token: "",
  });

  const editingAccount = editingId
    ? accounts.find((a) => a.id === editingId)
    : null;

  const hasFormChanges = editingId
    ? editingAccount &&
      (form.name !== editingAccount.name ||
        form.subdomain !== editingAccount.subdomain ||
        form.username !== editingAccount.username ||
        (form.token.trim() !== "" && form.token !== editingAccount.token))
    : true;

  const handleAddClick = () => {
    setEditingId(null);
    setShowForm(true);
    setShowToken(false);
    setForm({ name: "", subdomain: "", username: "", token: "" });
  };

  const handleAccountClick = (acc: {
    id: string;
    name: string;
    subdomain: string;
    username: string;
    token: string;
  }) => {
    setSelectedAccountId(acc.id);
    setEditingId(acc.id);
    setShowForm(false);
    setShowToken(false);
    setForm({
      name: acc.name,
      subdomain: acc.subdomain,
      username: acc.username,
      token: acc.token,
    });
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.subdomain || !form.username) {
      toast.error("请填写名称、子域、用户名");
      return;
    }
    if (editingId) {
      const updates: {
        name: string;
        subdomain: string;
        username: string;
        token?: string;
      } = {
        name: form.name,
        subdomain: form.subdomain.trim(),
        username: form.username.trim(),
      };
      if (form.token.trim()) updates.token = form.token.trim();
      await window.electron.accounts.update(editingId, updates);
      await refreshAccounts();
      setShowToken(false);
      setForm({ name: "", subdomain: "", username: "", token: "" });
      setEditingId(null);
      toast.success("已更新");
    } else {
      if (!form.token.trim()) {
        toast.error("请填写 API Token");
        return;
      }
      await window.electron.accounts.add({
        name: form.name,
        subdomain: form.subdomain.trim(),
        username: form.username.trim(),
        token: form.token.trim(),
      });
      await refreshAccounts();
      setShowToken(false);
      setForm({ name: "", subdomain: "", username: "", token: "" });
      setShowForm(false);
      toast.success("已添加");
    }
  };

  const handleCancel = () => {
    setShowForm(false);
    setEditingId(null);
    setShowToken(false);
    setForm({ name: "", subdomain: "", username: "", token: "" });
  };

  const handleRemoveClick = () => {
    if (!editingId) return;
    setRemoveConfirmOpen(true);
  };

  const performRemove = async () => {
    if (!editingId) return;
    setRemoveConfirmOpen(false);
    await window.electron.accounts.remove(editingId);
    await refreshAccounts();
    setEditingId(null);
    setShowToken(false);
    setForm({ name: "", subdomain: "", username: "", token: "" });
    toast.success("已删除");
  };

  return (
    <div className="flex h-full flex-col p-4">
      <div className="flex flex-1 gap-4 min-h-0">
        <div className="w-72 shrink-0 min-h-0 flex flex-col">
          <Card className="flex flex-col min-h-0 flex-1 overflow-hidden shadow-sm">
            <CardHeader className="shrink-0 pb-2 pt-4">
              <div className="flex items-center justify-between gap-2">
                <CardTitle className="text-sm font-medium">账号列表</CardTitle>
                <div className="flex gap-1 shrink-0">
                  {accounts.length > 0 && (
                    <Button
                      variant="ghost"
                      size="icon"
                      className="h-8 w-8"
                      onClick={() => verifyAccounts()}
                      disabled={verifying}
                      title="重新验证"
                    >
                      <RefreshCw
                        className={cn("h-4 w-4", verifying && "animate-spin")}
                      />
                    </Button>
                  )}
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddClick}
                    className="gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    添加
                  </Button>
                </div>
              </div>
            </CardHeader>
            <CardContent className="flex-1 min-h-0 overflow-hidden flex flex-col pt-0 px-4">
              {accounts.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-4 py-12 text-center text-sm text-muted-foreground">
                  <p>暂无账号</p>
                  <p className="text-xs">点击上方「添加」创建 Zendesk 账号</p>
                </div>
              ) : (
                <div className="space-y-2 overflow-y-auto py-2 flex-1 min-h-0 min-w-0">
                  {accounts.map((acc) => (
                    <button
                      key={acc.id}
                      type="button"
                      onClick={() => handleAccountClick(acc)}
                      className={cn(
                        "w-full flex flex-col gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors hover:bg-muted/50 cursor-pointer min-w-0 overflow-hidden",
                        selectedAccountId === acc.id
                          ? "border-primary bg-primary/5"
                          : "bg-card",
                      )}
                    >
                      <div className="flex items-center gap-2 flex-wrap min-w-0">
                        <span className="text-sm font-medium truncate">
                          {acc.name}
                        </span>
                        {selectedAccountId === acc.id && (
                          <span className="inline-flex items-center rounded-md bg-primary/20 px-1.5 py-0.5 text-xs font-medium text-primary shrink-0">
                            当前使用
                          </span>
                        )}
                        {statusMap[acc.id] === "ok" && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-green-500"
                            title="正常"
                          />
                        )}
                        {statusMap[acc.id] === "error" && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-destructive"
                            title="失败"
                          />
                        )}
                        {statusMap[acc.id] === "pending" && (
                          <span
                            className="h-2 w-2 shrink-0 rounded-full bg-muted-foreground/50 animate-pulse"
                            title="验证中"
                          />
                        )}
                      </div>
                      <div
                        className="mt-0.5 text-xs text-muted-foreground truncate min-w-0 max-w-[90%]"
                        title={`${acc.subdomain}`}
                      >
                        {acc.subdomain}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        <Card className="flex-1 overflow-hidden flex flex-col min-w-0 shadow-sm">
          {showForm || editingId ? (
            <>
              <CardHeader className="sticky top-0 z-10 flex flex-row items-center justify-between gap-4 border-b bg-card pb-3 pt-4 shrink-0">
                <CardTitle className="text-sm">
                  {editingId ? "编辑账号" : "添加 Zendesk 账号"}
                </CardTitle>
                <div className="flex items-center gap-2 shrink-0">
                  {(showForm || hasFormChanges) && (
                    <>
                      <Button
                        type="submit"
                        form="account-form"
                        size="sm"
                        className="gap-1.5"
                      >
                        <Check className="h-4 w-4" />
                        {editingId ? "保存" : "添加"}
                      </Button>
                      <Button
                        type="button"
                        variant="outline"
                        size="sm"
                        onClick={handleCancel}
                      >
                        取消
                      </Button>
                    </>
                  )}
                  {editingId && (
                    <Button
                      type="button"
                      variant="outline"
                      size="sm"
                      onClick={handleRemoveClick}
                      className="gap-1.5 text-destructive hover:text-destructive hover:bg-destructive/10"
                    >
                      <Trash2 className="h-4 w-4" />
                      删除
                    </Button>
                  )}
                </div>
              </CardHeader>
              <CardContent className="flex-1 px-6 py-6 overflow-y-auto">
                <p className="text-sm text-muted-foreground mb-4">
                  使用 API Token 认证。在 Zendesk 后台：Admin → API → Token 创建
                </p>
                <form
                  id="account-form"
                  onSubmit={handleSubmit}
                  className="space-y-4 max-w-md"
                >
                  <div className="space-y-2">
                    <Label htmlFor="name">显示名称</Label>
                    <Input
                      id="name"
                      placeholder="如：生产环境"
                      value={form.name}
                      onChange={(e) =>
                        setForm({ ...form, name: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="subdomain">子域 (subdomain)</Label>
                    <Input
                      id="subdomain"
                      placeholder="仅填 xxx，或 xxx.zendesk.com（会自动提取）"
                      value={form.subdomain}
                      onChange={(e) =>
                        setForm({ ...form, subdomain: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="username">邮箱 / 用户名</Label>
                    <Input
                      id="username"
                      type="email"
                      placeholder="your@email.com"
                      value={form.username}
                      onChange={(e) =>
                        setForm({ ...form, username: e.target.value })
                      }
                    />
                  </div>
                  <div className="space-y-2">
                    <Label htmlFor="token">API Token</Label>
                    <div className="relative">
                      <Input
                        id="token"
                        type={showToken ? "text" : "password"}
                        placeholder={editingId ? "留空则不修改" : "API Token"}
                        value={form.token}
                        onChange={(e) =>
                          setForm({ ...form, token: e.target.value })
                        }
                        className="pr-9"
                      />
                      <Button
                        type="button"
                        variant="ghost"
                        size="icon"
                        className="absolute right-0 top-0 h-full px-3 hover:bg-transparent"
                        onClick={() => setShowToken((v) => !v)}
                        title={showToken ? "隐藏" : "显示"}
                      >
                        {showToken ? (
                          <EyeOff className="h-4 w-4 text-muted-foreground" />
                        ) : (
                          <Eye className="h-4 w-4 text-muted-foreground" />
                        )}
                      </Button>
                    </div>
                  </div>
                </form>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex-1 flex flex-col items-center justify-center px-8">
              {accounts.length === 0 ? (
                <div className="flex flex-col items-center gap-4 text-center max-w-xs">
                  <div className="rounded-full bg-muted p-4">
                    <UserPlus className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">
                      暂无 Zendesk 账号
                    </p>
                    <p className="text-xs text-muted-foreground">
                      添加账号后即可开始调试
                    </p>
                  </div>
                  <Button
                    variant="outline"
                    size="sm"
                    onClick={handleAddClick}
                    className="gap-1.5"
                  >
                    <Plus className="h-4 w-4" />
                    添加账号
                  </Button>
                </div>
              ) : (
                <div className="flex flex-col items-center gap-4 text-center max-w-xs">
                  <div className="rounded-full bg-muted p-4">
                    <Users className="h-10 w-10 text-muted-foreground" />
                  </div>
                  <div className="space-y-1">
                    <p className="text-sm font-medium text-foreground">
                      {selectedAccountId
                        ? "已选择当前使用账号"
                        : "选择要使用的账号"}
                    </p>
                    <p className="text-xs text-muted-foreground">
                      {selectedAccountId
                        ? "点击左侧其他账号可切换，或点击账号进入编辑"
                        : "点击左侧账号进行选择或编辑"}
                    </p>
                  </div>
                </div>
              )}
            </CardContent>
          )}
        </Card>
      </div>
      <ConfirmDialog
        open={removeConfirmOpen}
        title="确定删除账号？"
        description={`确定删除账号「${editingAccount?.name ?? ""}」？\n\n删除后无法恢复，确定继续？`}
        confirmText="确定删除"
        cancelText="取消"
        variant="destructive"
        onConfirm={performRemove}
        onCancel={() => setRemoveConfirmOpen(false)}
      />
    </div>
  );
}
