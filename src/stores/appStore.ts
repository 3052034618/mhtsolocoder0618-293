import { create } from "zustand";
import type {
  Inquiry,
  InquiryDetail,
  Supplier,
  Order,
  OrderDetail,
  CompareResult,
  SupplierRanking,
  HistorySearchResult,
} from "@/utils/api";
import * as api from "@/utils/api";

interface AppState {
  inquiries: Inquiry[];
  inquiriesLoading: boolean;
  inquiriesError: string | null;
  fetchInquiries: (params?: Record<string, string>) => Promise<void>;

  selectedInquiry: InquiryDetail | null;
  selectedInquiryLoading: boolean;
  fetchInquiry: (id: string) => Promise<void>;
  clearSelectedInquiry: () => void;

  suppliers: Supplier[];
  suppliersLoading: boolean;
  suppliersError: string | null;
  fetchSuppliers: () => Promise<void>;

  orders: Order[];
  ordersLoading: boolean;
  ordersError: string | null;
  fetchOrders: (params?: Record<string, string>) => Promise<void>;

  selectedOrder: OrderDetail | null;
  selectedOrderLoading: boolean;
  fetchOrder: (id: string) => Promise<void>;
  clearSelectedOrder: () => void;

  compareResult: CompareResult | null;
  compareLoading: boolean;
  fetchCompare: (inquiryId: string) => Promise<void>;
  clearCompare: () => void;

  analytics: SupplierRanking[] | null;
  analyticsLoading: boolean;
  fetchAnalytics: () => Promise<void>;

  history: HistorySearchResult[];
  historyLoading: boolean;
  fetchHistory: (params: Record<string, string>) => Promise<void>;
}

export const useAppStore = create<AppState>((set) => ({
  inquiries: [],
  inquiriesLoading: false,
  inquiriesError: null,
  fetchInquiries: async (params) => {
    set({ inquiriesLoading: true, inquiriesError: null });
    try {
      const data = await api.getInquiries(params);
      set({ inquiries: data.list, inquiriesLoading: false });
    } catch (error) {
      set({
        inquiriesError: error instanceof Error ? error.message : "获取询价列表失败",
        inquiriesLoading: false,
      });
    }
  },

  selectedInquiry: null,
  selectedInquiryLoading: false,
  fetchInquiry: async (id) => {
    set({ selectedInquiryLoading: true });
    try {
      const data = await api.getInquiry(id);
      set({ selectedInquiry: data, selectedInquiryLoading: false });
    } catch (error) {
      set({ selectedInquiryLoading: false });
      throw error;
    }
  },
  clearSelectedInquiry: () => set({ selectedInquiry: null }),

  suppliers: [],
  suppliersLoading: false,
  suppliersError: null,
  fetchSuppliers: async () => {
    set({ suppliersLoading: true, suppliersError: null });
    try {
      const data = await api.getSuppliers();
      set({ suppliers: data, suppliersLoading: false });
    } catch (error) {
      set({
        suppliersError: error instanceof Error ? error.message : "获取供应商列表失败",
        suppliersLoading: false,
      });
    }
  },

  orders: [],
  ordersLoading: false,
  ordersError: null,
  fetchOrders: async (params) => {
    set({ ordersLoading: true, ordersError: null });
    try {
      const data = await api.getOrders(params);
      set({ orders: data, ordersLoading: false });
    } catch (error) {
      set({
        ordersError: error instanceof Error ? error.message : "获取订单列表失败",
        ordersLoading: false,
      });
    }
  },

  selectedOrder: null,
  selectedOrderLoading: false,
  fetchOrder: async (id) => {
    set({ selectedOrderLoading: true });
    try {
      const data = await api.getOrder(id);
      set({ selectedOrder: data, selectedOrderLoading: false });
    } catch (error) {
      set({ selectedOrderLoading: false });
      throw error;
    }
  },
  clearSelectedOrder: () => set({ selectedOrder: null }),

  compareResult: null,
  compareLoading: false,
  fetchCompare: async (inquiryId) => {
    set({ compareLoading: true });
    try {
      const data = await api.getCompare(inquiryId);
      set({ compareResult: data, compareLoading: false });
    } catch (error) {
      set({ compareLoading: false });
      throw error;
    }
  },
  clearCompare: () => set({ compareResult: null }),

  analytics: null,
  analyticsLoading: false,
  fetchAnalytics: async () => {
    set({ analyticsLoading: true });
    try {
      const data = await api.getAnalytics();
      set({ analytics: data, analyticsLoading: false });
    } catch (error) {
      set({ analyticsLoading: false });
      throw error;
    }
  },

  history: [],
  historyLoading: false,
  fetchHistory: async (params) => {
    set({ historyLoading: true });
    try {
      const data = await api.searchHistory(params.keyword || "");
      set({ history: data, historyLoading: false });
    } catch (error) {
      set({ historyLoading: false });
      throw error;
    }
  },
}));
