import { useState, useEffect } from "react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import type { HistoryRecord } from "@/types";

export function History() {
  const [records, setRecords] = useState<HistoryRecord[]>([]);

  useEffect(() => {
    window.electron.history.list({ limit: 100 }).then(setRecords);
  }, []);

  return (
    <div className="p-6">
      <h2 className="text-xl font-semibold mb-6">创建记录</h2>
      <div className="space-y-4">
        {records.length === 0 ? (
          <Card>
            <CardContent className="py-12 text-center text-muted-foreground">
              暂无记录
            </CardContent>
          </Card>
        ) : (
          records.map((rec) => (
            <Card key={rec.id}>
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base">
                    {rec.response.success ? (
                      <span className="text-green-600">工单 #{rec.response.ticketId}</span>
                    ) : (
                      <span className="text-red-600">失败</span>
                    )}
                    {" · "}
                    {rec.accountName} ({rec.subdomain})
                  </CardTitle>
                  <span className="text-xs text-muted-foreground">
                    {new Date(rec.createdAt).toLocaleString()}
                    {rec.duration !== undefined && ` · ${rec.duration}ms`}
                  </span>
                </div>
              </CardHeader>
              <CardContent>
                <Tabs defaultValue="request" className="w-full">
                  <TabsList>
                    <TabsTrigger value="request">请求</TabsTrigger>
                    <TabsTrigger value="response">响应</TabsTrigger>
                  </TabsList>
                  <TabsContent value="request">
                    <pre className="mt-2 overflow-auto rounded-md bg-muted p-3 text-xs font-mono whitespace-pre-wrap break-words max-h-40">
                      {JSON.stringify(rec.request, null, 2)}
                    </pre>
                  </TabsContent>
                  <TabsContent value="response">
                    <pre className="mt-2 overflow-auto rounded-md bg-muted p-3 text-xs font-mono whitespace-pre-wrap break-words max-h-40">
                      {JSON.stringify(rec.response, null, 2)}
                    </pre>
                  </TabsContent>
                </Tabs>
              </CardContent>
            </Card>
          ))
        )}
      </div>
    </div>
  );
}
