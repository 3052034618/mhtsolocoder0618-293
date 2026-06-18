import { useState, useEffect, useCallback } from "react";
import { useSearchParams } from "react-router-dom";
import {
  Users,
  Trophy,
  TrendingUp,
  BarChart3,
  X,
  Mail,
  Phone,
  Tag,
} from "lucide-react";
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
import type { SupplierRanking, SupplierDetailAnalytics } from "@/utils/api";

const CHART_COLORS = ["#1B2A4A", "#F59E0B", "#10B981", "#3B82F6", "#EF4444", "#8B5CF6", "#EC4899", "#06B6D4"];

function WinRateBar({ rate }: { rate: number }) {
  const color =
    rate > 60 ? "bg-emerald-500" : rate >= 30 ? "bg-amber-500" : "bg-red-500";
  const textColor =
    rate > 60
      ? "text-emerald-700"
      : rate >= 30
        ? "text-amber-700"
        : "text-red-700";
  const bgColor =
    rate > 60
      ? "bg-emerald-100"
      : rate >= 30
        ? "bg-amber-100"
        : "bg-red-100";

  return (
    <div className="flex items-center gap-2">
      <div className={`h-2 w-20 overflow-hidden rounded-full ${bgColor}`}>
        <div
          className={`h-full rounded-full ${color} transition-all duration-500`}
          style={{ width: `${Math.min(rate, 100)}%` }}
        />
      </div>
      <span className={`text-sm font-medium ${textColor}`}>{rate.toFixed(1)}%</span>
    </div>
  );
}

