import { useState } from "react";
import { Outlet, Link, useLocation } from "react-router-dom";
import { ErrorBoundary } from "@/components/ErrorBoundary";
import { Toaster } from "sonner";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { useAccount } from "@/contexts/AccountContext";
import { useTheme } from "@/contexts/ThemeContext";
import { TicketPlus, Users, History, Sun, Moon, RefreshCw } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { path: "/", label: "调试", icon: TicketPlus },
  { path: "/history", label: "历史记录", icon: History },
];

const accountsNavItem = { path: "/accounts", label: "账号管理", icon: Users };

export function RootLayout() {
  const location = useLocation();
  const { accounts, selectedAccountId, setSelectedAccountId } = useAccount();
  const { theme, setTheme } = useTheme();
  const [isRefreshing, setIsRefreshing] = useState(false);

  const handleRefresh = () => {
    if (isRefreshing) return;
    setIsRefreshing(true);
    window.location.reload();
  };

  return (
    <div className="flex h-screen flex-col">
      <header className="flex h-12 items-center gap-4 border-b px-4">
        <h1 className="text-lg font-semibold">Zendesk 调试工具</h1>
        <Separator orientation="vertical" className="h-6" />
        <nav className="flex gap-1">
          {navItems.map((item) => (
            <Button
              key={item.path}
              variant={location.pathname === item.path ? "secondary" : "ghost"}
              size="sm"
              asChild
            >
              <Link
                to={item.path}
                className={cn(
                  "flex items-center gap-2",
                  location.pathname === item.path && "bg-muted",
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            </Button>
          ))}
        </nav>
        <div className="ml-auto flex items-center gap-2">
          <div
            className="flex rounded-md border p-0.5"
            role="group"
            aria-label="主题切换"
          >
            <button
              type="button"
              onClick={() => setTheme("light")}
              title="浅色"
              aria-label="浅色主题"
              aria-pressed={theme === "light"}
              className={cn(
                "rounded p-1.5 transition-colors",
                theme === "light"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Sun className="h-4 w-4" />
            </button>
            <button
              type="button"
              onClick={() => setTheme("dark")}
              title="深色"
              aria-label="深色主题"
              aria-pressed={theme === "dark"}
              className={cn(
                "rounded p-1.5 transition-colors",
                theme === "dark"
                  ? "bg-muted text-foreground"
                  : "text-muted-foreground hover:text-foreground",
              )}
            >
              <Moon className="h-4 w-4" />
            </button>
          </div>
          <Button
            variant="ghost"
            size="icon"
            className={cn(
              "h-8 w-8 shrink-0",
              isRefreshing && "pointer-events-none",
            )}
            onClick={handleRefresh}
            title="刷新"
            aria-label="刷新"
          >
            <RefreshCw
              className={cn("h-4 w-4", isRefreshing && "animate-spin")}
            />
          </Button>
          <Separator orientation="vertical" className="h-6" />
          {accounts.length > 0 ? (
            <Select
              value={selectedAccountId}
              onValueChange={setSelectedAccountId}
            >
              <SelectTrigger className="w-40">
                <SelectValue placeholder="选择账号" />
              </SelectTrigger>
              <SelectContent>
                {accounts.map((acc) => (
                  <SelectItem key={acc.id} value={acc.id}>
                    {acc.name}
                  </SelectItem>
                ))}
              </SelectContent>
            </Select>
          ) : (
            <Button asChild variant="outline" size="sm">
              <Link to="/accounts">添加账号</Link>
            </Button>
          )}

          <Button
            variant={
              location.pathname === accountsNavItem.path ? "secondary" : "ghost"
            }
            size="sm"
            asChild
          >
            <Link
              to={accountsNavItem.path}
              className={cn(
                "flex items-center gap-2",
                location.pathname === accountsNavItem.path && "bg-muted",
              )}
            >
              <accountsNavItem.icon className="h-4 w-4" />
              {accountsNavItem.label}
            </Link>
          </Button>
        </div>
      </header>
      <main className="flex-1 overflow-hidden">
        <ErrorBoundary>
          <Outlet />
        </ErrorBoundary>
      </main>
      <Toaster position="top-center" richColors closeButton />
    </div>
  );
}
