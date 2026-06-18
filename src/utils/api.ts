const BASE_URL = "/api";

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const url = `${BASE_URL}${endpoint}`;
  const config: RequestInit = {
    headers: {
      "Content-Type": "application/json",
      ...options.headers,
    },
    ...options,
  };

  const response = await fetch(url, config);
  const result = await response.json();

  if (!response.ok || result.success === false) {
    throw new Error(result.error || `请求失败: ${response.status}`);
  }

  return result.data as T;
}

export interface Inquiry {
  id: string;
  title: string;
  status: string;
  deadline: string;
  created_at: string;
  updated_at: string;
  item_count?: number;
  quote_count?: number;
}

export interface InquiryItem {
  id: string;
  inquiry_id: string;
  name: string;
  spec: string | null;
  quantity: number;
  unit: string | null;
  sort_order: number;
}

export interface InquirySupplier {
  id: string;
  inquiry_id: string;
  supplier_id: string;
  quote_token: string;
  email_sent: number;
  sent_at: string | null;
  supplier_name: string;
  contact: string;
  email: string;
  has_quoted: number;
}

export interface QuoteWithItems {
  id: string;
  inquiry_id: string;
  supplier_id: string;
  supplier_name: string;
  remarks: string | null;
  submitted_at: string;
  items: QuoteItemData[];
}

export interface QuoteItemData {
  id: string;
  quote_id: string;
  inquiry_item_id: string;
  unit_price: number;
  lead_time: number | null;
  moq: number | null;
}

export interface InquiryDetail {
  inquiry: Inquiry;
  items: InquiryItem[];
  suppliers: InquirySupplier[];
  quotes: QuoteWithItems[];
}

export interface Supplier {
  id: string;
  name: string;
  contact: string;
  email: string;
  phone: string | null;
  category: string | null;
  created_at: string;
}

export interface Order {
  id: string;
  inquiry_id: string;
  status: string;
  approved_by: string | null;
  approved_at: string | null;
  sent_at: string | null;
  created_at: string;
  inquiry_title?: string;
}

export interface OrderItem {
  id: string;
  order_id: string;
  inquiry_item_id: string;
  supplier_id: string;
  unit_price: number;
  quantity: number;
  total_price: number;
  lead_time: number | null;
  moq: number | null;
  item_name: string;
  item_spec: string | null;
  item_unit: string | null;
  supplier_name: string;
}

export interface OrderDetail {
  order: Order;
  items: OrderItem[];
}

export interface CompareItem {
  inquiryItem: InquiryItem;
  quotes: {
    quoteId: string;
    supplierId: string;
    supplierName: string;
    unitPrice: number;
    leadTime: number | null;
    moq: number | null;
    isLowest: boolean;
  }[];
}

export interface CompareResult {
  inquiry: Inquiry;
  comparison: CompareItem[];
}

export interface QuoteInfo {
  inquiry: { title: string; deadline: string; status: string };
  supplierName: string;
  items: InquiryItem[];
  existingQuote: { id: string; remarks: string; items: QuoteItemData[] } | null;
}

export interface HistorySearchResult {
  inquiryId: string;
  inquiryTitle: string;
  inquiryStatus: string;
  deadline: string;
  items: { id: string; name: string; spec: string; quantity: number; unit: string }[];
  quotes: { id: string; supplier_id: string; supplier_name: string; submitted_at: string; items: QuoteItemData[] }[];
}

export interface SupplierRanking extends Supplier {
  quoteCount: number;
  winCount: number;
  winRate: number;
  avgDeviation: number;
}

export interface SupplierDetailAnalytics {
  supplier: Supplier;
  quoteHistory: { id: string; inquiry_id: string; inquiry_title: string; remarks: string; submitted_at: string; items: { id: string; inquiry_item_id: string; unit_price: number; lead_time: number | null; moq: number | null; item_name: string }[] }[];
  priceTrend: { itemName: string; data: { unitPrice: number; submittedAt: string }[] }[];
}

export async function getInquiries(params?: Record<string, string>) {
  const query = params ? "?" + new URLSearchParams(params).toString() : "";
  return request<{ list: Inquiry[]; pagination: { page: number; pageSize: number; total: number; totalPages: number } }>(`/inquiries${query}`);
}

export async function getInquiry(id: string): Promise<InquiryDetail> {
  return request<InquiryDetail>(`/inquiries/${id}`);
}

export async function createInquiry(data: { title: string; deadline?: string; items: { name: string; spec?: string; quantity: number; unit?: string }[]; supplierIds?: string[] }): Promise<Inquiry> {
  return request<Inquiry>("/inquiries", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateInquiry(id: string, data: { title?: string; deadline?: string; items?: { name: string; spec?: string; quantity: number; unit?: string }[]; supplierIds?: string[] }): Promise<Inquiry> {
  return request<Inquiry>(`/inquiries/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function sendInquiry(id: string): Promise<{ sentCount: number }> {
  return request<{ sentCount: number }>(`/inquiries/${id}/send`, { method: "POST" });
}

export async function getSuppliers(): Promise<Supplier[]> {
  return request<Supplier[]>("/suppliers");
}

export async function createSupplier(data: { name: string; contact: string; email: string; phone?: string; category?: string }): Promise<Supplier> {
  return request<Supplier>("/suppliers", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function updateSupplier(id: string, data: Partial<Supplier>): Promise<Supplier> {
  return request<Supplier>(`/suppliers/${id}`, {
    method: "PUT",
    body: JSON.stringify(data),
  });
}

export async function deleteSupplier(id: string): Promise<void> {
  return request<void>(`/suppliers/${id}`, { method: "DELETE" });
}

export async function getCompare(inquiryId: string): Promise<CompareResult> {
  return request<CompareResult>(`/compare/${inquiryId}`);
}

export async function generateOrder(data: { inquiryId: string; selections: { inquiryItemId: string; supplierId: string }[] }): Promise<Order> {
  return request<Order>("/orders", {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getOrders(params?: Record<string, string>): Promise<Order[]> {
  const query = params ? "?" + new URLSearchParams(params).toString() : "";
  return request<Order[]>(`/orders${query}`);
}

export async function getOrder(id: string): Promise<OrderDetail> {
  return request<OrderDetail>(`/orders/${id}`);
}

export async function approveOrder(id: string, action: "approve" | "reject", comment?: string): Promise<Order> {
  return request<Order>(`/orders/${id}/approve`, {
    method: "PUT",
    body: JSON.stringify({ action, comment }),
  });
}

export async function sendOrder(id: string): Promise<Order> {
  return request<Order>(`/orders/${id}/send`, {
    method: "PUT",
  });
}

export async function submitQuote(token: string, data: { items: { inquiryItemId: string; unitPrice: number; leadTime: number; moq: number }[]; remarks?: string }): Promise<any> {
  return request<any>(`/quotes/${token}`, {
    method: "POST",
    body: JSON.stringify(data),
  });
}

export async function getQuoteInfo(token: string): Promise<QuoteInfo> {
  return request<QuoteInfo>(`/quotes/${token}`);
}

export async function searchHistory(keyword: string): Promise<HistorySearchResult[]> {
  return request<HistorySearchResult[]>(`/history?keyword=${encodeURIComponent(keyword)}`);
}

export async function getAnalytics(): Promise<SupplierRanking[]> {
  return request<SupplierRanking[]>("/analytics/suppliers");
}

export async function getSupplierAnalytics(supplierId: string): Promise<SupplierDetailAnalytics> {
  return request<SupplierDetailAnalytics>(`/analytics/suppliers/${supplierId}`);
}
