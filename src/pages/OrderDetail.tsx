import { useEffect, useState } from "react";
import { useParams, Link } from "react-router-dom";
import { useAppStore } from "@/stores/appStore";
import * as api from "@/utils/api";
import type { OrderItem } from "@/utils/api";
import {
  Loader2,
  CheckCircle2,
  XCircle,
  Clock,
  FileText,
  Send,
  ShoppingCart,
  Package,
} from "lucide-react";

function statusLabel(status: string) {
  const map: Record<string, string> = {
    draft: "草稿",
    approved: "已审批",
    sent: "已发送",
  };
  return map[status] ?? status;
}

function statusBadgeClass(status: string) {
  const map: Record<string, string> = {
    draft: "badge-default",
    approved: "badge-success",
    sent: "badge-info",
  };
  return map[status] ?? "badge-default";
}

interface TimelineStep {
  label: string;
  time: string | null;
  active: boolean;
}

function buildTimeline(order: any): TimelineStep[] {
  const steps: TimelineStep[] = [
    { label: "创建", time: order.created_at, active: true },
    { label: "待审批", time: order.created_at, active: ["draft", "approved", "sent"].includes(order.status) },
    { label: "已审批", time: order.approved_at, active: ["approved", "sent"].includes(order.status) },
    { label: "已发送", time: order.sent_at, active: order.status === "sent" },
  ];
  return steps;
}

