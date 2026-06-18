import { useEffect, useState } from "react";
import { Link, useNavigate } from "react-router-dom";
import { Plus, Search, FileText } from "lucide-react";
import { useAppStore } from "@/stores/appStore";
import type { Inquiry } from "@/utils/api";

const statusMap: Record<Inquiry["status"], { label: string; className: string }> = {
  draft: { label: "草稿", className: "badge-draft" },
  sent: { label: "已发送", className: "badge-sent" },
  quoting: { label: "报价中", className: "badge-quoting" },
  completed: { label: "已完成", className: "badge-completed" },
};

const tabs: { label: string; value: string }[] = [
  { label: "全部", value: "all" },
  { label: "草稿", value: "draft" },
  { label: "已发送", value: "sent" },
  { label: "报价中", value: "quoting" },
  { label: "已完成", value: "completed" },
];

export default function Inquiries() {
  const navigate = useNavigate();
  const { inquiries, inquiriesLoading, fetchInquiries } = useAppStore();
  const [activeTab, setActiveTab] = useState("all");
  const [search, setSearch] = useState("");

  useEffect(() => {
    if (activeTab === "all") {
      fetchInquiries();
    } else {
      fetchInquiries({ status: activeTab });
    }
  }, [activeTab, fetchInquiries]);

  const filtered = search
    ? inquiries.filter((i) =>
        i.title.toLowerCase().includes(search.toLowerCase()) ||
        i.id.toLowerCase().includes(search.toLowerCase())
      )
    : inquiries;

  function formatDate(dateStr: string) {
    return new Date(dateStr).toLocaleDateString("zh-CN", {
      year: "numeric",
      month: "2-digit",
      day: "2-digit",
    });
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-text-muted" strokeWidth={1.5} />
          <input
            type="text"
            placeholder="搜索询价..."
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            className="input-field pl-10 w-64"
          />
        </div>
        <Link to="/inquiries/new" className="btn-primary">
          <Plus className="h-4 w-4" strokeWidth={1.5} />
          新建询价
        </Link>
      </div>

      <div className="flex gap-1 rounded-lg border border-border bg-white p-1">
        {tabs.map((tab) => (
          <button
            key={tab.value}
            onClick={() => setActiveTab(tab.value)}
            className={`rounded-md px-4 py-2 text-sm font-medium transition-all duration-200 ${
              activeTab === tab.value
                ? "bg-primary text-white shadow-sm"
                : "text-text-secondary hover:bg-surface-hover hover:text-text-primary"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {inquiriesLoading ? (
        <div className="card-flat flex h-48 items-center justify-center">
          <div className="text-text-muted">加载中...</div>
        </div>
      ) : filtered.length === 0 ? (
        <div className="card-flat flex h-64 flex-col items-center justify-center gap-3">
          <FileText className="h-12 w-12 text-text-muted" strokeWidth={1} />
          <p className="text-text-secondary">暂无询价记录</p>
          <Link to="/inquiries/new" className="btn-primary btn-sm">
            <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
            创建第一个询价
          </Link>
        </div>
      ) : (
        <div className="card-flat overflow-x-auto p-0">
          <table>
            <thead>
              <tr>
                <th>询价编号</th>
                <th>标题</th>
                <th>截止日期</th>
                <th>状态</th>
                <th>报价进度</th>
                <th>创建时间</th>
                <th>操作</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((inquiry) => {
                const s = statusMap[inquiry.status];
                const progress = inquiry.item_count > 0
                  ? Math.round((inquiry.quote_count / inquiry.item_count) * 100)
                  : 0;
                return (
                  <tr key={inquiry.id}>
                    <td className="font-mono text-xs text-text-secondary">{inquiry.id.slice(0, 8).toUpperCase()}</td>
                    <td className="font-medium text-text-primary">{inquiry.title}</td>
                    <td className="text-text-secondary">{formatDate(inquiry.deadline)}</td>
                    <td><span className={s.className}>{s.label}</span></td>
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
                    <td className="text-text-secondary">{formatDate(inquiry.created_at)}</td>
                    <td>
                      <button
                        onClick={() => navigate(`/inquiries/${inquiry.id}`)}
                        className="text-sm text-accent hover:text-accent-dark transition-colors"
                      >
                        查看详情
                      </button>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      )}
    </div>
  );
}
