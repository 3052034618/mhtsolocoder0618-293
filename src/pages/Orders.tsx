import { useEffect, useState } from "react";
import { Link } from "react-router-dom";
import { useAppStore } from "@/stores/appStore";
import type { Order } from "@/utils/api";
import { Eye, Loader2, ShoppingCart, FileText } from "lucide-react";

const statusTabs = [
  { label: "全部", value: "" },
  { label: "草稿", value: "draft" },
  { label: "已审批", value: "approved" },
  { label: "已发送", value: "sent" },
] as const;

function statusBadge(status: Order["status"]) {
  const map: Record<string, string> = {
    draft: "badge-default",
    approved: "badge-success",
    sent: "badge-info",
  };
  const labelMap: Record<string, string> = {
    draft: "草稿",
    approved: "已审批",
    sent: "已发送",
  };
  return <span className={map[status] ?? "badge-default"}>{labelMap[status] ?? status}</span>;
}

export default function Orders() {
  const { orders, ordersLoading, ordersError, fetchOrders } = useAppStore();
  const [activeTab, setActiveTab] = useState("");

  useEffect(() => {
    const params: Record<string, string> = {};
    if (activeTab) params.status = activeTab;
    fetchOrders(params);
  }, [activeTab, fetchOrders]);

  return (
    <div className="space-y-6">
      <div className="flex items-center gap-2 rounded-xl border border-border bg-white p-1.5">
        {statusTabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`rounded-lg px-4 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === tab.value
                ? "bg-primary text-white shadow-sm"
                : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {ordersError && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {ordersError}
        </div>
      )}

      <div className="card-flat overflow-hidden">
        {ordersLoading ? (
          <div className="flex h-48 items-center justify-center">
            <Loader2 className="h-6 w-6 animate-spin text-accent" />
          </div>
        ) : orders.length === 0 ? (
          <div className="flex h-48 flex-col items-center justify-center gap-2 text-text-secondary">
            <ShoppingCart className="h-10 w-10 text-text-muted" />
            <p className="text-sm">暂无订单数据</p>
          </div>
        ) : (
          <div className="overflow-x-auto scrollbar-thin">
            <table>
              <thead>
                <tr>
                  <th>订单编号</th>
                  <th>关联询价</th>
                  <th>状态</th>
                  <th>创建时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {orders.map((order: Order) => (
                  <tr key={order.id}>
                    <td className="font-medium text-text-primary">
                      <Link
                        to={`/orders/${order.id}`}
                        className="text-primary-600 hover:text-accent hover:underline"
                      >
                        {order.id.slice(0, 8).toUpperCase()}
                      </Link>
                    </td>
                    <td>
                      <Link
                        to={`/inquiries/${order.inquiry_id}`}
                        className="flex items-center gap-1 text-text-secondary hover:text-accent"
                      >
                        <FileText className="h-3.5 w-3.5" strokeWidth={1.5} />
                        {order.inquiry_title}
                      </Link>
                    </td>
                    <td>{statusBadge(order.status)}</td>
                    <td className="text-text-secondary">
                      {new Date(order.created_at).toLocaleDateString("zh-CN", {
                        year: "numeric",
                        month: "2-digit",
                        day: "2-digit",
                      })}
                    </td>
                    <td>
                      <Link
                        to={`/orders/${order.id}`}
                        className="inline-flex items-center gap-1 rounded-lg px-2.5 py-1 text-xs font-medium text-accent transition-colors hover:bg-accent-50"
                      >
                        <Eye className="h-3.5 w-3.5" strokeWidth={1.5} />
                        查看
                      </Link>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
