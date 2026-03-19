import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Copy, Check } from "lucide-react";
import { useState, useCallback } from "react";
import { formValuesToPayload } from "@/lib/form-to-payload";
import type { FormValues } from "@/lib/form-to-payload";

interface DebugPanelProps {
  formValues: FormValues;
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
  response,
  onCopyPayload,
}: DebugPanelProps) {
  const [copied, setCopied] = useState(false);
  const { ticket } = formValuesToPayload(formValues);
  const payloadStr = JSON.stringify({ ticket }, null, 2);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(payloadStr);
    setCopied(true);
    onCopyPayload?.();
    setTimeout(() => setCopied(false), 2000);
  }, [payloadStr, onCopyPayload]);

  return (
    <Card className="h-full flex flex-col">
      <CardHeader className="pb-2">
        <CardTitle className="text-sm">调试面板</CardTitle>
      </CardHeader>
      <CardContent className="flex-1 overflow-hidden flex flex-col">
        <Tabs defaultValue="request" className="flex-1 flex flex-col min-h-0">
          <TabsList className="grid w-full grid-cols-2">
            <TabsTrigger value="request">Request Payload</TabsTrigger>
            <TabsTrigger value="response">Response</TabsTrigger>
          </TabsList>
          <TabsContent value="request" className="flex-1 mt-2 min-h-0 overflow-hidden">
            <div className="relative h-full">
              <pre className="h-full overflow-auto rounded-md bg-muted p-3 text-xs font-mono whitespace-pre-wrap break-words">
                {payloadStr || "{}"}
              </pre>
              <Button
                size="icon"
                variant="ghost"
                className="absolute top-2 right-2 h-8 w-8"
                onClick={handleCopy}
              >
                {copied ? (
                  <Check className="h-4 w-4 text-green-600" />
                ) : (
                  <Copy className="h-4 w-4" />
                )}
              </Button>
            </div>
          </TabsContent>
          <TabsContent value="response" className="flex-1 mt-2 min-h-0 overflow-hidden">
            {response === null ? (
              <div className="flex h-32 items-center justify-center rounded-md bg-muted text-muted-foreground text-sm">
                发送请求后显示响应
              </div>
            ) : (
              <div className="space-y-2">
                <div className="flex items-center gap-2 flex-wrap">
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-xs font-medium ${
                      response.success
                        ? "bg-green-500/20 text-green-700 dark:text-green-400"
                        : "bg-red-500/20 text-red-700 dark:text-red-400"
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
                  <p className="text-sm text-destructive">{response.error}</p>
                )}
                <pre className="overflow-auto rounded-md bg-muted p-3 text-xs font-mono whitespace-pre-wrap break-words max-h-48">
                  {JSON.stringify(response.body ?? {}, null, 2)}
                </pre>
              </div>
            )}
          </TabsContent>
        </Tabs>
      </CardContent>
    </Card>
  );
}
