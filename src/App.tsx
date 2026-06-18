import { BrowserRouter as Router, Routes, Route } from "react-router-dom";
import Layout from "@/components/Layout";
import QuoteLayout from "@/components/QuoteLayout";
import Dashboard from "@/pages/Dashboard";
import Inquiries from "@/pages/Inquiries";
import NewInquiry from "@/pages/NewInquiry";
import InquiryDetail from "@/pages/InquiryDetail";
import CompareQuotes from "@/pages/CompareQuotes";
import Orders from "@/pages/Orders";
import OrderDetail from "@/pages/OrderDetail";
import QuoteForm from "@/pages/QuoteForm";
import History from "@/pages/History";
import Analytics from "@/pages/Analytics";
import Suppliers from "@/pages/Suppliers";

export default function App() {
  return (
    <Router>
      <Routes>
        <Route element={<Layout />}>
          <Route path="/" element={<Dashboard />} />
          <Route path="/inquiries" element={<Inquiries />} />
          <Route path="/inquiries/new" element={<NewInquiry />} />
          <Route path="/inquiries/:id" element={<InquiryDetail />} />
          <Route path="/inquiries/:id/compare" element={<CompareQuotes />} />
          <Route path="/orders" element={<Orders />} />
          <Route path="/orders/:id" element={<OrderDetail />} />
          <Route path="/history" element={<History />} />
          <Route path="/analytics" element={<Analytics />} />
          <Route path="/suppliers" element={<Suppliers />} />
        </Route>
        <Route element={<QuoteLayout />}>
          <Route path="/quote/:token" element={<QuoteForm />} />
        </Route>
      </Routes>
    </Router>
  );
}