export default function OrderDetail() {
  const { id } = useParams<{ id: string }>();
  const { selectedOrder, selectedOrderLoading, fetchOrder } = useAppStore();

  const [comment, setComment] = useState("");
  const [actionLoading, setActionLoading] = useState(false);
  const [sendLoading, setSendLoading] = useState(false);

  useEffect(() => {
    if (id) fetchOrder(id);
  }, [id, fetchOrder]);

  async function handleApprove(action: "approve" | "reject") {
    if (!id) return;
    setActionLoading(true);
    try {
      await api.approveOrder(id, action, comment || undefined);
      await fetchOrder(id);
    } catch {
      alert(action === "approve" ? "审批操作失败" : "驳回操作失败");
    } finally {
      setActionLoading(false);
      setComment("");
    }
  }

  async function handleSend() {
    if (!id) return;
    if (!confirm("确认将此订单正式发送给供应商？")) return;
    setSendLoading(true);
    try {
      await api.sendOrder(id);
      await fetchOrder(id);
    } catch {
      alert("发送订单失败");
    } finally {
      setSendLoading(false);
    }
  }

  if (selectedOrderLoading || !selectedOrder) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  const orderDetail = selectedOrder;
  const order = orderDetail.order;
  const orderItems = orderDetail.items;
  const timeline = buildTimeline(order);
  const showApproval = order.status === "draft";
  const showSend = order.status === "approved";
  const showSentInfo = order.status === "sent";
  const totalAmount = orderItems.reduce((sum: number, item: OrderItem) => sum + item.total_price, 0);

  return (
    <div className="flex gap-6">
      <div className="min-w-0 flex-1 space-y-6">
        <div className="card flex flex-wrap items-center gap-6">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary/5">
              <ShoppingCart className="h-5 w-5 text-primary" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-xs text-text-secondary">订单编号</p>
              <p className="font-mono text-sm font-semibold">{order.id.slice(0, 8).toUpperCase()}</p>
            </div>
          </div>

          <div className="h-8 w-px bg-border" />

          <div>
            <p className="text-xs text-text-secondary">状态</p>
            <span className={statusBadgeClass(order.status)}>{statusLabel(order.status)}</span>
          </div>

          <div className="h-8 w-px bg-border" />

          <div>
            <p className="text-xs text-text-secondary">创建时间</p>
            <p className="text-sm font-medium">
              {new Date(order.created_at).toLocaleString("zh-CN")}
            </p>
          </div>

          <div className="h-8 w-px bg-border" />

          <Link
            to={`/inquiries/${order.inquiry_id}`}
            className="flex items-center gap-1.5 text-sm text-accent hover:text-accent-dark"
          >
            <FileText className="h-4 w-4" strokeWidth={1.5} />
            查看关联询价
          </Link>
        </div>

        <div className="card-flat overflow-hidden">
          <h2 className="section-title px-6 pt-5 pb-3">订单物料</h2>
          <div className="overflow-x-auto scrollbar-thin">
            <table>
              <thead>
                <tr>
                  <th>物料名称</th>
                  <th>规格</th>
                  <th>数量</th>
                  <th>单位</th>
                  <th>供应商</th>
                  <th>单价</th>
                  <th>总价</th>
                </tr>
              </thead>
              <tbody>
                {orderItems.map((item: OrderItem) => (
                  <tr key={item.id}>
                    <td className="font-medium text-text-primary">{item.item_name}</td>
                    <td className="text-text-secondary">{item.item_spec || "-"}</td>
                    <td>{item.quantity}</td>
                    <td className="text-text-secondary">{item.item_unit || "-"}</td>
                    <td className="text-text-secondary">{item.supplier_name}</td>
                    <td className="font-mono">¥{item.unit_price.toFixed(2)}</td>
                    <td className="font-mono font-medium">¥{item.total_price.toFixed(2)}</td>
                  </tr>
                ))}
              </tbody>
              <tfoot>
                <tr className="bg-surface-hover">
                  <td colSpan={6} className="text-right font-title text-sm font-semibold">
                    合计总金额
                  </td>
                  <td className="font-mono text-base font-bold text-accent">
                    ¥{totalAmount.toLocaleString("zh-CN", { minimumFractionDigits: 2 })}
                  </td>
                </tr>
              </tfoot>
            </table>
          </div>
        </div>

        <div className="card">
          <h3 className="section-title mb-4">订单进度</h3>
          <div className="flex items-center">
            {timeline.map((step, idx) => (
              <div key={step.label} className="flex items-center">
                <div className="flex flex-col items-center">
                  <div
                    className={`flex h-8 w-8 items-center justify-center rounded-full border-2 ${
                      step.active
                        ? "border-accent bg-accent text-white"
                        : "border-border bg-white text-text-muted"
                    }`}
                  >
                    {step.active ? (
                      <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                    ) : (
                      <Clock className="h-4 w-4" strokeWidth={1.5} />
                    )}
                  </div>
                  <p
                    className={`mt-1.5 text-xs font-medium ${
                      step.active ? "text-text-primary" : "text-text-muted"
                    }`}
                  >
                    {step.label}
                  </p>
                  {step.time && (
                    <p className="text-[10px] text-text-muted">
                      {new Date(step.time).toLocaleDateString("zh-CN")}
                    </p>
                  )}
                </div>
                {idx < timeline.length - 1 && (
                  <div
                    className={`mx-2 h-0.5 w-16 ${
                      step.active && timeline[idx + 1].active
                        ? "bg-accent"
                        : "bg-border"
                    }`}
                  />
                )}
              </div>
            ))}
          </div>
        </div>
      </div>

      {showApproval && (
        <div className="w-80 flex-shrink-0 space-y-6">
          <div className="card space-y-4">
            <h3 className="section-title">审批操作</h3>

            <div>
              <label className="label-text">审批意见（可选）</label>
              <textarea
                className="input-field h-24 resize-none"
                placeholder="请输入审批意见..."
                value={comment}
                onChange={(e) => setComment(e.target.value)}
              />
            </div>

            <div className="flex gap-3">
              <button
                onClick={() => handleApprove("approve")}
                disabled={actionLoading}
                className="btn-primary flex-1"
              >
                {actionLoading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  <CheckCircle2 className="h-4 w-4" strokeWidth={1.5} />
                )}
                审批通过
              </button>
              <button
                onClick={() => handleApprove("reject")}
                disabled={actionLoading}
                className="btn-danger flex-1"
              >
                <XCircle className="h-4 w-4" strokeWidth={1.5} />
                驳回
              </button>
            </div>
          </div>

          <div className="card space-y-3">
            <h3 className="text-sm font-semibold text-text-primary">订单摘要</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-text-secondary">物料项数</span>
                <span className="font-medium">{orderItems.length}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="text-text-secondary">合计金额</span>
                <span className="font-mono font-bold text-accent">
                  ¥{totalAmount.toLocaleString("zh-CN", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSend && (
        <div className="w-80 flex-shrink-0 space-y-6">
          <div className="card space-y-4">
            <h3 className="section-title">发送订单</h3>
            <p className="text-sm text-text-secondary">
              订单已通过审批，可正式发送给供应商。发送后订单状态将变为「已发送」。
            </p>
            <button
              onClick={handleSend}
              disabled={sendLoading}
              className="btn-primary w-full"
            >
              {sendLoading ? (
                <Loader2 className="h-4 w-4 animate-spin" />
              ) : (
                <Send className="h-4 w-4" strokeWidth={1.5} />
              )}
              正式发送订单
            </button>
          </div>

          <div className="card space-y-3">
            <h3 className="text-sm font-semibold text-text-primary">订单摘要</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-text-secondary">物料项数</span>
                <span className="font-medium">{orderItems.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">审批人</span>
                <span className="font-medium">{order.approved_by || "-"}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="text-text-secondary">合计金额</span>
                <span className="font-mono font-bold text-accent">
                  ¥{totalAmount.toLocaleString("zh-CN", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}

      {showSentInfo && (
        <div className="w-80 flex-shrink-0 space-y-6">
          <div className="card space-y-4">
            <div className="flex items-center gap-3">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-emerald-50">
                <Package className="h-5 w-5 text-emerald-600" />
              </div>
              <div>
                <p className="font-medium text-text-primary">订单已发送</p>
                <p className="text-xs text-text-muted">
                  {order.sent_at ? new Date(order.sent_at).toLocaleString("zh-CN") : ""}
                </p>
              </div>
            </div>
            <p className="text-sm text-text-secondary">
              订单已正式发送给供应商，等待供应商确认与发货。
            </p>
          </div>

          <div className="card space-y-3">
            <h3 className="text-sm font-semibold text-text-primary">订单摘要</h3>
            <div className="space-y-2 text-sm">
              <div className="flex justify-between">
                <span className="text-text-secondary">物料项数</span>
                <span className="font-medium">{orderItems.length}</span>
              </div>
              <div className="flex justify-between">
                <span className="text-text-secondary">审批人</span>
                <span className="font-medium">{order.approved_by || "-"}</span>
              </div>
              <div className="flex justify-between border-t border-border pt-2">
                <span className="text-text-secondary">合计金额</span>
                <span className="font-mono font-bold text-accent">
                  ¥{totalAmount.toLocaleString("zh-CN", { minimumFractionDigits: 2 })}
                </span>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
