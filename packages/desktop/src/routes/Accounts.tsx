import { useState, useEffect } from "react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import type { ZendeskAccount } from "@/types";
import { Plus, Trash2 } from "lucide-react";

export function Accounts() {
  const [accounts, setAccounts] = useState<ZendeskAccount[]>([]);
  const [showForm, setShowForm] = useState(false);
  const [form, setForm] = useState({
    name: "",
    subdomain: "",
    username: "",
    token: "",
  });

  useEffect(() => {
    window.electron.accounts.list().then(setAccounts);
  }, []);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name || !form.subdomain || !form.username || !form.token) {
      alert("请填写所有字段");
      return;
    }
    await window.electron.accounts.add({
      name: form.name,
      subdomain: form.subdomain.trim(),
      username: form.username.trim(),
      token: form.token.trim(),
    });
    setAccounts(await window.electron.accounts.list());
    setForm({ name: "", subdomain: "", username: "", token: "" });
    setShowForm(false);
  };

  const handleRemove = async (id: string) => {
    if (!confirm("确定删除此账号？")) return;
    await window.electron.accounts.remove(id);
    setAccounts(await window.electron.accounts.list());
  };

  return (
    <div className="p-6 max-w-2xl">
      <div className="flex items-center justify-between mb-6">
        <h2 className="text-xl font-semibold">账号管理</h2>
        <Button onClick={() => setShowForm(!showForm)}>
          <Plus className="mr-2 h-4 w-4" />
          添加账号
        </Button>
      </div>

      {showForm && (
        <Card className="mb-6">
          <CardHeader>
            <CardTitle className="text-base">添加 Zendesk 账号</CardTitle>
            <p className="text-sm text-muted-foreground">
              使用 API Token 认证。在 Zendesk 后台：Admin → API → Token 创建
            </p>
          </CardHeader>
          <CardContent>
            <form onSubmit={handleSubmit} className="space-y-4">
              <div className="space-y-2">
                <Label htmlFor="name">显示名称</Label>
                <Input
                  id="name"
                  placeholder="如：生产环境"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="subdomain">子域 (subdomain)</Label>
                <Input
                  id="subdomain"
                  placeholder="xxx（对应 xxx.zendesk.com）"
                  value={form.subdomain}
                  onChange={(e) => setForm({ ...form, subdomain: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="username">邮箱 / 用户名</Label>
                <Input
                  id="username"
                  type="email"
                  placeholder="your@email.com"
                  value={form.username}
                  onChange={(e) => setForm({ ...form, username: e.target.value })}
                />
              </div>
              <div className="space-y-2">
                <Label htmlFor="token">API Token</Label>
                <Input
                  id="token"
                  type="password"
                  placeholder="API Token"
                  value={form.token}
                  onChange={(e) => setForm({ ...form, token: e.target.value })}
                />
              </div>
              <div className="flex gap-2">
                <Button type="submit">保存</Button>
                <Button type="button" variant="outline" onClick={() => setShowForm(false)}>
                  取消
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>
      )}

      <div className="space-y-4">
        {accounts.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              暂无账号，请先添加 Zendesk 账号
            </CardContent>
          </Card>
        ) : (
          accounts.map((acc) => (
            <Card key={acc.id}>
              <CardContent className="flex items-center justify-between py-4">
                <div>
                  <p className="font-medium">{acc.name}</p>
                  <p className="text-sm text-muted-foreground">
                    {acc.subdomain}.zendesk.com · {acc.username}
                  </p>
                </div>
                <Button
                  variant="ghost"
                  size="icon"
                  onClick={() => handleRemove(acc.id)}
                  className="text-destructive hover:text-destructive"
                >
                  <Trash2 className="h-4 w-4" />
                </Button>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
