import { useEffect, useMemo, useState } from "react";
import {
  AlertCircle,
  BarChart3,
  CalendarDays,
  Clock3,
  Mail,
  Menu,
  MessageCircle,
  RefreshCw,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import { fetchOutreachStats } from "../../services/leadService";

const getDateForTimezone = (date, timezone) => {
  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: timezone,
    year: "numeric",
    month: "2-digit",
    day: "2-digit",
  }).formatToParts(date);
  const values = Object.fromEntries(parts.map(({ type, value }) => [type, value]));
  return `${values.year}-${values.month}-${values.day}`;
};

const getInitialDates = () => {
  const timezone = Intl.DateTimeFormat().resolvedOptions().timeZone || "Asia/Kolkata";
  const today = getDateForTimezone(new Date(), timezone);
  return {
    timezone,
    from: `${today.slice(0, 7)}-01`,
    to: today,
  };
};

const readCount = (value) => {
  if (typeof value === "number") return Number.isFinite(value) ? value : 0;
  if (typeof value === "string" && value.trim() !== "") {
    const parsed = Number(value);
    return Number.isFinite(parsed) ? parsed : 0;
  }
  if (value && typeof value === "object") {
    return readCount(value.count ?? value.total ?? value.value);
  }
  return 0;
};

const getChannelCounts = (item = {}) => ({
  email: readCount(item.email),
  whatsapp: readCount(item.whatsapp),
});

const formatDate = (date) => {
  if (!date) return "—";
  const parsed = new Date(`${date}T12:00:00`);
  return Number.isNaN(parsed.getTime())
    ? String(date)
    : parsed.toLocaleDateString(undefined, { month: "short", day: "numeric" });
};

const normalizeBreakdown = (value, labelKeys) => {
  if (Array.isArray(value)) {
    return value.map((item, index) => ({
      label:
        labelKeys.map((key) => item?.[key]).find(Boolean) ||
        `Item ${index + 1}`,
      ...getChannelCounts(item),
    }));
  }
  if (!value || typeof value !== "object") return [];
  return Object.entries(value).map(([label, counts]) => ({
    label,
    ...getChannelCounts(counts),
  }));
};

const getDateDifference = (from, to) => {
  const start = Date.parse(`${from}T00:00:00Z`);
  const end = Date.parse(`${to}T00:00:00Z`);
  return Number.isFinite(start) && Number.isFinite(end)
    ? Math.round((end - start) / 86400000)
    : NaN;
};

function SummaryCard({ title, stats, icon: Icon, accent }) {
  return (
    <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
      <div className="mb-3 flex items-center justify-between">
        <p className="text-xs font-semibold uppercase tracking-wider text-slate-500">
          {title}
        </p>
        <span className={`rounded-xl p-2 ${accent}`}>
          <Icon className="h-4 w-4" />
        </span>
      </div>
      <p className="text-2xl font-extrabold tracking-tight text-slate-900">
        {stats.email + stats.whatsapp}
      </p>
      <div className="mt-2 flex flex-wrap gap-x-4 gap-y-1 text-xs text-slate-500">
        <span className="inline-flex items-center gap-1.5">
          <Mail className="h-3.5 w-3.5 text-indigo-500" />
          Email: <strong className="text-slate-700">{stats.email}</strong>
        </span>
        <span className="inline-flex items-center gap-1.5">
          <MessageCircle className="h-3.5 w-3.5 text-emerald-500" />
          WhatsApp: <strong className="text-slate-700">{stats.whatsapp}</strong>
        </span>
      </div>
    </section>
  );
}

