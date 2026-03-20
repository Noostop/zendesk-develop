import { useState } from "react";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { FieldSelector } from "@/components/ticket-debugger/FieldSelector";
import { FormConfigList } from "@/components/ticket-debugger/FormConfigList";
import type { FormConfig } from "@/lib/form-configs";
import type { RemoteTicketField } from "@/types";
import { List, Loader2, Settings2, AlertCircle } from "lucide-react";

interface FieldSelectorPanelProps {
  selectedKeys: string[];
  onSelectionChange: (keys: string[]) => void;
  remoteFields: RemoteTicketField[];
  configs: FormConfig[];
  editingConfig: FormConfig | null;
  onRefreshConfigs: () => void;
  onApplyConfig: (config: FormConfig) => void;
  onAddNewForm: () => void;
  isConfigSelected: (config: FormConfig) => boolean;
  fieldsLoading?: boolean;
  fieldsFetchError?: boolean;
}

export function FieldSelectorPanel({
  selectedKeys,
  onSelectionChange,
  remoteFields,
  configs,
  onRefreshConfigs,
  onApplyConfig,
  onAddNewForm,
  isConfigSelected,
  fieldsLoading = false,
  fieldsFetchError = false,
}: FieldSelectorPanelProps) {
  const [activeTab, setActiveTab] = useState("list");

  return (
    <Card className="flex flex-col min-h-0 flex-1 overflow-hidden shadow-sm">
      <CardHeader className="shrink-0 pb-2 pt-4">
        <CardTitle className="text-sm font-medium">表单配置</CardTitle>
      </CardHeader>
      <Tabs value={activeTab} onValueChange={setActiveTab} className="flex-1 flex flex-col min-h-0">
        <TabsList className="mx-4 mb-2 grid grid-cols-2">
          <TabsTrigger value="list" className="gap-1.5 text-xs">
            <List className="h-3.5 w-3.5" />
            列表
          </TabsTrigger>
          <TabsTrigger value="fields" className="gap-1.5 text-xs">
            <Settings2 className="h-3.5 w-3.5" />
            字段选择
          </TabsTrigger>
        </TabsList>
        <CardContent className="flex-1 min-h-0 overflow-hidden flex flex-col pt-0 px-4">
          <TabsContent value="list" className="flex-1 min-h-0 overflow-hidden flex flex-col mt-0 data-[state=inactive]:hidden">
            <FormConfigList
              configs={configs}
              onRefresh={onRefreshConfigs}
              onApply={onApplyConfig}
              onAddNew={
                onAddNewForm
                  ? () => {
                      onAddNewForm();
                      setActiveTab("fields");
                    }
                  : undefined
              }
              isSelected={isConfigSelected}
            />
          </TabsContent>
          <TabsContent value="fields" className="flex-1 min-h-0 overflow-hidden flex flex-col mt-0 data-[state=inactive]:hidden">
            {fieldsLoading ? (
              <div className="flex flex-1 items-center justify-center py-12 text-muted-foreground">
                <Loader2 className="h-8 w-8 animate-spin" />
              </div>
            ) : fieldsFetchError ? (
              <div className="flex flex-1 flex-col items-center justify-center gap-2 py-12 text-center text-sm text-muted-foreground">
                <AlertCircle className="h-8 w-8 text-destructive/80" />
                <p>字段加载失败</p>
                <p className="text-xs">请检查账号配置或网络连接</p>
              </div>
            ) : (
              <FieldSelector
                selectedKeys={selectedKeys}
                onSelectionChange={onSelectionChange}
                remoteFields={remoteFields}
                embedded
              />
            )}
          </TabsContent>
        </CardContent>
      </Tabs>
    </Card>
  );
}
