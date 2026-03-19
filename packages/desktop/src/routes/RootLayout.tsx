import { Outlet, Link, useLocation } from "react-router-dom";
import { Button } from "@/components/ui/button";
import { Separator } from "@/components/ui/separator";
import { TicketPlus, Users, History } from "lucide-react";
import { cn } from "@/lib/utils";

const navItems = [
  { path: "/", label: "工单调试", icon: TicketPlus },
  { path: "/accounts", label: "账号管理", icon: Users },
  { path: "/history", label: "历史记录", icon: History },
];

export function RootLayout() {
  const location = useLocation();

  return (
    <div className="flex h-screen flex-col">
      <header className="flex h-12 items-center gap-4 border-b px-4">
        <h1 className="text-lg font-semibold">Zendesk 工单调试工具</h1>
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
                  location.pathname === item.path && "bg-muted"
                )}
              >
                <item.icon className="h-4 w-4" />
                {item.label}
              </Link>
            </Button>
          ))}
        </nav>
      </header>
      <main className="flex-1 overflow-hidden">
        <Outlet />
      </main>
    </div>
  );
}
