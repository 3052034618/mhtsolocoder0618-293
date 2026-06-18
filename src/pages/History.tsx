import { useState, useCallback } from "react";
import { Search, ChevronDown, ChevronUp, TrendingUp, FileText, Clock } from "lucide-react";
import {
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
  ResponsiveContainer,
} from "recharts";
import * as api from "@/utils/api";
import type { HistorySearchResult } from "@/utils/api";

interface MaterialGroup {
  key: string;
  name: string;
  spec: string;
  quoteCount: number;
  quotes: {
    inquiryTitle: string;
    supplierName: string;
    unitPrice: number;
    leadTime: number;
    quoteTime: string;
  }[];
}

const CHART_COLORS = ["#1B2A4A", "#F59E0B", "#10B981", "#3B82F6", "#EF4444", "#8B5CF6", "#EC4899", "#06B6D4"];

function groupByMaterial(results: HistorySearchResult[]): MaterialGroup[] {
  const map = new Map<string, MaterialGroup>();

  for (const result of results) {
    for (const item of result.items) {
      const key = `${item.name}|||${item.spec}`;
      if (!map.has(key)) {
        map.set(key, { key, name: item.name, spec: item.spec, quoteCount: 0, quotes: [] });
      }
      const group = map.get(key)!;

      for (const quote of result.quotes) {
        const qi = quote.items.find((q) => q.inquiry_item_id === item.id);
        if (qi) {
          group.quotes.push({
            inquiryTitle: result.inquiryTitle,
            supplierName: quote.supplier_name,
            unitPrice: qi.unit_price,
            leadTime: qi.lead_time,
            quoteTime: quote.submitted_at || "",
          });
          group.quoteCount++;
        }
      }
    }
  }

  return Array.from(map.values());
}

function buildChartData(group: MaterialGroup) {
  const supplierMap = new Map<string, { date: string; price: number }[]>();

  for (const quote of group.quotes) {
    if (!supplierMap.has(quote.supplierName)) {
      supplierMap.set(quote.supplierName, []);
    }
    const date = quote.quoteTime ? quote.quoteTime.slice(0, 10) : "";
    if (date) {
      supplierMap.get(quote.supplierName)!.push({ date, price: quote.unitPrice });
    }
  }

  for (const [, data] of supplierMap) {
    data.sort((a, b) => a.date.localeCompare(b.date));
  }

  const allDates = new Set<string>();
  for (const [, data] of supplierMap) {
    for (const d of data) allDates.add(d.date);
  }
  const dates = Array.from(allDates).sort();

  const chartData = dates.map((date) => {
    const point: Record<string, string | number | undefined> = { date };
    for (const [supplier, data] of supplierMap) {
      const entry = data.find((d) => d.date === date);
      point[supplier] = entry ? entry.price : undefined;
    }
    return point;
  });

  return { chartData, suppliers: Array.from(supplierMap.keys()) };
}

function formatDate(dateStr: string) {
  if (!dateStr) return "-";
  return dateStr.slice(0, 16).replace("T", " ");
}

