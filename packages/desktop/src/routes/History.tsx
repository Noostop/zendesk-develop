import { useState, useEffect } from "react";
import { Link } from "react-router-dom";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { JsonViewer } from "@/components/ui/json-viewer";
import { Button } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import type { HistoryRecord } from "@/types";
import { useAccount } from "@/contexts/AccountContext";
import {
  CheckCircle2,
  XCircle,
  Loader2,
  AlertCircle,
  UserPlus,
} from "lucide-react";
import { toast } from "sonner";

export function History() {
  const { accounts, selectedAccountId } = useAccount();
  const [records, setRecords] = useState<HistoryRecord[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);

  useEffect(() => {
    if (accounts.length === 0 || !selectedAccountId) {
      setRecords([]);
      setSelectedId(null);
      setLoading(false);
      return;
    }
    setLoading(true);
    setError(false);
    window.electron.history
      .list({ limit: 100, accountId: selectedAccountId })
      .then((list) => {
        setRecords(list);
        setSelectedId(list[0]?.id ?? null);
      })
      .catch(() => {
        setRecords([]);
        setError(true);
        toast.error("历史记录加载失败");
      })
      .finally(() => setLoading(false));
  }, [accounts.length, selectedAccountId]);

  const selected = records.find((r) => r.id === selectedId);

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
              添加账号后可查看该账号的工单创建历史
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
          <Card className="flex flex-col min-h-0 flex-1 overflow-hidden shadow-sm">
            <CardHeader className="shrink-0 pb-2 pt-4">
              <CardTitle className="text-sm font-medium">创建记录</CardTitle>
              {/* {accounts.length > 0 && selectedAccountId && (
                <p className="text-xs text-muted-foreground mt-0.5">
                  {accounts.find((a) => a.id === selectedAccountId)?.name ?? "当前账号"}
                </p>
              )} */}
            </CardHeader>
            <CardContent className="flex-1 min-h-0 overflow-hidden flex flex-col pt-0 px-4">
              {loading ? (
                <div className="flex flex-1 items-center justify-center py-12 text-muted-foreground">
                  <Loader2 className="h-8 w-8 animate-spin" />
                </div>
              ) : error ? (
                <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
                  <AlertCircle className="h-8 w-8 text-destructive/80" />
                  <p>加载失败</p>
                </div>
              ) : records.length === 0 ? (
                <div className="flex flex-1 flex-col items-center justify-center py-12 text-center text-sm text-muted-foreground">
                  该账号暂无创建记录
                </div>
              ) : (
                <div className="space-y-2 overflow-y-auto py-2 flex-1 min-h-0">
                  {records.map((rec) => (
                    <button
                      key={rec.id}
                      type="button"
                      onClick={() => setSelectedId(rec.id)}
                      className={cn(
                        "w-full flex flex-col gap-1 rounded-lg border px-3 py-2.5 text-left transition-colors cursor-pointer hover:bg-muted/50",
                        selectedId === rec.id
                          ? "border-primary bg-primary/5"
                          : "bg-card",
                      )}
                    >
                      <div className="flex items-center gap-2">
                        {rec.response.success ? (
                          <CheckCircle2 className="h-4 w-4 shrink-0 text-green-600" />
                        ) : (
                          <XCircle className="h-4 w-4 shrink-0 text-destructive" />
                        )}
                        <span className="text-sm font-medium truncate">
                          {rec.response.success
                            ? `#${rec.response.ticketId ?? (rec.response.body as { id?: number })?.id ?? "—"}`
                            : "失败"}
                        </span>
                      </div>
                      <div className="text-xs text-muted-foreground truncate">
                        {rec.accountName} ·{" "}
                        {new Date(rec.createdAt).toLocaleString()}
                      </div>
                    </button>
                  ))}
                </div>
              )}
            </CardContent>
          </Card>
        </div>
        <Card className="flex-1 overflow-hidden flex flex-col min-w-0 shadow-sm">
          {selected ? (
            <>
              <CardHeader className="sticky top-0 z-10 flex flex-row items-center justify-between gap-4 border-b bg-card pb-3 pt-4 shrink-0">
                <CardTitle className="text-sm">
                  {selected.response.success ? (
                    <span className="text-green-600">
                      工单 #
                      {selected.response.ticketId ??
                        (selected.response.body as { id?: number })?.id ??
                        "—"}
                    </span>
                  ) : (
                    <span className="text-destructive">失败</span>
                  )}
                  {" · "}
                  {selected.accountName} ({selected.subdomain})
                </CardTitle>
                <span className="text-xs text-muted-foreground shrink-0">
                  {new Date(selected.createdAt).toLocaleString()}
                  {selected.duration !== undefined &&
                    ` · ${selected.duration}ms`}
                </span>
              </CardHeader>
              <CardContent className="flex-1 px-6 pb-6 flex flex-col min-h-0">
                <Tabs
                  defaultValue="request"
                  className="flex-1 flex flex-col min-h-0"
                >
                  <TabsList className="shrink-0 w-fit my-2">
                    <TabsTrigger value="request">请求</TabsTrigger>
                    <TabsTrigger value="response">响应</TabsTrigger>
                  </TabsList>
                  <TabsContent
                    value="request"
                    className="flex-1 min-h-0 mt-0 data-[state=inactive]:hidden flex flex-col"
                  >
                    <JsonViewer
                      data={
                        typeof selected.request === "object" &&
                        selected.request !== null
                          ? selected.request
                          : {}
                      }
                      className="flex-1 min-h-0"
                    />
                  </TabsContent>
                  <TabsContent
                    value="response"
                    className="flex-1 min-h-0 mt-0 data-[state=inactive]:hidden flex flex-col"
                  >
                    <JsonViewer
                      data={
                        typeof selected.response === "object" &&
                        selected.response !== null
                          ? selected.response
                          : {}
                      }
                      className="flex-1 min-h-0"
                    />
                  </TabsContent>
                </Tabs>
                <div className="mt-4 pt-3 border-t text-xs text-muted-foreground shrink-0">
                  账号：{selected.accountName} · {selected.subdomain}
                </div>
              </CardContent>
            </>
          ) : (
            <CardContent className="flex-1 flex items-center justify-center text-muted-foreground">
              <p className="text-sm">选择左侧记录查看详情</p>
            </CardContent>
          )}
        </Card>
      </div>
    </div>
  );
}
