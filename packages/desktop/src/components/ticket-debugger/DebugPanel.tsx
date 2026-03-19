import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { JsonViewer } from "@/components/ui/json-viewer";
import { useCallback } from "react";
import { formValuesToPayload } from "@/lib/form-to-payload";
import type { FormValues } from "@/lib/form-to-payload";
import type { RemoteTicketField } from "@/types";

interface DebugPanelProps {
  formValues: FormValues;
  remoteFields?: RemoteTicketField[];
  response: {
    success?: boolean;
    statusCode?: number;
    ticketId?: number;
    body?: object;
    error?: string;
    duration?: number;
  } | null;
  onCopyPayload?: () => void;
}

export function DebugPanel({
  formValues,
  remoteFields,
  response,
  onCopyPayload,
}: DebugPanelProps) {
  const { ticket } = formValuesToPayload(formValues, remoteFields);
  const requestData = { ticket };

  const handleCopyRequest = useCallback(async () => {
    onCopyPayload?.();
  }, [onCopyPayload]);

  return (
    <Card className="h-full flex flex-col shadow-sm">
      <CardHeader className="pb-2 pt-4">
        <CardTitle className="text-sm font-medium">调试面板</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden flex flex-col">
        <Tabs defaultValue="request" className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="request">请求</TabsTrigger>
            <TabsTrigger value="response">响应</TabsTrigger>
          </TabsList>
          <TabsContent value="request" className="flex-1 mt-2 min-h-0 overflow-hidden">
            <JsonViewer
              data={requestData}
              className="h-full min-h-0"
              onCopy={handleCopyRequest}
            />
          </TabsContent>
          <TabsContent value="response" className="flex-1 mt-2 min-h-0 overflow-hidden flex flex-col">
            {response === null ? (
              <div className="flex h-32 items-center justify-center rounded-md bg-muted text-muted-foreground text-sm">
                发送请求后显示响应
              </div>
            ) : (
              <div className="flex-1 min-h-0 flex flex-col gap-2">
                <div className="flex items-center gap-2 flex-wrap shrink-0">
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
                      response.success
                        ? "bg-(--color-success-muted) text-(--color-success)"
                        : "bg-(--color-error-muted) text-(--color-error)"
                    }`}
                  >
                    {response.statusCode ?? "—"} {response.success ? "成功" : "失败"}
                  </span>
                  {response.ticketId && (
                    <span className="text-sm font-medium">
                      工单 #{response.ticketId}
                    </span>
                  )}
                  {response.duration !== undefined && (
                    <span className="text-xs text-muted-foreground">
                      {response.duration}ms
                    </span>
                  )}
                </div>
                {response.error && (
                  <p className="text-sm text-destructive shrink-0">{response.error}</p>
                )}
                <JsonViewer
                  data={(response.body ?? {}) as object}
                  className="flex-1 min-h-0"
                />
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
