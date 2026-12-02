import { useEffect, useState } from "react";
import { motion } from "framer-motion";
import { Search, RefreshCw, Mail, CalendarDays, Download, CheckCircle2, AlertCircle } from "lucide-react";
import { newsletterService, type Subscriber } from "@/api/newsletter.service";

export default function AdminNewsletter() {
  const [subscribers, setSubscribers] = useState<Subscriber[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [search, setSearch] = useState("");

  const fetchSubscribers = async () => {
    setLoading(true);
    setError(null);
    try {
      setSubscribers(await newsletterService.getSubscribers());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load newsletter subscribers.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchSubscribers();
  }, []);

  const filtered = subscribers.filter(
    (s) =>
      s.email.toLowerCase().includes(search.toLowerCase()) ||
      (s.status || "").toLowerCase().includes(search.toLowerCase())
  );

  const exportCSV = () => {
    if (filtered.length === 0) return;
    const headers = ["Email", "Date Subscribed", "Status"];
    const rows = filtered.map((s) => [
      `"${s.email.replace(/"/g, '""')}"`,
      `"${new Date(s.createdAt).toLocaleDateString("en-GB", {
        day: "numeric",
        month: "short",
        year: "numeric",
      })}"`,
      `"${(s.status || "active").replace(/"/g, '""')}"`,
    ]);

    const csvString = [headers.join(","), ...rows.map((r) => r.join(","))].join("\n");
    const blob = new Blob([csvString], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `JET_Newsletter_Subscribers_${new Date().toISOString().slice(0, 10)}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
    URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header Toolbar */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 className="text-xl font-bold text-foreground flex items-center gap-2">
            <Mail className="w-5 h-5 text-primary" /> Newsletter Subscribers
          </h2>
          <p className="text-muted-foreground text-sm mt-0.5">
            {subscribers.length} Total Subscriber{subscribers.length === 1 ? "" : "s"}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Search */}
          <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2.5 w-56">
            <Search className="w-4 h-4 text-muted-foreground/60 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search subscribers…"
              className="bg-transparent text-xs text-foreground placeholder-muted-foreground/40 outline-none w-full"
            />
          </div>

          {/* Refresh */}
          <button
            onClick={fetchSubscribers}
            title="Refresh"
            className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          {/* Export to CSV */}
          <button
            onClick={exportCSV}
            disabled={filtered.length === 0}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-emerald-600 hover:bg-emerald-500 disabled:opacity-50 disabled:cursor-not-allowed text-white text-xs font-bold transition-all shadow-md cursor-pointer"
          >
            <Download className="w-4 h-4" />
            <span>Export to CSV</span>
          </button>
        </div>
      </motion.div>

      {/* Error Banner */}
      {error && (
        <div className="flex items-center gap-2.5 rounded-xl bg-red-500/10 border border-red-500/25 px-4 py-3 text-red-500 dark:text-red-400 text-sm">
          <AlertCircle className="w-4 h-4 shrink-0" />
          <span>{error}</span>
        </div>
      )}

      {/* Subscribers Table Card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-card border border-border overflow-hidden rounded-2xl shadow-xl"
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="w-10 h-10 border-2 border-primary/20 border-t-primary rounded-full animate-spin" />
            <p className="text-muted-foreground text-sm">Loading subscribers…</p>
          </div>
        ) : filtered.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-20 text-center px-4">
            <Mail className="w-10 h-10 text-muted-foreground/30 mb-3" />
            <p className="font-bold text-foreground text-base">No subscribers found</p>
            <p className="text-muted-foreground text-xs mt-1">
              {subscribers.length === 0
                ? "Newsletter subscribers will appear here once visitors sign up in the footer."
                : "Try adjusting your search query."}
            </p>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-sm">
              <thead>
                <tr className="border-b border-border bg-muted/20">
                  {["Email", "Date Subscribed", "Status"].map((h) => (
                    <th
                      key={h}
                      className="text-left text-[11px] font-bold text-muted-foreground uppercase tracking-wider px-5 py-3 whitespace-nowrap"
                    >
                      {h}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {filtered.map((subscriber) => {
                  const isActive = (subscriber.status || "active").toLowerCase() === "active";
                  return (
                    <tr
                      key={subscriber.id}
                      className="border-b border-border/50 hover:bg-muted/30 transition-colors"
                    >
                      <td className="px-5 py-4 font-semibold text-foreground">
                        <div className="flex items-center gap-2">
                          <Mail className="w-4 h-4 text-primary shrink-0" />
                          <span>{subscriber.email}</span>
                        </div>
                      </td>

                      <td className="px-5 py-4 text-muted-foreground text-xs whitespace-nowrap">
                        <div className="flex items-center gap-1.5">
                          <CalendarDays className="w-3.5 h-3.5 text-muted-foreground/70" />
                          <span>
                            {new Date(subscriber.createdAt).toLocaleDateString("en-GB", {
                              day: "numeric",
                              month: "short",
                              year: "numeric",
                            })}
                          </span>
                        </div>
                      </td>

                      <td className="px-5 py-4 whitespace-nowrap">
                        <span
                          className={`inline-flex items-center gap-1.5 px-2.5 py-1 rounded-full text-xs font-bold capitalize ${
                            isActive
                              ? "bg-emerald-500/15 text-emerald-500 dark:text-emerald-400"
                              : "bg-muted text-muted-foreground"
                          }`}
                        >
                          <CheckCircle2 className="w-3.5 h-3.5" />
                          <span>{subscriber.status || "active"}</span>
                        </span>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </motion.div>
    </div>
  );
}
