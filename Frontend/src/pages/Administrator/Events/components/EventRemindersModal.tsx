import { useEffect, useState } from "react";
import { Bell, Download, Mail, X } from "lucide-react";
import { eventsService, type Event, type EventReminder } from "@/api/events.service";

interface Props {
  event: Event | null;
  onClose: () => void;
}

export default function EventRemindersModal({ event, onClose }: Props) {
  const [reminders, setReminders] = useState<EventReminder[]>([]);
  const [loading, setLoading] = useState(false);

  useEffect(() => {
    if (!event) return;
    setLoading(true);
    eventsService
      .getReminders(event.id)
      .then(setReminders)
      .catch(() => setReminders([]))
      .finally(() => setLoading(false));
  }, [event]);

  if (!event) return null;

  const handleExportCsv = () => {
    const rows = [
      ["Name", "Email", "Subscribed At"],
      ...reminders.map((r) => [
        r.fullName ?? "",
        r.email,
        new Date(r.createdAt).toISOString(),
      ]),
    ];
    const csv = rows
      .map((row) => row.map((v) => `"${String(v).replace(/"/g, '""')}"`).join(","))
      .join("\n");
    const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
    const url = URL.createObjectURL(blob);
    const a = document.createElement("a");
    a.href = url;
    a.download = `${event.title.toLowerCase().replace(/[^a-z0-9]+/g, "-")}-reminders.csv`;
    a.click();
    URL.revokeObjectURL(url);
  };

  return (
    <div
      className="fixed inset-0 z-50 grid place-items-center bg-black/65 backdrop-blur-sm p-4"
      onClick={onClose}
    >
      <div
        className="w-full max-w-2xl max-h-[82vh] flex flex-col rounded-3xl bg-card border border-border shadow-2xl overflow-hidden"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center justify-between gap-3 px-6 py-5 border-b border-border">
          <div className="flex items-center gap-3 min-w-0">
            <div className="w-10 h-10 rounded-2xl bg-primary/15 border border-primary/30 flex items-center justify-center shrink-0">
              <Bell className="w-4 h-4 text-primary" />
            </div>
            <div className="min-w-0">
              <h3 className="font-bold text-lg text-foreground truncate">{event.title}</h3>
              <p className="text-xs text-muted-foreground">
                {reminders.length} reminder {reminders.length === 1 ? "subscriber" : "subscribers"}
              </p>
            </div>
          </div>
          <div className="flex items-center gap-2 shrink-0">
            {reminders.length > 0 && (
              <button
                type="button"
                onClick={handleExportCsv}
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-xl bg-primary/10 border border-primary/25 text-primary text-xs font-bold hover:bg-primary hover:text-primary-foreground transition-colors cursor-pointer"
              >
                <Download className="w-3.5 h-3.5" />
                <span>CSV</span>
              </button>
            )}
            <button
              type="button"
              onClick={onClose}
              className="w-8 h-8 rounded-xl bg-input hover:bg-muted text-muted-foreground hover:text-foreground flex items-center justify-center cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>
          </div>
        </div>

        <div className="overflow-y-auto p-6 space-y-3">
          {loading ? (
            <p className="py-12 text-center text-sm text-muted-foreground">Loading reminders…</p>
          ) : reminders.length === 0 ? (
            <p className="py-12 text-center text-sm text-muted-foreground">
              No email reminders subscribed yet.
            </p>
          ) : (
            reminders.map((r) => (
              <div
                key={r.id}
                className="rounded-2xl bg-muted/40 border border-border p-4 flex items-center justify-between gap-3"
              >
                <div className="min-w-0">
                  <p className="font-semibold text-sm text-foreground truncate">
                    {r.fullName || "Subscriber"}
                  </p>
                  <p className="text-xs text-muted-foreground flex items-center gap-1.5 mt-0.5 truncate">
                    <Mail className="w-3.5 h-3.5 text-primary shrink-0" />
                    <span className="truncate">{r.email}</span>
                  </p>
                </div>
                <span className="text-[11px] text-muted-foreground shrink-0">
                  {new Date(r.createdAt).toLocaleDateString("en-GB", {
                    day: "numeric",
                    month: "short",
                    year: "numeric",
                  })}
                </span>
              </div>
            ))
          )}
        </div>
      </div>
    </div>
  );
}