export default function HistoryPage() {
  const [keyword, setKeyword] = useState("");
  const [results, setResults] = useState<HistorySearchResult[]>([]);
  const [loading, setLoading] = useState(false);
  const [searched, setSearched] = useState(false);
  const [expandedKey, setExpandedKey] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);

  const materialGroups = groupByMaterial(results);

  const handleSearch = useCallback(async () => {
    if (!keyword.trim()) return;
    setLoading(true);
    setError(null);
    setExpandedKey(null);
    try {
      const data = await api.searchHistory(keyword.trim());
      setResults(data);
      setSearched(true);
    } catch (err) {
      setError(err instanceof Error ? err.message : "搜索失败");
    } finally {
      setLoading(false);
    }
  }, [keyword]);

  const handleKeyDown = (e: React.KeyboardEvent) => {
    if (e.key === "Enter") handleSearch();
  };

  const selectedGroup = materialGroups.find((g) => g.key === expandedKey);
  const { chartData, suppliers: chartSuppliers } = selectedGroup
    ? buildChartData(selectedGroup)
    : { chartData: [], suppliers: [] };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex gap-3">
        <div className="relative flex-1">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" />
          <input
            type="text"
            className="input-field pl-10"
            placeholder="输入物料名称搜索历史报价..."
            value={keyword}
            onChange={(e) => setKeyword(e.target.value)}
            onKeyDown={handleKeyDown}
          />
        </div>
        <button className="btn-primary" onClick={handleSearch} disabled={loading}>
          <Search className="h-4 w-4" />
          {loading ? "搜索中..." : "搜索"}
        </button>
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {!searched && !loading && (
        <div className="flex h-64 flex-col items-center justify-center gap-3 text-text-muted">
          <FileText className="h-12 w-12" strokeWidth={1} />
          <p className="text-base">输入物料名称搜索历史报价</p>
        </div>
      )}

      {searched && materialGroups.length === 0 && !loading && (
        <div className="flex h-64 flex-col items-center justify-center gap-3 text-text-muted">
          <FileText className="h-12 w-12" strokeWidth={1} />
          <p className="text-base">未找到相关历史报价记录</p>
        </div>
      )}

      {materialGroups.length > 0 && (
        <div className="flex flex-col gap-6 lg:flex-row">
          <div className="flex-1 space-y-4">
            {materialGroups.map((group) => {
              const isExpanded = expandedKey === group.key;
              const lowestPrice = Math.min(...group.quotes.map((q) => q.unitPrice));

              return (
                <div key={group.key} className="card-flat overflow-hidden border">
                  <button
                    className="flex w-full items-center gap-4 px-6 py-4 text-left transition-colors hover:bg-surface-hover"
                    onClick={() => setExpandedKey(isExpanded ? null : group.key)}
                  >
                    <div className="flex-1">
                      <div className="flex items-center gap-3">
                        <h3 className="font-title text-base font-semibold text-text-primary">
                          {group.name}
                        </h3>
                        <span className="badge bg-accent/10 text-accent-dark">
                          {group.spec}
                        </span>
                      </div>
                      <div className="mt-1 flex items-center gap-4 text-sm text-text-secondary">
                        <span className="flex items-center gap-1">
                          <FileText className="h-3.5 w-3.5" />
                          历史报价 {group.quoteCount} 次
                        </span>
                      </div>
                    </div>
                    {isExpanded ? (
                      <ChevronUp className="h-5 w-5 text-text-muted" />
                    ) : (
                      <ChevronDown className="h-5 w-5 text-text-muted" />
                    )}
                  </button>

                  {isExpanded && (
                    <div className="border-t border-border bg-surface/50 px-6 py-4">
                      <table>
                        <thead>
                          <tr>
                            <th>询价单标题</th>
                            <th>供应商</th>
                            <th>单价(¥)</th>
                            <th>交期(天)</th>
                            <th>报价时间</th>
                          </tr>
                        </thead>
                        <tbody>
                          {group.quotes.map((quote, idx) => (
                            <tr key={idx}>
                              <td>{quote.inquiryTitle}</td>
                              <td>{quote.supplierName}</td>
                              <td>
                                <span
                                  className={
                                    quote.unitPrice === lowestPrice
                                      ? "font-semibold text-success"
                                      : ""
                                  }
                                >
                                  ¥{quote.unitPrice.toFixed(2)}
                                </span>
                                {quote.unitPrice === lowestPrice && (
                                  <span className="ml-2 text-xs text-success">最低</span>
                                )}
                              </td>
                              <td>{quote.leadTime}</td>
                              <td>{formatDate(quote.quoteTime)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                  )}
                </div>
              );
            })}
          </div>

          <div className="w-full lg:w-[420px]">
            <div className="card-flat sticky top-20">
              <div className="mb-4 flex items-center gap-2">
                <TrendingUp className="h-5 w-5 text-accent" />
                <h3 className="font-title text-base font-semibold text-text-primary">
                  价格趋势
                </h3>
              </div>

              {selectedGroup && chartData.length > 0 ? (
                <ResponsiveContainer width="100%" height={300}>
                  <LineChart data={chartData}>
                    <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" />
                    <XAxis
                      dataKey="date"
                      tick={{ fontSize: 11, fill: "#64748B" }}
                      tickFormatter={(v: string) => v.slice(5)}
                    />
                    <YAxis
                      tick={{ fontSize: 11, fill: "#64748B" }}
                      tickFormatter={(v: number) => `¥${v}`}
                    />
                    <Tooltip
                      contentStyle={{
                        borderRadius: 8,
                        border: "1px solid #E2E8F0",
                        boxShadow: "0 4px 6px -1px rgba(0,0,0,0.1)",
                      }}
                      formatter={(value: number) => [`¥${value.toFixed(2)}`, ""]}
                    />
                    <Legend />
                    {chartSuppliers.map((supplier, idx) => (
                      <Line
                        key={supplier}
                        type="monotone"
                        dataKey={supplier}
                        stroke={CHART_COLORS[idx % CHART_COLORS.length]}
                        strokeWidth={2}
                        dot={{ r: 4 }}
                        activeDot={{ r: 6 }}
                        connectNulls
                      />
                    ))}
                  </LineChart>
                </ResponsiveContainer>
              ) : (
                <div className="flex h-[300px] flex-col items-center justify-center gap-2 text-text-muted">
                  <Clock className="h-8 w-8" strokeWidth={1} />
                  <p className="text-sm">展开物料卡片查看价格趋势</p>
                </div>
              )}

              {selectedGroup && (
                <div className="mt-4 border-t border-border pt-4">
                  <h4 className="mb-2 text-sm font-medium text-text-secondary">
                    {selectedGroup.name}
                  </h4>
                  <div className="flex flex-wrap gap-2">
                    {chartSuppliers.map((supplier, idx) => (
                      <span
                        key={supplier}
                        className="badge"
                        style={{
                          backgroundColor: CHART_COLORS[idx % CHART_COLORS.length] + "18",
                          color: CHART_COLORS[idx % CHART_COLORS.length],
                        }}
                      >
                        {supplier}
                      </span>
                    ))}
                  </div>
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
