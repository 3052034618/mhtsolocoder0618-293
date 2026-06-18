import { useState, useEffect, useCallback } from "react";
import { Plus, Pencil, Trash2, X, AlertTriangle } from "lucide-react";
import * as api from "@/utils/api";
import type { Supplier } from "@/utils/api";

const CATEGORY_OPTIONS = ["原材料", "电子元器件", "包装材料", "五金", "其他"];

function getCategoryColor(category: string): string {
  const map: Record<string, string> = {
    原材料: "bg-blue-100 text-blue-700",
    电子元器件: "bg-purple-100 text-purple-700",
    包装材料: "bg-emerald-100 text-emerald-700",
    五金: "bg-orange-100 text-orange-700",
    其他: "bg-slate-100 text-slate-600",
    金属材料: "bg-blue-100 text-blue-700",
    电子元件: "bg-purple-100 text-purple-700",
    模具配件: "bg-orange-100 text-orange-700",
    机械配件: "bg-orange-100 text-orange-700",
    轴承零件: "bg-orange-100 text-orange-700",
    化工原料: "bg-blue-100 text-blue-700",
    电气设备: "bg-slate-100 text-slate-600",
    线缆材料: "bg-slate-100 text-slate-600",
  };
  return map[category] || "bg-slate-100 text-slate-600";
}

interface FormData {
  name: string;
  contact: string;
  email: string;
  phone: string;
  category: string;
}

const emptyForm: FormData = {
  name: "",
  contact: "",
  email: "",
  phone: "",
  category: CATEGORY_OPTIONS[0],
};

