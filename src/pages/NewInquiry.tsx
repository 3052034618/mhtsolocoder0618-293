import { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import {
  ChevronLeft,
  ChevronRight,
  Plus,
  Trash2,
  Check,
  X,
  UserPlus,
} from "lucide-react";
import { useAppStore } from "@/stores/appStore";
import * as api from "@/utils/api";
import type { Supplier } from "@/utils/api";

interface MaterialItem {
  key: string;
  name: string;
  specification: string;
  quantity: number;
  unit: string;
}

const unitOptions = ["个", "千克", "吨", "米", "箱"];

const steps = [
  { num: 1, label: "物料清单" },
  { num: 2, label: "选择供应商" },
  { num: 3, label: "确认发送" },
];

export default function NewInquiry() {
  const navigate = useNavigate();
  const { suppliers, fetchSuppliers } = useAppStore();

  const [step, setStep] = useState(1);
  const [title, setTitle] = useState("");
  const [deadline, setDeadline] = useState("");
  const [items, setItems] = useState<MaterialItem[]>([
    { key: crypto.randomUUID(), name: "", specification: "", quantity: 1, unit: "个" },
  ]);
  const [selectedSupplierIds, setSelectedSupplierIds] = useState<Set<string>>(new Set());
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState("");

  const [showAddSupplier, setShowAddSupplier] = useState(false);
  const [newSupplier, setNewSupplier] = useState({
    name: "",
    contact: "",
    email: "",
    phone: "",
    category: "",
  });
  const [addingSupplier, setAddingSupplier] = useState(false);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  function addItem() {
    setItems((prev) => [
      ...prev,
      { key: crypto.randomUUID(), name: "", specification: "", quantity: 1, unit: "个" },
    ]);
  }

  function removeItem(key: string) {
    if (items.length <= 1) return;
    setItems((prev) => prev.filter((i) => i.key !== key));
  }

  function updateItem(key: string, field: keyof MaterialItem, value: string | number) {
    setItems((prev) =>
      prev.map((i) => (i.key === key ? { ...i, [field]: value } : i))
    );
  }

  function toggleSupplier(id: string) {
    setSelectedSupplierIds((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });
  }

  function validateStep1(): string | null {
    if (!title.trim()) return "请填写询价标题";
    if (!deadline) return "请选择截止日期";
    const hasEmpty = items.some((i) => !i.name.trim());
    if (hasEmpty) return "请填写所有物料名称";
    return null;
  }

  function validateStep2(): string | null {
    if (selectedSupplierIds.size === 0) return "请至少选择一个供应商";
    return null;
  }

  function handleNext() {
    setError("");
    if (step === 1) {
      const err = validateStep1();
      if (err) { setError(err); return; }
    } else if (step === 2) {
      const err = validateStep2();
      if (err) { setError(err); return; }
    }
    setStep((s) => Math.min(s + 1, 3));
  }

  function handleBack() {
    setError("");
    setStep((s) => Math.max(s - 1, 1));
  }

  async function handleSaveDraft() {
    setSubmitting(true);
    setError("");
    try {
      const result = await api.createInquiry({
        title,
        deadline,
        items: items.map((i) => ({
          name: i.name,
          spec: i.specification,
          quantity: i.quantity,
          unit: i.unit,
        })),
        supplierIds: Array.from(selectedSupplierIds),
      });
      navigate(`/inquiries/${result.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "保存失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleSend() {
    setSubmitting(true);
    setError("");
    try {
      const result = await api.createInquiry({
        title,
        deadline,
        items: items.map((i) => ({
          name: i.name,
          spec: i.specification,
          quantity: i.quantity,
          unit: i.unit,
        })),
        supplierIds: Array.from(selectedSupplierIds),
      });
      await api.sendInquiry(result.id);
      navigate(`/inquiries/${result.id}`);
    } catch (e) {
      setError(e instanceof Error ? e.message : "发送失败");
    } finally {
      setSubmitting(false);
    }
  }

  async function handleAddSupplier() {
    if (!newSupplier.name.trim() || !newSupplier.contact.trim()) {
      return;
    }
    setAddingSupplier(true);
    try {
      const created = await api.createSupplier(newSupplier);
      setSelectedSupplierIds((prev) => new Set(prev).add(created.id));
      setShowAddSupplier(false);
      setNewSupplier({ name: "", contact: "", email: "", phone: "", category: "" });
      await fetchSuppliers();
    } catch {
      /* ignore */
    } finally {
      setAddingSupplier(false);
    }
  }

  const selectedSuppliers = suppliers.filter((s) => selectedSupplierIds.has(s.id));

  return (
    <div className="mx-auto max-w-4xl space-y-6">
      <div className="flex items-center justify-center gap-2">
        {steps.map((s, idx) => (
          <div key={s.num} className="flex items-center">
            <div className="flex items-center gap-2">
              <div
                className={`flex h-8 w-8 items-center justify-center rounded-full text-sm font-semibold transition-all duration-200 ${
                  step > s.num
                    ? "bg-accent text-white"
                    : step === s.num
                    ? "bg-primary text-white"
                    : "bg-slate-200 text-text-muted"
                }`}
              >
                {step > s.num ? <Check className="h-4 w-4" strokeWidth={2} /> : s.num}
              </div>
              <span
                className={`text-sm font-medium ${
                  step >= s.num ? "text-text-primary" : "text-text-muted"
                }`}
              >
                {s.label}
              </span>
            </div>
            {idx < steps.length - 1 && (
              <div
                className={`mx-3 h-0.5 w-16 rounded ${
                  step > s.num ? "bg-accent" : "bg-slate-200"
                }`}
              />
            )}
          </div>
        ))}
      </div>

      {error && (
        <div className="rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
          {error}
        </div>
      )}

      {step === 1 && (
        <div className="card-flat space-y-5">
          <h2 className="section-title">物料清单</h2>
          <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
            <div>
              <label className="label-text">询价标题</label>
              <input
                type="text"
                value={title}
                onChange={(e) => setTitle(e.target.value)}
                placeholder="例如：办公设备采购"
                className="input-field"
              />
            </div>
            <div>
              <label className="label-text">截止日期</label>
              <input
                type="date"
                value={deadline}
                onChange={(e) => setDeadline(e.target.value)}
                className="input-field"
              />
            </div>
          </div>

          <div>
            <div className="mb-3 flex items-center justify-between">
              <label className="label-text mb-0">物料项目</label>
              <button onClick={addItem} className="btn-secondary btn-sm">
                <Plus className="h-3.5 w-3.5" strokeWidth={1.5} />
                添加行
              </button>
            </div>
            <div className="overflow-x-auto rounded-lg border border-border">
              <table>
                <thead>
                  <tr>
                    <th>物料名称</th>
                    <th>规格</th>
                    <th>数量</th>
                    <th>单位</th>
                    <th className="w-12"></th>
                  </tr>
                </thead>
                <tbody>
                  {items.map((item) => (
                    <tr key={item.key}>
                      <td>
                        <input
                          type="text"
                          value={item.name}
                          onChange={(e) => updateItem(item.key, "name", e.target.value)}
                          placeholder="物料名称"
                          className="input-field border-0 shadow-none focus:ring-0"
                        />
                      </td>
                      <td>
                        <input
                          type="text"
                          value={item.specification}
                          onChange={(e) => updateItem(item.key, "specification", e.target.value)}
                          placeholder="规格型号"
                          className="input-field border-0 shadow-none focus:ring-0"
                        />
                      </td>
                      <td>
                        <input
                          type="number"
                          min={1}
                          value={item.quantity}
                          onChange={(e) => updateItem(item.key, "quantity", Number(e.target.value) || 1)}
                          className="input-field w-20 border-0 shadow-none focus:ring-0"
                        />
                      </td>
                      <td>
                        <select
                          value={item.unit}
                          onChange={(e) => updateItem(item.key, "unit", e.target.value)}
                          className="select-field w-20 border-0 shadow-none focus:ring-0"
                        >
                          {unitOptions.map((u) => (
                            <option key={u} value={u}>{u}</option>
                          ))}
                        </select>
                      </td>
                      <td>
                        <button
                          onClick={() => removeItem(item.key)}
                          disabled={items.length <= 1}
                          className="rounded p-1 text-text-muted transition-colors hover:bg-red-50 hover:text-danger disabled:opacity-30"
                        >
                          <Trash2 className="h-4 w-4" strokeWidth={1.5} />
                        </button>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {step === 2 && (
        <div className="card-flat space-y-5">
          <div className="flex items-center justify-between">
            <h2 className="section-title">选择供应商</h2>
            <button onClick={() => setShowAddSupplier(true)} className="btn-secondary btn-sm">
              <UserPlus className="h-3.5 w-3.5" strokeWidth={1.5} />
              新建供应商
            </button>
          </div>

          {suppliers.length === 0 ? (
            <div className="flex h-32 items-center justify-center text-text-muted text-sm">
              暂无供应商，请新建供应商
            </div>
          ) : (
            <div className="space-y-2">
              {suppliers.map((supplier) => {
                const checked = selectedSupplierIds.has(supplier.id);
                return (
                  <label
                    key={supplier.id}
                    className={`flex cursor-pointer items-center gap-4 rounded-lg border p-4 transition-all duration-200 ${
                      checked
                        ? "border-accent bg-accent/5 shadow-sm"
                        : "border-border hover:border-slate-300 hover:bg-surface-hover"
                    }`}
                  >
                    <input
                      type="checkbox"
                      checked={checked}
                      onChange={() => toggleSupplier(supplier.id)}
                      className="h-4 w-4 rounded border-slate-300 text-accent focus:ring-accent"
                    />
                    <div className="flex-1 min-w-0">
                      <div className="flex items-center gap-2">
                        <span className="font-medium text-text-primary">{supplier.name}</span>
                        {supplier.category && (
                          <span className="badge-info">{supplier.category}</span>
                        )}
                      </div>
                      <p className="mt-0.5 text-xs text-text-secondary">
                        {supplier.contact} · {supplier.email}
                      </p>
                    </div>
                  </label>
                );
              })}
            </div>
          )}

          {showAddSupplier && (
            <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40">
              <div className="w-full max-w-md rounded-xl bg-white p-6 shadow-xl">
                <div className="mb-4 flex items-center justify-between">
                  <h3 className="section-title">新建供应商</h3>
                  <button onClick={() => setShowAddSupplier(false)} className="text-text-muted hover:text-text-primary">
                    <X className="h-5 w-5" strokeWidth={1.5} />
                  </button>
                </div>
                <div className="space-y-3">
                  <div>
                    <label className="label-text">供应商名称</label>
                    <input
                      type="text"
                      value={newSupplier.name}
                      onChange={(e) => setNewSupplier((p) => ({ ...p, name: e.target.value }))}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">联系人</label>
                    <input
                      type="text"
                      value={newSupplier.contact}
                      onChange={(e) => setNewSupplier((p) => ({ ...p, contact: e.target.value }))}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">邮箱</label>
                    <input
                      type="email"
                      value={newSupplier.email}
                      onChange={(e) => setNewSupplier((p) => ({ ...p, email: e.target.value }))}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">电话</label>
                    <input
                      type="text"
                      value={newSupplier.phone}
                      onChange={(e) => setNewSupplier((p) => ({ ...p, phone: e.target.value }))}
                      className="input-field"
                    />
                  </div>
                  <div>
                    <label className="label-text">分类</label>
                    <input
                      type="text"
                      value={newSupplier.category}
                      onChange={(e) => setNewSupplier((p) => ({ ...p, category: e.target.value }))}
                      placeholder="例如：办公用品"
                      className="input-field"
                    />
                  </div>
                </div>
                <div className="mt-5 flex justify-end gap-3">
                  <button onClick={() => setShowAddSupplier(false)} className="btn-secondary">
                    取消
                  </button>
                  <button onClick={handleAddSupplier} disabled={addingSupplier} className="btn-primary">
                    {addingSupplier ? "添加中..." : "确认添加"}
                  </button>
                </div>
              </div>
            </div>
          )}
        </div>
      )}

      {step === 3 && (
        <div className="card-flat space-y-5">
          <h2 className="section-title">确认发送</h2>

          <div className="rounded-lg border border-border p-4 space-y-3">
            <h3 className="font-medium text-text-primary">基本信息</h3>
            <div className="grid grid-cols-2 gap-2 text-sm">
              <span className="text-text-secondary">询价标题</span>
              <span className="text-text-primary">{title}</span>
              <span className="text-text-secondary">截止日期</span>
              <span className="text-text-primary">{deadline}</span>
            </div>
          </div>

          <div className="rounded-lg border border-border p-4 space-y-3">
            <h3 className="font-medium text-text-primary">物料清单（{items.length} 项）</h3>
            <div className="overflow-x-auto">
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
                    <tr key={item.key}>
                      <td className="text-text-primary">{item.name}</td>
                      <td className="text-text-secondary">{item.specification || "-"}</td>
                      <td className="text-text-primary">{item.quantity}</td>
                      <td className="text-text-secondary">{item.unit}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          </div>

          <div className="rounded-lg border border-border p-4 space-y-3">
            <h3 className="font-medium text-text-primary">供应商（{selectedSuppliers.length} 家）</h3>
            <div className="flex flex-wrap gap-2">
              {selectedSuppliers.map((s) => (
                <span key={s.id} className="badge-info">{s.name}</span>
              ))}
            </div>
          </div>
        </div>
      )}

      <div className="flex items-center justify-between rounded-xl border border-border bg-white p-4">
        <button
          onClick={handleBack}
          disabled={step === 1}
          className="btn-secondary disabled:opacity-30"
        >
          <ChevronLeft className="h-4 w-4" strokeWidth={1.5} />
          上一步
        </button>

        <div className="flex gap-3">
          {step < 3 && (
            <button onClick={handleNext} className="btn-primary">
              下一步
              <ChevronRight className="h-4 w-4" strokeWidth={1.5} />
            </button>
          )}
          {step === 3 && (
            <>
              <button onClick={handleSaveDraft} disabled={submitting} className="btn-secondary">
                保存草稿
              </button>
              <button onClick={handleSend} disabled={submitting} className="btn-primary">
                {submitting ? "发送中..." : "发送询价"}
              </button>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
