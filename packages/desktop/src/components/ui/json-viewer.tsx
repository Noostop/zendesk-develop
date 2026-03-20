import { useState, useCallback, useMemo } from "react";
import { Button } from "@/components/ui/button";
import {
  Copy,
  Check,
  ChevronDown,
  ChevronRight,
  Braces,
  FileText,
} from "lucide-react";
import {
  JsonView,
  defaultStyles,
  darkStyles,
  allExpanded,
} from "react-json-view-lite";
import "react-json-view-lite/dist/index.css";
import { useTheme } from "@/contexts/ThemeContext";
import { cn } from "@/lib/utils";

/** 默认展开前两层 */
function expandDefault(level: number) {
  return level < 2;
}

/** 全部折叠 */
function collapseAll() {
  return false;
}

export interface JsonViewerProps {
  data: object;
  showCopy?: boolean;
  showExpandButtons?: boolean;
  showLineNumbers?: boolean;
  /** 仅显示图标，悬停时显示提示 */
  iconOnly?: boolean;
  onCopy?: (text: string) => void | Promise<void>;
  className?: string;
}

type ViewMode = "tree" | "raw";

export function JsonViewer({
  data,
  showCopy = true,
  showExpandButtons = true,
  showLineNumbers = true,
  iconOnly = false,
  onCopy,
  className,
}: JsonViewerProps) {
  const { theme } = useTheme();
  const [expanded, setExpanded] = useState<"first" | "all" | "none">("first");
  const [copied, setCopied] = useState(false);
  const [viewMode, setViewMode] = useState<ViewMode>("tree");

  const formattedJson = useMemo(() => JSON.stringify(data, null, 2), [data]);
  const lines = useMemo(() => formattedJson.split("\n"), [formattedJson]);

  const handleCopy = useCallback(async () => {
    await navigator.clipboard.writeText(formattedJson);
    await onCopy?.(formattedJson);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [formattedJson, onCopy]);

  const hasToolbar = showExpandButtons || showCopy || showLineNumbers;

  return (
    <div
      className={cn(
        "flex flex-col min-h-0 rounded-lg border border-border bg-muted/20 overflow-hidden",
        className,
      )}
    >
      {hasToolbar && (
        <div className="flex items-center justify-end gap-2 px-3 py-2 border-b border-border bg-muted/40 shrink-0">
          {showLineNumbers && (
            <div className="flex rounded-md border border-border bg-background p-0.5 shadow-sm">
              <Button
                size={iconOnly ? "icon" : "sm"}
                variant={viewMode === "tree" ? "secondary" : "ghost"}
                className={
                  iconOnly
                    ? "h-7 w-7"
                    : "h-7 min-w-[4.5rem] gap-1.5 px-2.5 text-xs font-medium"
                }
                onClick={() => setViewMode("tree")}
                title="树形视图"
              >
                <Braces className="h-3.5 w-3.5 shrink-0" />
                {!iconOnly && "树形"}
              </Button>
              <Button
                size={iconOnly ? "icon" : "sm"}
                variant={viewMode === "raw" ? "secondary" : "ghost"}
                className={
                  iconOnly
                    ? "h-7 w-7"
                    : "h-7 min-w-[4.5rem] gap-1.5 px-2.5 text-xs font-medium"
                }
                onClick={() => setViewMode("raw")}
                title="原始 JSON（带行号）"
              >
                <FileText className="h-3.5 w-3.5 shrink-0" />
                {!iconOnly && "原始"}
              </Button>
            </div>
          )}
          {showExpandButtons && viewMode === "tree" && (
            <div className="flex rounded-md border border-border bg-background p-0.5 shadow-sm">
              <Button
                size={iconOnly ? "icon" : "sm"}
                variant="ghost"
                className={
                  iconOnly
                    ? "h-7 w-7"
                    : "h-7 min-w-16 gap-1.5 px-2.5 text-xs font-medium"
                }
                onClick={() => setExpanded("all")}
                title="展开全部"
              >
                <ChevronDown className="h-3.5 w-3.5 shrink-0" />
                {!iconOnly && "展开"}
              </Button>
              <Button
                size={iconOnly ? "icon" : "sm"}
                variant="ghost"
                className={
                  iconOnly
                    ? "h-7 w-7"
                    : "h-7 min-w-16 gap-1.5 px-2.5 text-xs font-medium"
                }
                onClick={() => setExpanded("none")}
                title="折叠全部"
              >
                <ChevronRight className="h-3.5 w-3.5 shrink-0" />
                {!iconOnly && "折叠"}
              </Button>
            </div>
          )}
          {showCopy && (
            <div className="flex rounded-md border border-border bg-background p-0.5 shadow-sm">
              <Button
                size={iconOnly ? "icon" : "sm"}
                variant="ghost"
                className={
                  iconOnly
                    ? "h-7 w-7"
                    : "h-7 min-w-16 gap-1.5 px-2.5 text-xs font-medium"
                }
                onClick={handleCopy}
                title={copied ? "已复制" : "复制"}
              >
                {copied ? (
                  <>
                    <Check className="h-3.5 w-3.5 shrink-0 text-(--color-success)" />
                    {!iconOnly && "已复制"}
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5 shrink-0" />
                    {!iconOnly && "复制"}
                  </>
                )}
              </Button>
            </div>
          )}
        </div>
      )}
      <div
        className={cn(
          "json-viewer-tree flex-1 min-h-0 overflow-auto text-xs font-mono px-4 py-3",
          "[&>div]:bg-transparent!",
        )}
      >
        {viewMode === "raw" ? (
          <div className="flex min-h-full">
            <div
              className="shrink-0 select-none border-r border-border bg-muted/50 px-3 py-2 text-right text-muted-foreground"
              aria-hidden
            >
              {lines.map((_, i) => (
                <div key={i} className="leading-[1.4]">
                  {i + 1}
                </div>
              ))}
            </div>
            <pre className="flex-1 overflow-x-auto px-4 py-2 leading-[1.4]">
              {formattedJson}
            </pre>
          </div>
        ) : (
          <JsonView
            key={expanded}
            data={data}
            shouldExpandNode={
              expanded === "all"
                ? allExpanded
                : expanded === "none"
                  ? collapseAll
                  : expandDefault
            }
            style={theme === "dark" ? darkStyles : defaultStyles}
          />
        )}
      </div>
    </div>
  );
}