function DetailPanel({
  detail,
  onClose,
}: {
  detail: SupplierDetailAnalytics;
  onClose: () => void;
}) {
  const priceChartData = detail.priceTrend.flatMap((pt) =>
    pt.data.map((d) => ({
      date: d.submittedAt.slice(0, 10),
      price: d.unitPrice,
      item: pt.itemName,
    }))
  );

  const itemsForChart = detail.priceTrend.map((pt) => pt.itemName);
  const chartDataByDate: Record<string, Record<string, number>> = {};
  for (const pt of detail.priceTrend) {
    for (const d of pt.data) {
      const date = d.submittedAt.slice(0, 10);
      if (!chartDataByDate[date]) chartDataByDate[date] = {};
      chartDataByDate[date][pt.itemName] = d.unitPrice;
    }
  }
  const sortedDates = Object.keys(chartDataByDate).sort();
  const rechartsData = sortedDates.map((date) => ({
    date,
    ...chartDataByDate[date],
  }));

  return (
    <div className="fixed inset-0 z-50 flex items-start justify-center overflow-y-auto bg-black/40 p-4 pt-12 backdrop-blur-sm">
      <div className="w-full max-w-4xl rounded-xl border border-border bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-title text-lg font-semibold text-text-primary">
            供应商详情
          </h2>
          <button className="btn-ghost btn-sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="p-6">
          <div className="card-flat mb-6">
            <h3 className="font-title text-base font-semibold text-text-primary">
              {detail.supplier.name}
            </h3>
            <div className="mt-3 grid grid-cols-1 gap-3 sm:grid-cols-3">
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <Mail className="h-4 w-4 text-text-muted" />
                {detail.supplier.email}
              </div>
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <Phone className="h-4 w-4 text-text-muted" />
                {detail.supplier.phone || "-"}
              </div>
              <div className="flex items-center gap-2 text-sm text-text-secondary">
                <Tag className="h-4 w-4 text-text-muted" />
                {detail.supplier.category || "-"}
              </div>
            </div>
          </div>

          <div className="mb-6">
            <h4 className="section-title mb-3">报价历史</h4>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table>
                <thead>
                  <tr>
                    <th>询价单</th>
                    <th>物料</th>
                    <th>报价(¥)</th>
                    <th>交期(天)</th>
                    <th>报价时间</th>
                  </tr>
                </thead>
                <tbody>
                  {detail.quoteHistory.map((qh) =>
                    qh.items.map((item, idx) => (
                      <tr key={`${qh.id}-${idx}`}>
                        {idx === 0 ? (
                          <td rowSpan={qh.items.length} className="align-top">
                            {qh.inquiry_title}
                          </td>
                        ) : null}
                        <td>{item.item_name}</td>
                        <td>¥{item.unit_price.toFixed(2)}</td>
                        <td>{item.lead_time}</td>
                        {idx === 0 ? (
                          <td rowSpan={qh.items.length} className="align-top">
                            {qh.submitted_at
                              ? qh.submitted_at.slice(0, 16).replace("T", " ")
                              : "-"}
                          </td>
                        ) : null}
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>

          <div>
            <h4 className="section-title mb-3">价格趋势</h4>
            {rechartsData.length > 0 ? (
              <ResponsiveContainer width="100%" height={320}>
                <LineChart data={rechartsData}>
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
                  {itemsForChart.map((item, idx) => (
                    <Line
                      key={item}
                      type="monotone"
                      dataKey={item}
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
              <div className="flex h-[200px] items-center justify-center text-sm text-text-muted">
                暂无价格趋势数据
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export default function AnalyticsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [rankings, setRankings] = useState<SupplierRanking[]>([]);
  const [loading, setLoading] = useState(true);
  const [detail, setDetail] = useState<SupplierDetailAnalytics | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const selectedSupplierId = searchParams.get("supplier");

  const fetchRankings = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getAnalytics();
      setRankings(data.sort((a, b) => b.winRate - a.winRate));
    } catch {
      setRankings([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchRankings();
  }, [fetchRankings]);

  useEffect(() => {
    if (!selectedSupplierId) {
      setDetail(null);
      return;
    }
    setDetailLoading(true);
    api
      .getSupplierAnalytics(selectedSupplierId)
      .then(setDetail)
      .catch(() => setDetail(null))
      .finally(() => setDetailLoading(false));
  }, [selectedSupplierId]);

  const handleRowClick = (id: string) => {
    setSearchParams({ supplier: id });
  };

  const handleCloseDetail = () => {
    setSearchParams({});
    setDetail(null);
  };

  const totalSuppliers = rankings.length;
  const avgWinRate =
    totalSuppliers > 0
      ? rankings.reduce((sum, r) => sum + r.winRate, 0) / totalSuppliers
      : 0;
  const totalQuotes = rankings.reduce((sum, r) => sum + r.quoteCount, 0);

  return (
    <div className="flex flex-col gap-6">
      <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-primary-50">
              <Users className="h-5 w-5 text-primary" />
            </div>
            <div>
              <p className="text-sm text-text-secondary">供应商总数</p>
              <p className="font-title text-2xl font-semibold text-text-primary">
                {totalSuppliers}
              </p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-accent-50">
              <Trophy className="h-5 w-5 text-accent" />
            </div>
            <div>
              <p className="text-sm text-text-secondary">平均中标率</p>
              <p className="font-title text-2xl font-semibold text-text-primary">
                {avgWinRate.toFixed(1)}%
              </p>
            </div>
          </div>
        </div>
        <div className="card">
          <div className="flex items-center gap-3">
            <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-emerald-50">
              <BarChart3 className="h-5 w-5 text-emerald-600" />
            </div>
            <div>
              <p className="text-sm text-text-secondary">报价分析总数</p>
              <p className="font-title text-2xl font-semibold text-text-primary">
                {totalQuotes}
              </p>
            </div>
          </div>
        </div>
      </div>

      <div className="card-flat">
        <h3 className="section-title mb-4">供应商排名</h3>
        {loading ? (
          <div className="flex h-40 items-center justify-center text-text-muted">
            加载中...
          </div>
        ) : rankings.length === 0 ? (
          <div className="flex h-40 items-center justify-center text-text-muted">
            暂无供应商数据
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>排名</th>
                  <th>供应商名称</th>
                  <th>类别</th>
                  <th>报价次数</th>
                  <th>中标次数</th>
                  <th>中标率</th>
                  <th>平均报价偏差</th>
                </tr>
              </thead>
              <tbody>
                {rankings.map((r, idx) => (
                  <tr
                    key={r.id}
                    className="cursor-pointer"
                    onClick={() => handleRowClick(r.id)}
                  >
                    <td>
                      <span
                        className={`inline-flex h-7 w-7 items-center justify-center rounded-full text-sm font-semibold ${
                          idx === 0
                            ? "bg-amber-100 text-amber-700"
                            : idx === 1
                              ? "bg-slate-200 text-slate-700"
                              : idx === 2
                                ? "bg-orange-100 text-orange-700"
                                : "bg-slate-100 text-slate-500"
                        }`}
                      >
                        {idx + 1}
                      </span>
                    </td>
                    <td className="font-medium text-text-primary">{r.name}</td>
                    <td>
                      <span className="badge bg-primary-50 text-primary-600">
                        {r.category || "-"}
                      </span>
                    </td>
                    <td>{r.quoteCount}</td>
                    <td>{r.winCount}</td>
                    <td>
                      <WinRateBar rate={r.winRate} />
                    </td>
                    <td>
                      <span
                        className={
                          r.avgDeviation > 10
                            ? "text-red-600"
                            : r.avgDeviation > 0
                              ? "text-amber-600"
                              : "text-emerald-600"
                        }
                      >
                        {r.avgDeviation > 0 ? "+" : ""}
                        {r.avgDeviation.toFixed(1)}%
                      </span>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {(selectedSupplierId || detail) && (
        <DetailPanel
          detail={detail}
          onClose={handleCloseDetail}
          key={selectedSupplierId}
        />
      )}

      {detailLoading && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/30 backdrop-blur-sm">
          <div className="rounded-xl bg-white px-8 py-6 shadow-xl">
            <div className="flex items-center gap-3 text-text-secondary">
              <TrendingUp className="h-5 w-5 animate-pulse text-accent" />
              加载供应商详情...
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
