import { useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { FileText, Clock, ShoppingCart, TrendingUp, Plus, ArrowRight } from "lucide-react";
import { useAppStore } from "@/stores/appStore";
import type { Inquiry, Order } from "@/utils/api";

const statusMap: Record<Inquiry["status"], { label: string; className: string }> = {
  draft: { label: "草稿", className: "badge-draft" },
  sent: { label: "已发送", className: "badge-sent" },
  quoting: { label: "报价中", className: "badge-quoting" },
  completed: { label: "已完成", className: "badge-completed" },
};

const orderStatusMap: Record<Order["status"], { label: string; className: string }> = {
  draft: { label: "草稿", className: "badge-draft" },
  approved: { label: "已审批", className: "badge-approved" },
  sent: { label: "已发送", className: "badge-sent" },
};

export default function Dashboard() {
  const navigate = useNavigate();
  const { inquiries, orders, fetchInquiries, fetchOrders, fetchSuppliers } = useAppStore();

  useEffect(() => {
    fetchInquiries();
    fetchOrders();
    fetchSuppliers();
  }, [fetchInquiries, fetchOrders, fetchSuppliers]);

  const activeInquiries = inquiries.filter((i) => i.status === "sent" || i.status === "quoting").length;
  const pendingQuotes = inquiries.filter((i) => i.status === "sent").length;
  const pendingOrders = orders.filter((o) => o.status === "draft").length;
  const closedInquiries = inquiries.filter((i) => i.status === "completed").length;
  const totalQuoted = inquiries.filter((i) => i.status === "quoting" || i.status === "completed").length;
  const winRate = totalQuoted > 0 ? Math.round((closedInquiries / totalQuoted) * 100) : 0;

  const recentInquiries = [...inquiries]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 5);

  const recentOrders = [...orders]
    .sort((a, b) => new Date(b.created_at).getTime() - new Date(a.created_at).getTime())
    .slice(0, 3);

  const stats = [
    { label: "活跃询价数", value: activeInquiries, icon: FileText, color: "bg-blue-500" },
    { label: "待报价数", value: pendingQuotes, icon: Clock, color: "bg-amber-500" },
    { label: "待审批订单", value: pendingOrders, icon: ShoppingCart, color: "bg-emerald-500" },
    { label: "本月中标率", value: `${winRate}%`, icon: TrendingUp, color: "bg-purple-500" },
  ];

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString("zh-CN", { month: "2-digit", day: "2-digit" });
  }

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card flex items-center gap-4">
            <div className={`flex h-12 w-12 flex-shrink-0 items-center justify-center rounded-xl ${stat.color} text-white`}>
              <stat.icon className="h-6 w-6" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-sm text-text-secondary">{stat.label}</p>
              <p className="font-title text-2xl font-semibold text-text-primary">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-6 lg:grid-cols-3">
        <div className="lg:col-span-2 card-flat">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="section-title">最近询价</h2>
            <Link to="/inquiries" className="text-sm text-accent hover:text-accent-dark transition-colors">
              查看全部 →
            </Link>
          </div>
          {recentInquiries.length === 0 ? (
            <div className="flex h-32 items-center justify-center text-text-muted text-sm">暂无询价记录</div>
          ) : (
            <div className="overflow-x-auto">
              <table>
                <thead>
                  <tr>
                    <th>标题</th>
                    <th>状态</th>
                    <th>创建日期</th>
                    <th>报价进度</th>
                  </tr>
                </thead>
                <tbody>
                  {recentInquiries.map((inquiry) => {
                    const s = statusMap[inquiry.status];
                    const progress = inquiry.item_count > 0
                      ? Math.round((inquiry.quote_count / inquiry.item_count) * 100)
                      : 0;
                    return (
                      <tr
                        key={inquiry.id}
                        className="cursor-pointer"
                        onClick={() => navigate(`/inquiries/${inquiry.id}`)}
                      >
                        <td className="font-medium text-text-primary">{inquiry.title}</td>
                        <td><span className={s.className}>{s.label}</span></td>
                        <td className="text-text-secondary">{formatDate(inquiry.created_at)}</td>
                        <td>
                          <div className="flex items-center gap-2">
                            <div className="h-2 w-20 overflow-hidden rounded-full bg-slate-100">
                              <div
                                className="h-full rounded-full bg-accent transition-all"
                                style={{ width: `${progress}%` }}
                              />
                            </div>
                            <span className="text-xs text-text-muted">{inquiry.quote_count}/{inquiry.item_count}</span>
                          </div>
                        </td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
        </div>

        <div className="card-flat">
          <div className="mb-4 flex items-center justify-between">
            <h2 className="section-title">最近订单</h2>
            <Link to="/orders" className="text-sm text-accent hover:text-accent-dark transition-colors">
              查看全部 →
            </Link>
          </div>
          {recentOrders.length === 0 ? (
            <div className="flex h-32 items-center justify-center text-text-muted text-sm">暂无订单记录</div>
          ) : (
            <div className="space-y-3">
              {recentOrders.map((order) => {
                const s = orderStatusMap[order.status];
                return (
                  <div
                    key={order.id}
                    className="rounded-lg border border-border p-3 transition-shadow hover:shadow-sm cursor-pointer"
                    onClick={() => navigate(`/orders/${order.id}`)}
                  >
                    <div className="flex items-start justify-between">
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-medium text-text-primary">{order.inquiry_title}</p>
                      </div>
                      <span className={s.className}>{s.label}</span>
                    </div>
                    <div className="mt-2 flex items-center justify-between">
                      <span className="font-mono text-xs text-text-secondary">
                        {order.id.slice(0, 8).toUpperCase()}
                      </span>
                      <span className="text-xs text-text-muted">{formatDate(order.created_at)}</span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      <div className="card-flat">
        <h2 className="section-title mb-4">快捷操作</h2>
        <div className="flex flex-wrap gap-3">
          <button className="btn-primary" onClick={() => navigate("/inquiries/new")}>
            <Plus className="h-4 w-4" strokeWidth={1.5} />
            新建询价
          </button>
          <button className="btn-secondary" onClick={() => navigate("/orders")}>
            <ArrowRight className="h-4 w-4" strokeWidth={1.5} />
            查看订单
          </button>
        </div>
      </div>
    </div>
  );
}