function BreakdownTable({ title, icon: Icon, rows, emptyMessage }) {
  const maxCount = Math.max(
    1,
    ...rows.map((row) => row.email + row.whatsapp),
  );

  return (
    <section className="min-w-0 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs">
      <h2 className="mb-4 flex items-center gap-2 text-sm font-bold text-slate-900">
        <Icon className="h-4 w-4 text-cyan-600" />
        {title}
      </h2>
      {rows.length === 0 ? (
        <p className="py-6 text-center text-xs text-slate-400">{emptyMessage}</p>
      ) : (
        <div className="max-h-80 space-y-3 overflow-y-auto pr-1">
          {rows.map((row) => {
            const total = row.email + row.whatsapp;
            return (
              <div key={row.label} className="space-y-1.5">
                <div className="flex items-center justify-between gap-3 text-xs">
                  <span className="min-w-0 truncate font-medium text-slate-700">
                    {row.label}
                  </span>
                  <span className="shrink-0 font-mono text-slate-500">
                    {total}
                  </span>
                </div>
                <div className="flex h-2 overflow-hidden rounded-full bg-slate-100">
                  <span
                    className="bg-indigo-500"
                    style={{ width: `${(row.email / maxCount) * 100}%` }}
                    title={`Email: ${row.email}`}
                  />
                  <span
                    className="bg-emerald-500"
                    style={{ width: `${(row.whatsapp / maxCount) * 100}%` }}
                    title={`WhatsApp: ${row.whatsapp}`}
                  />
                </div>
                <div className="flex gap-3 text-[10px] text-slate-400">
                  <span>Email {row.email}</span>
                  <span>WhatsApp {row.whatsapp}</span>
                </div>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}

export default function OutreachStats() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [filters, setFilters] = useState(getInitialDates);
  const [appliedFilters, setAppliedFilters] = useState(getInitialDates);
  const [stats, setStats] = useState(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  useEffect(() => {
    let active = true;
    fetchOutreachStats(appliedFilters)
      .then((result) => {
        if (active) setStats(result || {});
      })
      .catch((requestError) => {
        if (active) {
          setError(
            requestError.response?.data?.message ||
              requestError.message ||
              "Unable to load outreach statistics.",
          );
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [appliedFilters]);

  const range = stats?.range || {};
  const rangeDaily = range.daily;
  const dailyRows = useMemo(
    () => (Array.isArray(rangeDaily) ? rangeDaily : []),
    [rangeDaily],
  );
  const daily = dailyRows.map((item, index) => ({
    label: item.date || item.day || item._id || `Day ${index + 1}`,
    email: readCount(item.email),
    whatsapp: readCount(item.whatsapp),
  }));
  const maxDaily = Math.max(
    1,
    ...daily.map((item) => item.email + item.whatsapp),
  );
  const rangeTotals = daily.reduce(
    (totals, item) => ({
      email: totals.email + item.email,
      whatsapp: totals.whatsapp + item.whatsapp,
    }),
    { email: 0, whatsapp: 0 },
  );

  const categoryRows = useMemo(() => {
    if (range.byCategory) {
      return normalizeBreakdown(range.byCategory, ["category", "name", "label"])
        .sort((a, b) => b.email + b.whatsapp - a.email - a.whatsapp);
    }

    const totals = new Map();
    dailyRows.forEach((day) => {
      normalizeBreakdown(day.byCategory, ["category", "name", "label"]).forEach(
        (row) => {
          const current = totals.get(row.label) || {
            label: row.label,
            email: 0,
            whatsapp: 0,
          };
          current.email += row.email;
          current.whatsapp += row.whatsapp;
          totals.set(row.label, current);
        },
      );
    });
    return [...totals.values()].sort(
      (a, b) => b.email + b.whatsapp - a.email - a.whatsapp,
    );
  }, [range.byCategory, dailyRows]);

  const hourlyRows = useMemo(() => {
    const totals = new Map();
    dailyRows.forEach((day) => {
      const entries = normalizeBreakdown(day.hours, ["hour", "time", "label"]);
      entries.forEach((row) => {
        const current = totals.get(row.label) || {
          label: row.label,
          email: 0,
          whatsapp: 0,
        };
        current.email += row.email;
        current.whatsapp += row.whatsapp;
        totals.set(row.label, current);
      });
    });
    return [...totals.values()].sort((a, b) =>
      a.label.localeCompare(b.label, undefined, { numeric: true }),
    );
  }, [dailyRows]);

  const applyFilters = (event) => {
    event.preventDefault();
    if (!filters.from || !filters.to) {
      setError("Please select both start and end dates.");
      return;
    }
    const difference = getDateDifference(filters.from, filters.to);
    if (!Number.isFinite(difference) || difference < 0) {
      setError("Start date must be on or before the end date.");
      return;
    }
    if (difference > 366) {
      setError("Date range cannot be longer than 367 days.");
      return;
    }
    setError("");
    setLoading(true);
    setAppliedFilters({ ...filters });
  };

  const refreshStats = () => {
    setError("");
    setLoading(true);
    setAppliedFilters({ ...appliedFilters });
  };

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-slate-50 font-sans">
      <div className="hidden h-full shrink-0 lg:block">
        <Sidebar />
      </div>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] bg-white shadow-2xl">
            <Sidebar onCloseMobile={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      <main className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-3 py-3 sm:px-6 sm:py-4">
          <div className="flex min-w-0 items-center gap-2">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50 text-cyan-700">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                Outreach Statistics
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Daily channel activity and category breakdown
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={refreshStats}
            disabled={loading}
            className="flex shrink-0 items-center gap-2 rounded-xl border border-slate-200 bg-white px-2.5 py-2 text-xs font-semibold text-slate-700 shadow-xs transition hover:bg-slate-50 disabled:opacity-50 sm:px-3.5"
          >
            <RefreshCw
              className={`h-3.5 w-3.5 text-slate-500 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh</span>
          </button>
        </header>

        <div className="min-w-0 flex-1 space-y-4 overflow-y-auto p-3 sm:space-y-5 sm:p-6">
          <form
            onSubmit={applyFilters}
            className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:flex-row sm:items-end"
          >
            <label className="flex-1 text-xs font-semibold text-slate-600">
              From
              <input
                type="date"
                value={filters.from}
                onChange={(event) =>
                  setFilters({ ...filters, from: event.target.value })
                }
                className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-500"
              />
            </label>
            <label className="flex-1 text-xs font-semibold text-slate-600">
              To
              <input
                type="date"
                value={filters.to}
                onChange={(event) =>
                  setFilters({ ...filters, to: event.target.value })
                }
                className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-500"
              />
            </label>
            <label className="flex-1 text-xs font-semibold text-slate-600">
              Timezone
              <input
                type="text"
                value={filters.timezone}
                onChange={(event) =>
                  setFilters({ ...filters, timezone: event.target.value })
                }
                placeholder="Asia/Kolkata"
                className="mt-1.5 block w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2.5 text-sm text-slate-800 outline-none focus:border-cyan-500"
              />
            </label>
            <button
              type="submit"
              disabled={loading}
              className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-4 py-2.5 text-xs font-bold text-white transition hover:bg-slate-700 disabled:opacity-50"
            >
              <CalendarDays className="h-4 w-4" />
              Apply range
            </button>
          </form>

          {error && (
            <div
              role="alert"
              className="flex items-start gap-2 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700"
            >
              <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" />
              <span>{error}</span>
            </div>
          )}

          {loading && !stats ? (
            <div className="rounded-2xl border border-slate-200 bg-white p-10 text-center text-sm text-slate-500">
              Loading outreach statistics…
            </div>
          ) : !stats && error ? null : (
            <>
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 xl:grid-cols-4">
                <SummaryCard
                  title="Today"
                  stats={getChannelCounts(stats?.today)}
                  icon={CalendarDays}
                  accent="bg-cyan-50 text-cyan-600"
                />
                <SummaryCard
                  title="This week"
                  stats={getChannelCounts(stats?.weekly)}
                  icon={BarChart3}
                  accent="bg-indigo-50 text-indigo-600"
                />
                <SummaryCard
                  title="This month"
                  stats={getChannelCounts(stats?.monthly)}
                  icon={Mail}
                  accent="bg-emerald-50 text-emerald-600"
                />
                <SummaryCard
                  title="Selected range"
                  stats={rangeTotals}
                  icon={MessageCircle}
                  accent="bg-violet-50 text-violet-600"
                />
              </div>

              <section className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-xs sm:p-5">
                <div className="mb-4 flex flex-wrap items-center justify-between gap-2">
                  <div>
                    <h2 className="text-sm font-bold text-slate-900">
                      Daily outreach
                    </h2>
                    <p className="mt-1 text-xs text-slate-500">
                      {appliedFilters.from} – {appliedFilters.to} ·{" "}
                      {appliedFilters.timezone}
                    </p>
                  </div>
                  <div className="flex gap-3 text-[11px] font-medium text-slate-500">
                    <span className="inline-flex items-center gap-1.5">
                      <i className="h-2.5 w-2.5 rounded-full bg-indigo-500" />
                      Email
                    </span>
                    <span className="inline-flex items-center gap-1.5">
                      <i className="h-2.5 w-2.5 rounded-full bg-emerald-500" />
                      WhatsApp
                    </span>
                  </div>
                </div>
                {daily.length === 0 ? (
                  <p className="py-10 text-center text-xs text-slate-400">
                    No daily statistics available for this range.
                  </p>
                ) : (
                  <div className="flex min-h-48 items-end gap-2 overflow-x-auto border-b border-slate-100 pb-2">
                    {daily.map((day) => {
                      const total = day.email + day.whatsapp;
                      const height = total
                        ? Math.max(5, (total / maxDaily) * 100)
                        : 2;
                      const emailHeight = total
                        ? (day.email / total) * height
                        : 0;
                      const whatsappHeight = total
                        ? (day.whatsapp / total) * height
                        : 0;
                      return (
                        <div
                          key={day.label}
                          className="flex h-44 min-w-10 flex-col items-center justify-end gap-1"
                          title={`${day.label}: Email ${day.email}, WhatsApp ${day.whatsapp}`}
                        >
                          <span className="text-[9px] font-semibold text-slate-500">
                            {total || ""}
                          </span>
                          <div
                            className="flex w-5 flex-col justify-end overflow-hidden rounded-t-md bg-slate-100"
                            style={{ height: `${height}%` }}
                          >
                            <span
                              className="block bg-emerald-500"
                              style={{ height: `${whatsappHeight}%` }}
                            />
                            <span
                              className="block bg-indigo-500"
                              style={{ height: `${emailHeight}%` }}
                            />
                          </div>
                          <span className="w-full truncate text-center text-[9px] text-slate-400">
                            {formatDate(day.label)}
                          </span>
                        </div>
                      );
                    })}
                  </div>
                )}
              </section>

              <div className="grid grid-cols-1 gap-4 xl:grid-cols-2">
                <BreakdownTable
                  title="Category breakdown"
                  icon={BarChart3}
                  rows={categoryRows}
                  emptyMessage="No category breakdown available for this range."
                />
                <BreakdownTable
                  title="Hourly breakdown"
                  icon={Clock3}
                  rows={hourlyRows}
                  emptyMessage="No hourly breakdown available for this range."
                />
              </div>
            </>
          )}
        </div>
      </main>
    </div>
  );
}
