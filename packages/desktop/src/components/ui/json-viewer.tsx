import { useState, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Copy, Check, ChevronDown, ChevronRight } from "lucide-react";
import { JsonView, defaultStyles, allExpanded } from "react-json-view-lite";
import "react-json-view-lite/dist/index.css";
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
  onCopy?: (text: string) => void | Promise<void>;
  className?: string;
}

export function JsonViewer({
  data,
  showCopy = true,
  showExpandButtons = true,
  onCopy,
  className,
}: JsonViewerProps) {
  const [expanded, setExpanded] = useState<"first" | "all" | "none">("first");
  const [copied, setCopied] = useState(false);

  const handleCopy = useCallback(async () => {
    const text = JSON.stringify(data, null, 2);
    await navigator.clipboard.writeText(text);
    await onCopy?.(text);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  }, [data, onCopy]);

  return (
    <div className={cn("relative flex flex-col min-h-0", className)}>
      {(showExpandButtons || showCopy) && (
        <div className="absolute top-2 right-2 z-10 flex gap-1">
          {showExpandButtons && (
            <>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => setExpanded("all")}
                title="展开全部"
              >
                <ChevronDown className="h-4 w-4" />
              </Button>
              <Button
                size="icon"
                variant="ghost"
                className="h-8 w-8"
                onClick={() => setExpanded("none")}
                title="折叠全部"
              >
                <ChevronRight className="h-4 w-4" />
              </Button>
            </>
          )}
          {showCopy && (
            <Button
              size="icon"
              variant="ghost"
              className="h-8 w-8"
              onClick={handleCopy}
              title="复制"
            >
              {copied ? (
                <Check className="h-4 w-4 text-(--color-success)" />
              ) : (
                <Copy className="h-4 w-4" />
              )}
            </Button>
          )}
        </div>
      )}
      <div
        className={cn(
          "flex-1 min-h-0 overflow-auto rounded-md bg-muted p-3 text-xs font-mono [&_.child-fields-container]:m-0 [&_.child-fields-container]:p-0",
          (showExpandButtons || showCopy) && "pt-12",
        )}
      >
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
          style={defaultStyles}
        />
      </div>
    </div>
  );
}
