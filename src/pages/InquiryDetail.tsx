import { useEffect, useState } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import {
  Calendar,
  Clock,
  Send,
  BarChart3,
  ShoppingCart,
  ChevronDown,
  ChevronUp,
  Loader2,
  AlertCircle,
  Copy,
  Check,
  ExternalLink,
  Mail,
} from "lucide-react";
import * as api from "@/utils/api";
import type { InquiryDetail as InquiryDetailType, QuoteWithItems, QuoteItemData, InquirySupplier } from "@/utils/api";

const statusMap: Record<string, { label: string; className: string }> = {
  draft: { label: "草稿", className: "badge-draft" },
  sent: { label: "已发送", className: "badge-sent" },
  quoting: { label: "报价中", className: "badge-quoting" },
  completed: { label: "已完成", className: "badge-completed" },
};

type TabKey = "items" | "quotes" | "actions";

export default function InquiryDetail() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const [data, setData] = useState<InquiryDetailType | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [activeTab, setActiveTab] = useState<TabKey>("items");
  const [expandedQuote, setExpandedQuote] = useState<string | null>(null);
  const [sending, setSending] = useState(false);
  const [generating, setGenerating] = useState(false);
  const [copiedToken, setCopiedToken] = useState<string | null>(null);

  function getQuoteUrl(token: string) {
    return `${window.location.origin}/quote/${token}`;
  }

  function copyQuoteLink(token: string) {
    navigator.clipboard.writeText(getQuoteUrl(token));
    setCopiedToken(token);
    setTimeout(() => setCopiedToken(null), 2000);
  }

  useEffect(() => {
    if (!id) return;
    setLoading(true);
    api.getInquiry(id)
      .then((data) => setData(data))
      .catch((e) => setError(e instanceof Error ? e.message : "加载失败"))
      .finally(() => setLoading(false));
  }, [id]);

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" strokeWidth={1.5} />
      </div>
    );
  }

  if (error || !data) {
    return (
      <div className="card-flat flex flex-col items-center justify-center gap-3 py-16">
        <AlertCircle className="h-12 w-12 text-danger" strokeWidth={1.5} />
        <p className="text-text-secondary">{error || "未找到该询价"}</p>
        <button onClick={() => navigate("/inquiries")} className="btn-secondary btn-sm">
          返回列表
        </button>
      </div>
    );
  }

  const inquiry = data.inquiry;
  const items = data.items;
  const suppliers = data.suppliers;
  const quotes = data.quotes;
  const s = statusMap[inquiry.status];
  const hasQuotes = suppliers.some((s) => s.has_quoted);

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  }

  async function handleSend() {
    if (!id) return;
    setSending(true);
    try {
      await api.sendInquiry(id);
      const updated = await api.getInquiry(id);
      setData(updated);
    } catch (e) {
      alert(e instanceof Error ? e.message : "发送失败");
    } finally {
      setSending(false);
    }
  }

  async function handleGenerateOrder(supplierId: string) {
    if (!id) return;
    setGenerating(true);
    try {
      const order = await api.generateOrder({
        inquiryId: id,
        selections: items.map((item) => ({ inquiryItemId: item.id, supplierId })),
      });
      navigate(`/orders/${order.id}`);
    } catch (e) {
      alert(e instanceof Error ? e.message : "生成订单失败");
    } finally {
      setGenerating(false);
    }
  }

  const tabs: { key: TabKey; label: string }[] = [
    { key: "items", label: "物料清单" },
    { key: "quotes", label: "供应商与报价" },
    { key: "actions", label: "操作" },
  ];

  return (
    <div className="space-y-6">
      <div className="card-flat">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <div className="flex items-center gap-3">
              <h2 className="font-title text-xl font-semibold text-text-primary">{inquiry.title}</h2>
              <span className={s.className}>{s.label}</span>
            </div>
            <div className="mt-2 flex flex-wrap items-center gap-4 text-sm text-text-secondary">
              <span className="flex items-center gap-1.5">
                <Calendar className="h-4 w-4" strokeWidth={1.5} />
                截止：{formatDate(inquiry.deadline)}
              </span>
              <span className="flex items-center gap-1.5">
                <Clock className="h-4 w-4" strokeWidth={1.5} />
                创建：{formatDate(inquiry.created_at)}
              </span>
            </div>
          </div>
          <button onClick={() => navigate("/inquiries")} className="btn-ghost btn-sm self-start">
            返回列表
          </button>
        </div>
      </div>

      <div className="flex gap-1 rounded-lg border border-border bg-white p-1">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setActiveTab(tab.key)}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === tab.key
                ? "bg-primary text-white shadow-sm"
                : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {activeTab === "items" && (
        <div className="card-flat overflow-x-auto p-0">
          <table>
            <thead>
              <tr>
                <th>物料名称</th>
                <th>规格</th>
                <th>数量</th>
                <th>单位</th>
              </tr>
            </thead>
            <tbody>
              {items.map((item) => (
                <tr key={item.id}>
                  <td className="font-medium text-text-primary">{item.name}</td>
                  <td className="text-text-secondary">{item.spec || "-"}</td>
                  <td className="text-text-primary">{item.quantity}</td>
                  <td className="text-text-secondary">{item.unit}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === "quotes" && (
        <div className="space-y-3">
          {suppliers.length === 0 ? (
            <div className="card-flat flex h-32 items-center justify-center text-text-muted text-sm">
              暂无供应商，请先编辑添加
            </div>
          ) : (
            suppliers.map((supplier: InquirySupplier) => {
              const isExpanded = expandedQuote === supplier.id;
              const quote = quotes.find((q) => q.supplier_id === supplier.supplier_id);
              const hasQuoted = supplier.has_quoted > 0 || !!quote;
              return (
                <div key={supplier.id} className="card-flat overflow-hidden p-0">
                  <button
                    onClick={() => setExpandedQuote(isExpanded ? null : supplier.id)}
                    className="flex w-full items-center justify-between p-4 text-left transition-colors hover:bg-surface-hover"
                  >
                    <div className="flex items-center gap-4">
                      <span className="font-medium text-text-primary">{supplier.supplier_name}</span>
                      {hasQuoted ? (
                        <span className="badge-completed">已报价</span>
                      ) : (
                        <span className="badge-draft">待报价</span>
                      )}
                    </div>
                    <div className="flex items-center gap-3">
                      {supplier.email_sent ? (
                        <span className="text-xs text-emerald-600 flex items-center gap-1">
                          <Check className="h-3 w-3" />
                          已发送邀请
                        </span>
                      ) : (
                        <span className="text-xs text-text-muted flex items-center gap-1">
                          <Mail className="h-3 w-3" />
                          未发送
                        </span>
                      )}
                      {supplier.sent_at && (
                        <span className="text-xs text-text-muted">
                          {formatDate(supplier.sent_at)}
                        </span>
                      )}
                      {isExpanded ? (
                        <ChevronUp className="h-4 w-4 text-text-muted" strokeWidth={1.5} />
                      ) : (
                        <ChevronDown className="h-4 w-4 text-text-muted" strokeWidth={1.5} />
                      )}
                    </div>
                  </button>
                  {isExpanded && (
                    <div className="border-t border-border px-4 pb-4">
                      <div className="mt-3 space-y-2">
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-text-muted w-20">联系人：</span>
                          <span className="text-text-primary">{supplier.contact || "-"}</span>
                        </div>
                        <div className="flex items-center gap-2 text-sm">
                          <span className="text-text-muted w-20">邮箱：</span>
                          <span className="text-text-primary font-mono">{supplier.email}</span>
                        </div>
                        {supplier.quote_token && (
                          <div className="flex items-center gap-2 text-sm">
                            <span className="text-text-muted w-20">报价链接：</span>
                            <div className="flex flex-1 items-center gap-2">
                              <span className="flex-1 truncate rounded-md bg-surface-hover px-3 py-1.5 font-mono text-xs text-text-secondary">
                                {getQuoteUrl(supplier.quote_token)}
                              </span>
                              <button
                                onClick={(e) => {
                                  e.stopPropagation();
                                  copyQuoteLink(supplier.quote_token);
                                }}
                                className="btn-secondary btn-sm flex items-center gap-1"
                              >
                                {copiedToken === supplier.quote_token ? (
                                  <Check className="h-3.5 w-3.5" />
                                ) : (
                                  <Copy className="h-3.5 w-3.5" />
                                )}
                                复制
                              </button>
                              <a
                                href={getQuoteUrl(supplier.quote_token)}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="btn-ghost btn-sm flex items-center gap-1"
                              >
                                <ExternalLink className="h-3.5 w-3.5" />
                                打开
                              </a>
                            </div>
                          </div>
                        )}
                      </div>

                      {quote && quote.items.length > 0 && (
                        <div className="mt-4">
                          <h4 className="mb-2 text-sm font-medium text-text-primary">报价明细</h4>
                          <div className="overflow-x-auto rounded-lg border border-border">
                            <table>
                              <thead>
                                <tr>
                                  <th>物料</th>
                                  <th>单价</th>
                                  <th>交期(天)</th>
                                  <th>最小起订量</th>
                                </tr>
                              </thead>
                              <tbody>
                                {quote.items.map((qi: QuoteItemData) => {
                                  const matchItem = items.find((i) => i.id === qi.inquiry_item_id);
                                  return (
                                    <tr key={qi.id}>
                                      <td className="text-text-primary">{matchItem?.name || "-"}</td>
                                      <td className="font-mono text-text-primary">¥{qi.unit_price.toLocaleString()}</td>
                                      <td className="text-text-secondary">{qi.lead_time ?? "-"}</td>
                                      <td className="text-text-secondary">{qi.moq ?? "-"}</td>
                                    </tr>
                                  );
                                })}
                              </tbody>
                            </table>
                          </div>
                          {quote.remarks && (
                            <p className="mt-2 text-sm text-text-secondary">备注：{quote.remarks}</p>
                          )}
                        </div>
                      )}
                    </div>
                  )}
                </div>
              );
            })
          )}
        </div>
      )}

      {activeTab === "actions" && (
        <div className="card-flat space-y-4">
          <h3 className="section-title">可用操作</h3>
          {inquiry.status === "draft" && (
            <div className="flex items-center gap-4 rounded-lg border border-blue-100 bg-blue-50/50 p-4">
              <Send className="h-5 w-5 text-blue-600" strokeWidth={1.5} />
              <div className="flex-1">
                <p className="font-medium text-text-primary">发送询价</p>
                <p className="text-sm text-text-secondary">将询价发送给已选供应商，等待报价</p>
              </div>
              <button onClick={handleSend} disabled={sending} className="btn-primary">
                {sending ? "发送中..." : "发送询价"}
              </button>
            </div>
          )}
          {hasQuotes && (
            <div className="flex items-center gap-4 rounded-lg border border-amber-100 bg-amber-50/50 p-4">
              <BarChart3 className="h-5 w-5 text-amber-600" strokeWidth={1.5} />
              <div className="flex-1">
                <p className="font-medium text-text-primary">查看报价对比</p>
                <p className="text-sm text-text-secondary">对比各供应商的报价详情</p>
              </div>
              <Link to={`/inquiries/${id}/compare`} className="btn-secondary">
                查看对比
              </Link>
            </div>
          )}
          {inquiry.status === "completed" && hasQuotes && (
            <div className="flex items-center gap-4 rounded-lg border border-emerald-100 bg-emerald-50/50 p-4">
              <ShoppingCart className="h-5 w-5 text-emerald-600" strokeWidth={1.5} />
              <div className="flex-1">
                <p className="font-medium text-text-primary">生成采购订单</p>
                <p className="text-sm text-text-secondary">选择供应商生成采购订单</p>
              </div>
              <div className="flex gap-2">
                {quotes.map((q) => (
                  <button
                    key={q.supplier_id}
                    onClick={() => handleGenerateOrder(q.supplier_id)}
                    disabled={generating}
                    className="btn-primary btn-sm"
                  >
                    {q.supplier_name}
                  </button>
                ))}
              </div>
            </div>
          )}
          {inquiry.status !== "draft" && !hasQuotes && (
            <div className="flex items-center gap-4 rounded-lg border border-border bg-slate-50 p-4">
              <AlertCircle className="h-5 w-5 text-text-muted" strokeWidth={1.5} />
              <p className="text-sm text-text-secondary">暂无可执行的操作，等待供应商报价</p>
            </div>
          )}
        </div>
      )}
    </div>
  );
}