function SupplierModal({
  open,
  editing,
  onClose,
  onSaved,
}: {
  open: boolean;
  editing: Supplier | null;
  onClose: () => void;
  onSaved: () => void;
}) {
  const [form, setForm] = useState<FormData>(emptyForm);
  const [saving, setSaving] = useState(false);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (open) {
      if (editing) {
        setForm({
          name: editing.name,
          contact: editing.contact,
          email: editing.email,
          phone: editing.phone || "",
          category: editing.category || CATEGORY_OPTIONS[0],
        });
      } else {
        setForm(emptyForm);
      }
      setError(null);
    }
  }, [open, editing]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!form.name.trim() || !form.contact.trim() || !form.email.trim()) {
      setError("名称、联系人和邮箱为必填项");
      return;
    }
    setSaving(true);
    setError(null);
    try {
      if (editing) {
        await api.updateSupplier(editing.id, {
          name: form.name.trim(),
          contact: form.contact.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          category: form.category,
        });
      } else {
        await api.createSupplier({
          name: form.name.trim(),
          contact: form.contact.trim(),
          email: form.email.trim(),
          phone: form.phone.trim() || undefined,
          category: form.category,
        });
      }
      onSaved();
      onClose();
    } catch (err) {
      setError(err instanceof Error ? err.message : "保存失败");
    } finally {
      setSaving(false);
    }
  };

  if (!open) return null;

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-lg rounded-xl border border-border bg-white shadow-xl">
        <div className="flex items-center justify-between border-b border-border px-6 py-4">
          <h2 className="font-title text-lg font-semibold text-text-primary">
            {editing ? "编辑供应商" : "新建供应商"}
          </h2>
          <button className="btn-ghost btn-sm" onClick={onClose}>
            <X className="h-4 w-4" />
          </button>
        </div>
        <form onSubmit={handleSubmit} className="p-6">
          {error && (
            <div className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-700">
              {error}
            </div>
          )}
          <div className="space-y-4">
            <div>
              <label className="label-text">供应商名称 *</label>
              <input
                type="text"
                className="input-field"
                value={form.name}
                onChange={(e) => setForm((f) => ({ ...f, name: e.target.value }))}
                placeholder="请输入供应商名称"
              />
            </div>
            <div>
              <label className="label-text">联系人 *</label>
              <input
                type="text"
                className="input-field"
                value={form.contact}
                onChange={(e) => setForm((f) => ({ ...f, contact: e.target.value }))}
                placeholder="请输入联系人姓名"
              />
            </div>
            <div className="grid grid-cols-2 gap-4">
              <div>
                <label className="label-text">邮箱 *</label>
                <input
                  type="email"
                  className="input-field"
                  value={form.email}
                  onChange={(e) => setForm((f) => ({ ...f, email: e.target.value }))}
                  placeholder="email@example.com"
                />
              </div>
              <div>
                <label className="label-text">电话</label>
                <input
                  type="tel"
                  className="input-field"
                  value={form.phone}
                  onChange={(e) => setForm((f) => ({ ...f, phone: e.target.value }))}
                  placeholder="请输入联系电话"
                />
              </div>
            </div>
            <div>
              <label className="label-text">类别</label>
              <select
                className="select-field"
                value={form.category}
                onChange={(e) => setForm((f) => ({ ...f, category: e.target.value }))}
              >
                {CATEGORY_OPTIONS.map((opt) => (
                  <option key={opt} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            </div>
          </div>
          <div className="mt-6 flex justify-end gap-3">
            <button type="button" className="btn-secondary" onClick={onClose}>
              取消
            </button>
            <button type="submit" className="btn-primary" disabled={saving}>
              {saving ? "保存中..." : editing ? "更新" : "创建"}
            </button>
          </div>
        </form>
      </div>
    </div>
  );
}

function DeleteDialog({
  supplier,
  onConfirm,
  onCancel,
}: {
  supplier: Supplier;
  onConfirm: () => void;
  onCancel: () => void;
}) {
  const [deleting, setDeleting] = useState(false);

  const handleDelete = async () => {
    setDeleting(true);
    try {
      await api.deleteSupplier(supplier.id);
      onConfirm();
    } catch {
      setDeleting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/40 backdrop-blur-sm">
      <div className="w-full max-w-md rounded-xl border border-border bg-white p-6 shadow-xl">
        <div className="flex items-center gap-3">
          <div className="flex h-10 w-10 items-center justify-center rounded-full bg-red-100">
            <AlertTriangle className="h-5 w-5 text-red-600" />
          </div>
          <div>
            <h3 className="font-title text-base font-semibold text-text-primary">
              确认删除
            </h3>
            <p className="mt-1 text-sm text-text-secondary">
              确定要删除供应商「{supplier.name}」吗？此操作不可撤销。
            </p>
          </div>
        </div>
        <div className="mt-6 flex justify-end gap-3">
          <button className="btn-secondary" onClick={onCancel}>
            取消
          </button>
          <button className="btn-danger" onClick={handleDelete} disabled={deleting}>
            {deleting ? "删除中..." : "确认删除"}
          </button>
        </div>
      </div>
    </div>
  );
}

export default function SuppliersPage() {
  const [suppliers, setSuppliers] = useState<Supplier[]>([]);
  const [loading, setLoading] = useState(true);
  const [modalOpen, setModalOpen] = useState(false);
  const [editingSupplier, setEditingSupplier] = useState<Supplier | null>(null);
  const [deleteTarget, setDeleteTarget] = useState<Supplier | null>(null);

  const fetchSuppliers = useCallback(async () => {
    setLoading(true);
    try {
      const data = await api.getSuppliers();
      setSuppliers(data);
    } catch {
      setSuppliers([]);
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    fetchSuppliers();
  }, [fetchSuppliers]);

  const handleCreate = () => {
    setEditingSupplier(null);
    setModalOpen(true);
  };

  const handleEdit = (supplier: Supplier) => {
    setEditingSupplier(supplier);
    setModalOpen(true);
  };

  const handleDeleteClick = (supplier: Supplier) => {
    setDeleteTarget(supplier);
  };

  const handleDeleteConfirm = () => {
    setDeleteTarget(null);
    fetchSuppliers();
  };

  return (
    <div className="flex flex-col gap-6">
      <div className="flex items-center justify-between">
        <h2 className="section-title">供应商列表</h2>
        <button className="btn-primary" onClick={handleCreate}>
          <Plus className="h-4 w-4" />
          新建供应商
        </button>
      </div>

      {loading ? (
        <div className="flex h-40 items-center justify-center text-text-muted">
          加载中...
        </div>
      ) : suppliers.length === 0 ? (
        <div className="flex h-40 flex-col items-center justify-center gap-2 text-text-muted">
          <p>暂无供应商数据</p>
          <button className="btn-primary btn-sm" onClick={handleCreate}>
            <Plus className="h-3.5 w-3.5" />
            添加供应商
          </button>
        </div>
      ) : (
        <div className="card-flat overflow-hidden p-0">
          <div className="overflow-x-auto">
            <table>
              <thead>
                <tr>
                  <th>供应商名称</th>
                  <th>联系人</th>
                  <th>邮箱</th>
                  <th>电话</th>
                  <th>类别</th>
                  <th>创建时间</th>
                  <th>操作</th>
                </tr>
              </thead>
              <tbody>
                {suppliers.map((s) => (
                  <tr key={s.id}>
                    <td className="font-medium text-text-primary">{s.name}</td>
                    <td>{s.contact}</td>
                    <td>{s.email}</td>
                    <td>{s.phone || "-"}</td>
                    <td>
                      <span className={`badge ${getCategoryColor(s.category)}`}>
                        {s.category || "-"}
                      </span>
                    </td>
                    <td>
                      {s.created_at
                        ? s.created_at.slice(0, 10)
                        : "-"}
                    </td>
                    <td>
                      <div className="flex items-center gap-1">
                        <button
                          className="btn-ghost btn-sm"
                          onClick={() => handleEdit(s)}
                          title="编辑"
                        >
                          <Pencil className="h-3.5 w-3.5" />
                        </button>
                        <button
                          className="btn-ghost btn-sm text-red-600 hover:bg-red-50 hover:text-red-700"
                          onClick={() => handleDeleteClick(s)}
                          title="删除"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      <SupplierModal
        open={modalOpen}
        editing={editingSupplier}
        onClose={() => {
          setModalOpen(false);
          setEditingSupplier(null);
        }}
        onSaved={fetchSuppliers}
      />

      {deleteTarget && (
        <DeleteDialog
          supplier={deleteTarget}
          onConfirm={handleDeleteConfirm}
          onCancel={() => setDeleteTarget(null)}
        />
      )}
    </div>
  );
}
