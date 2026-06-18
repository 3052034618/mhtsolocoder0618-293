import { NavLink, Outlet, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  FileText,
  ShoppingCart,
  History,
  BarChart3,
  Users,
  ChevronRight,
} from "lucide-react";

const navItems = [
  { to: "/", label: "仪表盘", icon: LayoutDashboard },
  { to: "/inquiries", label: "询价管理", icon: FileText },
  { to: "/orders", label: "采购订单", icon: ShoppingCart },
  { to: "/history", label: "历史报价", icon: History },
  { to: "/analytics", label: "供应商分析", icon: BarChart3 },
  { to: "/suppliers", label: "供应商管理", icon: Users },
];

const pageTitles: Record<string, string> = {
  "/": "仪表盘",
  "/inquiries": "询价管理",
  "/inquiries/new": "新建询价",
  "/orders": "采购订单",
  "/history": "历史报价",
  "/analytics": "供应商分析",
  "/suppliers": "供应商管理",
};

function getPageTitle(pathname: string): string {
  if (pageTitles[pathname]) return pageTitles[pathname];
  if (pathname.startsWith("/inquiries/") && pathname.endsWith("/compare")) return "报价对比";
  if (pathname.startsWith("/inquiries/")) return "询价详情";
  if (pathname.startsWith("/orders/")) return "订单详情";
  return "采购比价系统";
}

export default function Layout() {
  const location = useLocation();
  const pageTitle = getPageTitle(location.pathname);

  return (
    <div className="flex min-h-screen bg-surface">
      <aside className="fixed left-0 top-0 z-30 flex h-screen w-sidebar flex-col border-r border-border bg-primary">
        <div className="flex h-16 items-center gap-3 px-5">
          <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-accent">
            <ShoppingCart className="h-5 w-5 text-white" strokeWidth={1.5} />
          </div>
          <span className="font-title text-lg font-semibold text-white">
            采购比价系统
          </span>
        </div>

        <nav className="flex-1 overflow-y-auto px-3 py-2 scrollbar-thin">
          {navItems.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.to === "/"}
              className={({ isActive }) =>
                `group flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm font-medium transition-all duration-200 ${
                  isActive
                    ? "bg-white/10 text-accent"
                    : "text-white/70 hover:bg-white/5 hover:text-white"
                }`
              }
            >
              {({ isActive }) => (
                <>
                  <item.icon
                    className="h-5 w-5 flex-shrink-0"
                    strokeWidth={1.5}
                  />
                  <span className="flex-1">{item.label}</span>
                  {isActive && (
                    <ChevronRight className="h-4 w-4 text-accent" strokeWidth={1.5} />
                  )}
                </>
              )}
            </NavLink>
          ))}
        </nav>

        <div className="border-t border-white/10 px-5 py-4">
          <div className="flex items-center gap-3">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-white/10 text-xs font-medium text-white">
              管
            </div>
            <div className="flex-1 truncate">
              <p className="text-sm font-medium text-white">管理员</p>
              <p className="text-xs text-white/50">admin@company.com</p>
            </div>
          </div>
        </div>
      </aside>

      <main className="ml-sidebar flex min-h-screen flex-1 flex-col">
        <header className="sticky top-0 z-20 flex h-16 items-center justify-between border-b border-border bg-white/80 px-6 backdrop-blur-sm">
          <div className="flex items-center gap-2">
            <h1 className="page-title text-xl">{pageTitle}</h1>
          </div>
          <div className="flex items-center gap-4">
            <div className="flex h-8 w-8 items-center justify-center rounded-full bg-accent/10 text-xs font-medium text-accent">
              管
            </div>
          </div>
        </header>

        <div className="flex-1 p-6">
          <Outlet />
        </div>
      </main>
    </div>
  );
}
