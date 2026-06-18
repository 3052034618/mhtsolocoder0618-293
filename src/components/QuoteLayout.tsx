import { Outlet, useParams } from "react-router-dom";
import { FileText } from "lucide-react";

export default function QuoteLayout() {
  const { token } = useParams();

  return (
    <div className="min-h-screen bg-surface">
      <header className="border-b border-border bg-primary">
        <div className="mx-auto flex h-14 max-w-4xl items-center gap-3 px-6">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-accent">
            <FileText className="h-4 w-4 text-white" strokeWidth={1.5} />
          </div>
          <span className="font-title text-base font-semibold text-white">
            供应商报价
          </span>
          {token && (
            <span className="rounded bg-white/10 px-2 py-0.5 font-mono text-xs text-white/70">
              {token.slice(0, 8)}...
            </span>
          )}
        </div>
      </header>

      <main className="mx-auto max-w-4xl px-6 py-8">
        <Outlet />
      </main>
    </div>
  );
}
