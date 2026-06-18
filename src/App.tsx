import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import QuoteLayout from "@/components/QuoteLayout";
import HistoryPage from "@/pages/History";
import AnalyticsPage from "@/pages/Analytics";
import SuppliersPage from "@/pages/Suppliers";

function PlaceholderPage({ name }: { name: string }) {
  return (
    <div className="flex h-64 items-center justify-center">
      <div className="text-center">
        <h2 className="font-title text-xl font-semibold text-text-primary">{name}</h2>
        <p className="mt-2 text-sm text-text-secondary">页面开发中...</p>
      </div>
    </div>
  );
}

function DashboardPage() {
  return <PlaceholderPage name="仪表盘" />;
}

function InquiriesPage() {
  return <PlaceholderPage name="询价管理" />;
}

function NewInquiryPage() {
  return <PlaceholderPage name="新建询价" />;
}

function InquiryDetailPage() {
  return <PlaceholderPage name="询价详情" />;
}

function CompareQuotesPage() {
  return <PlaceholderPage name="报价对比" />;
}

function OrdersPage() {
  return <PlaceholderPage name="采购订单" />;
}

function OrderDetailPage() {
  return <PlaceholderPage name="订单详情" />;
}

function SupplierQuotePage() {
  return <PlaceholderPage name="供应商报价" />;
}

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<DashboardPage />} />
          <Route path="/inquiries" element={<InquiriesPage />} />
          <Route path="/inquiries/new" element={<NewInquiryPage />} />
          <Route path="/inquiries/:id" element={<InquiryDetailPage />} />
          <Route path="/inquiries/:id/compare" element={<CompareQuotesPage />} />
          <Route path="/orders" element={<OrdersPage />} />
          <Route path="/orders/:id" element={<OrderDetailPage />} />
          <Route path="/history" element={<HistoryPage />} />
          <Route path="/analytics" element={<AnalyticsPage />} />
          <Route path="/suppliers" element={<SuppliersPage />} />
        </Route>
        <Route element={<QuoteLayout />}>
          <Route path="/quote/:token" element={<SupplierQuotePage />} />
        </Route>
      </Routes>
    </Router>
  );
}
