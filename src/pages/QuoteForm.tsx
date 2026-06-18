import { useEffect, useState } from "react";
import { useParams } from "react-router-dom";
import * as api from "@/utils/api";
import {
  Loader2,
  Send,
  CheckCircle2,
  Calendar,
  Building2,
  AlertCircle,
} from "lucide-react";

interface QuoteFormItem {
  inquiryItemId: string;
  name: string;
  spec: string | null;
  unit: string | null;
  quantity: number;
  unit_price: string;
  lead_time: string;
  moq: string;
}

export default function QuoteForm() {
  const { token } = useParams<{ token: string }>();

  const [quoteInfo, setQuoteInfo] = useState<api.QuoteInfo | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [formItems, setFormItems] = useState<QuoteFormItem[]>([]);
  const [remarks, setRemarks] = useState("");
  const [submitting, setSubmitting] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [validationErrors, setValidationErrors] = useState<Record<string, string>>({});

  useEffect(() => {
    if (!token) return;
    setLoading(true);
    api
      .getQuoteInfo(token)
      .then((data) => {
        setQuoteInfo(data);
        setFormItems(
          data.items.map((item) => ({
            inquiryItemId: item.id,
            name: item.name,
            spec: item.spec,
            unit: item.unit,
            quantity: item.quantity,
            unit_price: "",
            lead_time: "",
            moq: "",
          }))
        );
      })
      .catch(() => setError("无法获取询价信息，请确认链接是否正确"))
      .finally(() => setLoading(false));
  }, [token]);

  function updateField(itemId: string, field: "unit_price" | "lead_time" | "moq", value: string) {
    setFormItems((prev) =>
      prev.map((item) => (item.inquiryItemId === itemId ? { ...item, [field]: value } : item))
    );
    setValidationErrors((prev) => {
      const next = { ...prev };
      delete next[`${itemId}_${field}`];
      return next;
    });
  }

  function validate(): boolean {
    const errors: Record<string, string> = {};
    for (const item of formItems) {
      const price = parseFloat(item.unit_price);
      if (!item.unit_price || isNaN(price) || price <= 0) {
        errors[`${item.inquiryItemId}_unit_price`] = "单价必须大于0";
      }
    }
    setValidationErrors(errors);
    return Object.keys(errors).length === 0;
  }

  async function handleSubmit() {
    if (!token || !validate()) return;
    setSubmitting(true);
    try {
      await api.submitQuote(token, {
        items: formItems.map((item) => ({
          inquiryItemId: item.inquiryItemId,
          unitPrice: parseFloat(item.unit_price),
          leadTime: parseInt(item.lead_time) || 0,
          moq: parseInt(item.moq) || 0,
        })),
        remarks: remarks || undefined,
      });
      setSubmitted(true);
    } catch {
      setError("提交报价失败，请稍后重试");
    } finally {
      setSubmitting(false);
    }
  }

  if (loading) {
    return (
      <div className="flex h-64 items-center justify-center">
        <Loader2 className="h-8 w-8 animate-spin text-accent" />
      </div>
    );
  }

  if (error && !quoteInfo) {
    return (
      <div className="flex h-64 flex-col items-center justify-center gap-3 text-text-secondary">
        <AlertCircle className="h-12 w-12 text-danger" />
        <p className="text-lg font-medium">{error}</p>
      </div>
    );
  }

  if (submitted) {
    return (
      <div className="mx-auto max-w-lg py-16">
        <div className="card text-center">
          <div className="mx-auto mb-4 flex h-16 w-16 items-center justify-center rounded-full bg-emerald-50">
            <CheckCircle2 className="h-8 w-8 text-emerald-500" strokeWidth={1.5} />
          </div>
          <h2 className="font-title text-xl font-semibold text-text-primary">报价提交成功</h2>
          <p className="mt-2 text-sm text-text-secondary">
            您的报价已成功提交，采购方将在审核后与您联系。
          </p>
          <p className="mt-4 text-xs text-text-muted">此页面可安全关闭</p>
        </div>
      </div>
    );
  }

  return (
    <div className="space-y-6">
      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      <div className="card space-y-4">
        <div>
          <h1 className="font-title text-2xl font-semibold text-text-primary">
            {quoteInfo?.inquiry.title}
          </h1>
        </div>

        <div className="flex gap-6 text-sm">
          <div className="flex items-center gap-2 text-text-secondary">
            <Calendar className="h-4 w-4" strokeWidth={1.5} />
            <span>
              截止日期：
              <span className="font-medium text-text-primary">
                {quoteInfo?.inquiry.deadline
                  ? new Date(quoteInfo.inquiry.deadline).toLocaleDateString("zh-CN")
                  : "—"}
              </span>
            </span>
          </div>
          <div className="flex items-center gap-2 text-text-secondary">
            <Building2 className="h-4 w-4" strokeWidth={1.5} />
            <span>
              报价企业：
              <span className="font-medium text-text-primary">{quoteInfo?.supplierName}</span>
            </span>
          </div>
        </div>
      </div>

      <div className="card-flat overflow-hidden">
        <div className="overflow-x-auto scrollbar-thin">
          <table>
            <thead>
              <tr>
                <th>物料名称</th>
                <th>规格</th>
                <th>需求量</th>
                <th>
                  单价 <span className="text-danger">*</span>
                </th>
                <th>交期</th>
                <th>最小起订量</th>
              </tr>
            </thead>
            <tbody>
              {formItems.map((item) => (
                <tr key={item.inquiryItemId}>
                  <td className="font-medium text-text-primary">{item.name}</td>
                  <td className="text-text-secondary">{item.spec || "-"}</td>
                  <td>
                    {item.quantity} {item.unit}
                  </td>
                  <td>
                    <div className="relative">
                      <span className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-sm text-text-muted">
                        ¥
                      </span>
                      <input
                        type="number"
                        min="0"
                        step="0.01"
                        className={`input-field w-32 pl-7 ${
                          validationErrors[`${item.inquiryItemId}_unit_price`]
                            ? "border-danger focus:border-danger focus:ring-danger/20"
                            : ""
                        }`}
                        placeholder="0.00"
                        value={item.unit_price}
                        onChange={(e) => updateField(item.inquiryItemId, "unit_price", e.target.value)}
                      />
                    </div>
                    {validationErrors[`${item.inquiryItemId}_unit_price`] && (
                      <p className="mt-1 text-xs text-danger">
                        {validationErrors[`${item.inquiryItemId}_unit_price`]}
                      </p>
                    )}
                  </td>
                  <td>
                    <div className="relative">
                      <input
                        type="number"
                        min="0"
                        className="input-field w-24 pr-7"
                        placeholder="0"
                        value={item.lead_time}
                        onChange={(e) => updateField(item.inquiryItemId, "lead_time", e.target.value)}
                      />
                      <span className="pointer-events-none absolute right-3 top-1/2 -translate-y-1/2 text-sm text-text-muted">
                        天
                      </span>
                    </div>
                  </td>
                  <td>
                    <input
                      type="number"
                      min="0"
                      className="input-field w-24"
                      placeholder="0"
                      value={item.moq}
                      onChange={(e) => updateField(item.inquiryItemId, "moq", e.target.value)}
                    />
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </div>

      <div className="card space-y-4">
        <div>
          <label className="label-text">备注说明</label>
          <textarea
            className="input-field h-24 resize-none"
            placeholder="如有补充说明，请在此填写..."
            value={remarks}
            onChange={(e) => setRemarks(e.target.value)}
          />
        </div>

        <div className="flex items-center justify-between border-t border-border pt-4">
          <p className="text-xs text-text-muted">
            提交后报价将发送至采购方，请确认报价信息无误
          </p>
          <button
            onClick={handleSubmit}
            disabled={submitting}
            className="btn-primary btn-lg"
          >
            {submitting ? (
              <Loader2 className="h-4 w-4 animate-spin" />
            ) : (
              <Send className="h-4 w-4" strokeWidth={1.5} />
            )}
            提交报价
          </button>
        </div>
      </div>
    </div>
  );
}
