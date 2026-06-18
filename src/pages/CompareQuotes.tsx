import { useEffect, useState, useMemo } from "react";
import { useParams, useNavigate, Link } from "react-router-dom";
import { useAppStore } from "@/stores/appStore";
import * as api from "@/utils/api";
import type { CompareItem } from "@/utils/api";
import {
  Users,
  FileCheck,
  ArrowDownRight,
  Package,
  Zap,
  ShoppingCart,
  Trophy,
  Loader2,
  AlertCircle,
} from "lucide-react";

interface ItemSelection {
  itemId: string;
  supplierId: string;
}

export default function CompareQuotes() {
  const { id: inquiryId } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { compareResult, compareLoading, fetchCompare } = useAppStore();

  const [selections, setSelections] = useState<ItemSelection[]>([]);
  const [generating, setGenerating] = useState(false);

  useEffect(() => {
    if (inquiryId) {
      fetchCompare(inquiryId);
    }
  }, [inquiryId, fetchCompare]);

  const comparison = useMemo(() => compareResult?.comparison ?? [], [compareResult]);

  const allSuppliers = useMemo(() => {
    const map = new Map<string, string>();
    for (const item of comparison) {
      for (const q of item.quotes) {
        if (!map.has(q.supplierId)) map.set(q.supplierId, q.supplierName);
      }
    }
    return Array.from(map.entries()).map(([id, name]) => ({ supplierId: id, supplierName: name }));
  }, [comparison]);

  useEffect(() => {
    if (comparison.length > 0 && selections.length === 0) {
      setSelections(comparison.map((c) => ({ itemId: c.inquiryItem.id, supplierId: "" })));
    }
  }, [comparison, selections.length]);

  const lowestTotal = useMemo(() => {
    if (comparison.length === 0) return null;
    return comparison.reduce((sum, c) => {
      const lowest = c.quotes.find((q) => q.isLowest);
      return sum + (lowest ? lowest.unitPrice * c.inquiryItem.quantity : 0);
    }, 0);
  }, [comparison]);

  function handleAutoSelect() {
    setSelections(
      comparison.map((c) => ({
        itemId: c.inquiryItem.id,
        supplierId: c.quotes.find((q) => q.isLowest)?.supplierId ?? "",
      }))
    );
  }

  function handleSelectionChange(itemId: string, supplierId: string) {
    setSelections((prev) =>
      prev.map((s) => (s.itemId === itemId ? { ...s, supplierId } : s))
    );
  }

  async function handleGenerateOrder() {
    if (!inquiryId) return;
    const validSelections = selections.filter((s) => s.supplierId);
    if (validSelections.length === 0) return;

    setGenerating(true);
    try {
      const order = await api.generateOrder({
        inquiryId,
        selections: validSelections.map((s) => ({
          inquiryItemId: s.itemId,
          supplierId: s.supplierId,
        })),
      });
      navigate(`/orders/${order.id}`);
    } catch {
      alert("生成订单失败，请重试");
    } finally {
      setGenerating(false);
    }
  }

  if (compareLoading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (!compareResult || !comparison.length) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-text-secondary">
        <AlertCircle className="h-12 w-12 text-text-muted" />
        <p className="text-lg font-medium">暂无报价数据</p>
        <p className="text-sm">尚未有供应商提交报价，请稍后再查看</p>
        <Link to={`/inquiries/${inquiryId}`} className="btn-secondary mt-2">
          返回询价详情
        </Link>
      </div>
    );
  }

  const stats = [
    {
      label: "供应商数量",
      value: allSuppliers.length,
      icon: Users,
      color: "text-blue-600 bg-blue-50",
    },
    {
      label: "已报价数",
      value: allSuppliers.length,
      icon: FileCheck,
      color: "text-emerald-600 bg-emerald-50",
    },
    {
      label: "最低总价",
      value: lowestTotal !== null ? `¥${lowestTotal.toLocaleString()}` : "—",
      icon: ArrowDownRight,
      color: "text-accent-dark bg-accent-50",
    },
    {
      label: "物料项数",
      value: comparison.length,
      icon: Package,
      color: "text-purple-600 bg-purple-50",
    },
  ];

  return (
    <div className="space-y-6">
      <div className="grid grid-cols-4 gap-4">
        {stats.map((stat) => (
          <div key={stat.label} className="card flex items-center gap-4">
            <div className={`flex h-11 w-11 items-center justify-center rounded-lg ${stat.color}`}>
              <stat.icon className="h-5 w-5" strokeWidth={1.5} />
            </div>
            <div>
              <p className="text-xs text-text-secondary">{stat.label}</p>
              <p className="font-title text-xl font-semibold">{stat.value}</p>
            </div>
          </div>
        ))}
      </div>

      <div className="card-flat overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table>
            <thead>
              <tr>
                <th className="sticky left-0 z-10 bg-white">物料名称</th>
                <th>规格</th>
                <th>需求量</th>
                {allSuppliers.map((s) => (
                  <th key={s.supplierId}>{s.supplierName}</th>
                ))}
              </tr>
            </thead>
            <tbody>
              {comparison.map((compItem: CompareItem) => {
                const { inquiryItem, quotes } = compItem;
                return (
                  <tr key={inquiryItem.id}>
                    <td className="sticky left-0 z-10 bg-white font-medium text-text-primary">
                      {inquiryItem.name}
                    </td>
                    <td className="text-text-secondary">{inquiryItem.spec}</td>
                    <td>
                      {inquiryItem.quantity} {inquiryItem.unit}
                    </td>
                    {allSuppliers.map((s) => {
                      const quote = quotes.find((q) => q.supplierId === s.supplierId);
                      return (
                        <td key={s.supplierId}>
                          {quote ? (
                            <div
                              className={`rounded-lg px-3 py-2 ${
                                quote.isLowest
                                  ? "border-2 border-emerald-500 bg-emerald-50"
                                  : ""
                              }`}
                            >
                              <div
                                className={`flex items-center gap-1 font-semibold ${
                                  quote.isLowest ? "text-emerald-700" : "text-text-primary"
                                }`}
                              >
                                ¥{quote.unitPrice.toFixed(2)}
                                {quote.isLowest && (
                                  <Trophy className="h-3.5 w-3.5 text-emerald-500" />
                                )}
                              </div>
                              <div className="mt-0.5 text-xs text-text-secondary">
                                {quote.leadTime ?? "-"}天交期
                              </div>
                            </div>
                          ) : (
                            <span className="text-text-muted">—</span>
                          )}
                        </td>
                      );
                    })}
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card-flat space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="section-title">选定供应商</h2>
          <button onClick={handleAutoSelect} className="btn-secondary">
            <Zap className="h-4 w-4" strokeWidth={1.5} />
            一键选定最低价
          </button>
        </div>

        <div className="space-y-3">
          {comparison.map((compItem: CompareItem) => {
            const { inquiryItem, quotes } = compItem;
            const sel = selections.find((s) => s.itemId === inquiryItem.id);
            return (
              <div
                key={inquiryItem.id}
                className="flex items-center gap-4 rounded-lg border border-border bg-surface px-4 py-3"
              >
                <div className="min-w-0 flex-1">
                  <p className="text-sm font-medium text-text-primary">{inquiryItem.name}</p>
                  <p className="text-xs text-text-secondary">
                    {inquiryItem.spec} · {inquiryItem.quantity}
                    {inquiryItem.unit}
                  </p>
                </div>
                <select
                  className="select-field w-56"
                  value={sel?.supplierId ?? ""}
                  onChange={(e) => handleSelectionChange(inquiryItem.id, e.target.value)}
                >
                  <option value="">请选择供应商</option>
                  {quotes.map((q) => (
                    <option key={q.supplierId} value={q.supplierId}>
                      {q.supplierName} - ¥{q.unitPrice.toFixed(2)}
                    </option>
                  ))}
                </select>
              </div>
            );
          })}
        </div>

        <div className="flex justify-end border-t border-border pt-4">
          <button
            onClick={handleGenerateOrder}
            disabled={generating || selections.some((s) => !s.supplierId)}
            className="btn-primary btn-lg"
          >
            {generating ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <ShoppingCart className="h-4 w-4" strokeWidth={1.5} />
            )}
            生成采购订单
          </button>
        </div>
      </div>
    </div>
  );
}
