import React, { useState, useEffect } from "react";
import Sidebar from "../components/Sidebar";
import { getWhatsAppSentHistory } from "../../services/leadService";
import {
  Send,
  Phone,
  Search,
  RefreshCw,
  CheckCircle2,
  Calendar,
  User,
  MessageSquare,
  Hash,
  Copy,
  Check,
  X,
  ExternalLink,
  Eye,
  Image as ImageIcon,
  ChevronLeft,
  ChevronRight,
  Menu,
} from "lucide-react";

export default function SentWhatsApp() {
  const itemsPerPage = 10;
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [logs, setLogs] = useState([]);
  const [totalCount, setTotalCount] = useState(0);
  const [uniqueCount, setUniqueCount] = useState(0);
  const [loading, setLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const [selectedLog, setSelectedLog] = useState(null);
  const [copiedPhone, setCopiedPhone] = useState(null);
  const [copiedMsg, setCopiedMsg] = useState(false);
  const deliveryStatusCount = logs.filter(
    (item) => item.deliveryStatus || item.delivery_status,
  ).length;

  const fetchHistory = async () => {
    setLoading(true);
    const res = await getWhatsAppSentHistory();
    if (res && res.success) {
      setLogs(res.data || []);
      setTotalCount(res.totalSentCount || 0);
      setUniqueCount(res.uniqueNumbersCount || 0);
    } else {
      setLogs([]);
      setTotalCount(0);
      setUniqueCount(0);
    }
    setCurrentPage(1);
    setLoading(false);
  };

  useEffect(() => {
    fetchHistory();
  }, []);

  const handleCopy = (text, type) => {
    navigator.clipboard.writeText(text);
    if (type === "phone") {
      setCopiedPhone(text);
      setTimeout(() => setCopiedPhone(null), 2000);
    } else if (type === "msg") {
      setCopiedMsg(true);
      setTimeout(() => setCopiedMsg(false), 2000);
    }
  };

  const filteredLogs = logs.filter((item) => {
    const query = searchQuery.toLowerCase();
    const phone = item.phone || "";
    const name = item.name || "";
    const message = item.message || "";
    return (
      phone.toLowerCase().includes(query) ||
      name.toLowerCase().includes(query) ||
      message.toLowerCase().includes(query)
    );
  });
  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );
  const firstVisibleLog =
    filteredLogs.length === 0 ? 0 : (currentPage - 1) * itemsPerPage + 1;
  const lastVisibleLog = Math.min(
    currentPage * itemsPerPage,
    filteredLogs.length,
  );

  return (
    <div className="flex h-dvh w-full bg-slate-50 overflow-hidden font-sans">
      <div className="hidden lg:block h-full shrink-0">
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
          <div className="relative z-10 w-72 max-w-[85vw] h-full bg-white shadow-2xl">
            <Sidebar onCloseMobile={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      <main className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        <header className="bg-white border-b border-slate-200/80 px-3 sm:px-6 py-3 sm:py-4 flex items-center justify-between gap-3 shrink-0">
          <div className="min-w-0">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setMobileMenuOpen(true)}
                aria-label="Open navigation menu"
                className="lg:hidden p-2 -ml-2 text-slate-700 hover:bg-slate-100 rounded-xl"
              >
                <Menu className="w-5 h-5" />
              </button>
              <div className="w-8 h-8 rounded-lg bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600">
                <Send className="w-4 h-4" />
              </div>
              <div className="min-w-0">
                <h1 className="text-sm sm:text-base font-bold text-slate-900 tracking-tight truncate">
                  WhatsApp Outbox History
                </h1>
                <p className="text-xs text-slate-500 hidden sm:block">
                  Dispatch history with delivery status reported by Meta
                </p>
              </div>
            </div>
          </div>

          <button
            onClick={fetchHistory}
            disabled={loading}
            className="flex items-center gap-2 px-2.5 sm:px-3.5 py-2 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-50 transition cursor-pointer shadow-xs disabled:opacity-50 shrink-0"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-slate-500 ${loading ? "animate-spin" : ""}`}
            />
            <span>Refresh Logs</span>
          </button>
        </header>

        <div className="flex-1 min-w-0 overflow-y-auto p-3 sm:p-6 space-y-4 sm:space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-teal-50 border border-teal-100 flex items-center justify-center text-teal-600 shrink-0">
                <CheckCircle2 className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Total Dispatched
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {totalCount}
                </p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-cyan-50 border border-cyan-100 flex items-center justify-center text-cyan-600 shrink-0">
                <Hash className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Unique Contacts
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {uniqueCount}
                </p>
              </div>
            </div>

            <div className="bg-white p-4 rounded-2xl border border-slate-200/80 shadow-2xs flex items-center gap-4">
              <div className="w-11 h-11 rounded-xl bg-emerald-50 border border-emerald-100 flex items-center justify-center text-emerald-600 shrink-0">
                <Phone className="w-5 h-5" />
              </div>
              <div>
                <p className="text-xs font-semibold text-slate-500 uppercase tracking-wider">
                  Delivery Status Available
                </p>
                <p className="text-2xl font-extrabold text-slate-900 mt-0.5">
                  {deliveryStatusCount}
                </p>
              </div>
            </div>
          </div>

          <div className="bg-white rounded-2xl border border-slate-200/80 shadow-2xs overflow-hidden flex flex-col">
            <div className="p-4 border-b border-slate-100 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
              <div className="relative flex-1 max-w-md">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-1/2 -translate-y-1/2" />
                <input
                  type="text"
                  placeholder="Search by phone, name or message..."
                  value={searchQuery}
                  onChange={(e) => {
                    setSearchQuery(e.target.value);
                    setCurrentPage(1);
                  }}
                  className="w-full pl-9 pr-4 py-2 text-xs bg-slate-50 border border-slate-200 rounded-xl focus:outline-none focus:border-teal-500 focus:bg-white transition"
                />
              </div>

              <div className="text-xs text-slate-500 font-medium">
                Showing {firstVisibleLog}-{lastVisibleLog} of{" "}
                {filteredLogs.length} entries
              </div>
            </div>

            <div className="hidden md:block overflow-x-auto">
              <table className="w-full text-left text-xs text-slate-600">
                <thead className="bg-slate-50/75 border-b border-slate-100 text-[11px] font-semibold text-slate-500 uppercase tracking-wider">
                  <tr>
                    <th className="py-3 px-4">Contact Phone</th>
                    <th className="py-3 px-4">Recipient Name</th>
                    <th className="py-3 px-4">Dispatched Message</th>
                    <th className="py-3 px-4">Media</th>
                    <th className="py-3 px-4">Delivery Status</th>
                    <th className="py-3 px-4 text-right">Sent Timestamp</th>
                    <th className="py-3 px-4 text-center">Action</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 font-medium">
                  {loading ? (
                    <tr>
                      <td
                        colSpan="7"
                        className="text-center py-12 text-slate-400"
                      >
                        <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-teal-600" />
                        Loading dispatch records...
                      </td>
                    </tr>
                  ) : filteredLogs.length === 0 ? (
                    <tr>
                      <td
                        colSpan="7"
                        className="text-center py-12 text-slate-400"
                      >
                        No WhatsApp message records found.
                      </td>
                    </tr>
                  ) : (
                    paginatedLogs.map((log) => (
                      <tr
                        key={log._id}
                        className="hover:bg-slate-50/80 transition"
                      >
                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2">
                            <div className="w-7 h-7 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center shrink-0">
                              <Phone className="w-3.5 h-3.5" />
                            </div>
                            <span className="font-mono font-semibold text-slate-900">
                              {log.phone}
                            </span>
                            <button
                              onClick={() => handleCopy(log.phone, "phone")}
                              className="text-slate-400 hover:text-slate-600 p-1 rounded transition cursor-pointer"
                              title="Copy Number"
                            >
                              {copiedPhone === log.phone ? (
                                <Check className="w-3 h-3 text-emerald-600" />
                              ) : (
                                <Copy className="w-3 h-3" />
                              )}
                            </button>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="flex items-center gap-2 text-slate-800">
                            <User className="w-3.5 h-3.5 text-slate-400 shrink-0" />
                            <span className="font-semibold truncate max-w-[140px]">
                              {log.name || "N/A"}
                            </span>
                          </div>
                        </td>

                        <td className="py-3.5 px-4 max-w-xs">
                          <div
                            onClick={() => setSelectedLog(log)}
                            className="flex items-start gap-1.5 text-slate-600 cursor-pointer group"
                          >
                            <MessageSquare className="w-3.5 h-3.5 text-slate-400 mt-0.5 shrink-0 group-hover:text-teal-600 transition" />
                            <p className="line-clamp-2 leading-relaxed group-hover:text-teal-900 transition">
                              {log.message || "Outreach Pitch"}
                            </p>
                          </div>
                        </td>

                        <td className="py-3.5 px-4">
                          {log.mediaUrl ? (
                            <a
                              href={log.mediaUrl}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:text-teal-700 bg-teal-50 px-2 py-1 rounded-lg border border-teal-100"
                            >
                              <ImageIcon className="w-3 h-3" />
                              View
                            </a>
                          ) : (
                            <span className="text-slate-400 text-[11px]">
                              None
                            </span>
                          )}
                        </td>

                        <td className="py-3.5 px-4">
                          <div className="space-y-1">
                            <span
                              className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold border ${
                                ["delivered", "read"].includes(
                                  String(
                                    log.deliveryStatus ||
                                      log.delivery_status ||
                                      "",
                                  ).toLowerCase(),
                                )
                                  ? "bg-emerald-50 text-emerald-700 border-emerald-200"
                                  : ["failed", "undelivered"].includes(
                                        String(
                                          log.deliveryStatus ||
                                            log.delivery_status ||
                                            "",
                                        ).toLowerCase(),
                                      )
                                    ? "bg-rose-50 text-rose-700 border-rose-200"
                                    : "bg-slate-50 text-slate-600 border-slate-200"
                              }`}
                            >
                              <CheckCircle2 className="w-3 h-3" />
                              {log.deliveryStatus ||
                                log.delivery_status ||
                                "Status unavailable"}
                            </span>
                            {(log.deliveryErrors || log.delivery_errors) && (
                              <p className="max-w-48 text-[10px] text-rose-600">
                                {typeof (log.deliveryErrors ||
                                  log.delivery_errors) === "string"
                                  ? log.deliveryErrors || log.delivery_errors
                                  : JSON.stringify(
                                      log.deliveryErrors ||
                                        log.delivery_errors,
                                    )}
                              </p>
                            )}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-right">
                          <div className="inline-flex items-center gap-1.5 text-slate-400 font-mono text-[11px]">
                            <Calendar className="w-3 h-3" />
                            {log.createdAt
                              ? new Date(log.createdAt).toLocaleString(
                                  "en-IN",
                                  {
                                    day: "2-digit",
                                    month: "short",
                                    year: "numeric",
                                    hour: "2-digit",
                                    minute: "2-digit",
                                  },
                                )
                              : "N/A"}
                          </div>
                        </td>

                        <td className="py-3.5 px-4 text-center">
                          <button
                            onClick={() => setSelectedLog(log)}
                            className="p-1.5 rounded-lg bg-slate-100 hover:bg-teal-50 text-slate-600 hover:text-teal-600 transition cursor-pointer"
                            title="View Full Details"
                          >
                            <Eye className="w-3.5 h-3.5" />
                          </button>
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
            <div className="md:hidden divide-y divide-slate-100">
              {loading ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  <RefreshCw className="w-6 h-6 animate-spin mx-auto mb-2 text-teal-600" />
                  Loading dispatch records...
                </div>
              ) : filteredLogs.length === 0 ? (
                <div className="py-10 text-center text-xs text-slate-400">
                  No WhatsApp message records found.
                </div>
              ) : (
                paginatedLogs.map((log) => (
                  <article key={log._id} className="p-4 space-y-3">
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="text-sm font-bold text-slate-900 truncate">
                          {log.name || "N/A"}
                        </p>
                        <div className="flex items-center gap-1.5 mt-1">
                          <Phone className="w-3.5 h-3.5 text-teal-600 shrink-0" />
                          <span className="text-xs font-mono text-slate-700">
                            {log.phone}
                          </span>
                          <button
                            type="button"
                            onClick={() => handleCopy(log.phone, "phone")}
                            aria-label="Copy phone number"
                            className="p-1 text-slate-400 hover:text-slate-700"
                          >
                            {copiedPhone === log.phone ? (
                              <Check className="w-3.5 h-3.5 text-emerald-600" />
                            ) : (
                              <Copy className="w-3.5 h-3.5" />
                            )}
                          </button>
                        </div>
                      </div>
                      <span
                        className="inline-flex items-center gap-1 px-2 py-1 rounded-full text-[10px] font-bold border shrink-0 bg-slate-50 text-slate-600 border-slate-200"
                      >
                        {log.deliveryStatus ||
                          log.delivery_status ||
                          "Status unavailable"}
                      </span>
                    </div>
                    {(log.deliveryErrors || log.delivery_errors) && (
                      <p className="text-[11px] text-rose-600">
                        {typeof (log.deliveryErrors || log.delivery_errors) ===
                        "string"
                          ? log.deliveryErrors || log.delivery_errors
                          : JSON.stringify(
                              log.deliveryErrors || log.delivery_errors,
                            )}
                      </p>
                    )}

                    <button
                      type="button"
                      onClick={() => setSelectedLog(log)}
                      className="block w-full text-left text-xs leading-relaxed text-slate-600 line-clamp-3"
                    >
                      {log.message || "Outreach Pitch"}
                    </button>

                    <div className="flex items-center justify-between gap-2 text-[10px] text-slate-400">
                      <span className="inline-flex items-center gap-1 min-w-0">
                        <Calendar className="w-3 h-3 shrink-0" />
                        <span className="truncate">
                          {log.createdAt
                            ? new Date(log.createdAt).toLocaleString("en-IN", {
                                day: "2-digit",
                                month: "short",
                                year: "numeric",
                                hour: "2-digit",
                                minute: "2-digit",
                              })
                            : "N/A"}
                        </span>
                      </span>
                      <div className="flex items-center gap-2 shrink-0">
                        {log.mediaUrl && (
                          <a
                            href={log.mediaUrl}
                            target="_blank"
                            rel="noreferrer"
                            className="inline-flex items-center gap-1 text-teal-600"
                          >
                            <ImageIcon className="w-3 h-3" />
                            Media
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => setSelectedLog(log)}
                          className="inline-flex items-center gap-1 text-slate-600"
                        >
                          <Eye className="w-3.5 h-3.5" />
                          Details
                        </button>
                      </div>
                    </div>
                  </article>
                ))
              )}
            </div>
            {totalPages > 1 && (
              <div className="p-3 border-t border-slate-100 flex items-center justify-between gap-2 bg-slate-50">
                <span className="text-[10px] sm:text-xs font-medium text-slate-500">
                  Page {currentPage} of {totalPages}
                </span>
                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.max(1, page - 1))
                    }
                    disabled={currentPage === 1}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    <ChevronLeft className="w-3.5 h-3.5" />
                    Previous
                  </button>
                  <button
                    type="button"
                    onClick={() =>
                      setCurrentPage((page) => Math.min(totalPages, page + 1))
                    }
                    disabled={currentPage === totalPages}
                    className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 bg-white text-xs font-semibold text-slate-700 hover:bg-slate-100 disabled:opacity-40 disabled:cursor-not-allowed"
                  >
                    Next
                    <ChevronRight className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            )}
          </div>
        </div>
      </main>

      {selectedLog && (
        <div className="fixed inset-0 z-50 bg-slate-900/40 backdrop-blur-xs flex items-center justify-center p-4">
          <div className="bg-white rounded-2xl max-w-lg w-full max-h-[90dvh] border border-slate-200 shadow-xl overflow-hidden flex flex-col">
            <div className="px-5 py-4 border-b border-slate-100 flex items-center justify-between bg-slate-50/50">
              <div className="flex items-center gap-2.5">
                <div className="w-8 h-8 rounded-lg bg-teal-50 text-teal-600 flex items-center justify-center">
                  <MessageSquare className="w-4 h-4" />
                </div>
                <div>
                  <h3 className="text-sm font-bold text-slate-900">
                    Dispatched Outreach Pitch
                  </h3>
                  <p className="text-[11px] text-slate-400 font-mono">
                    ID: {selectedLog._id}
                  </p>
                </div>
              </div>
              <button
                onClick={() => setSelectedLog(null)}
                className="p-1 text-slate-400 hover:text-slate-600 rounded-lg hover:bg-slate-100 transition cursor-pointer"
              >
                <X className="w-4 h-4" />
              </button>
            </div>

            <div className="p-4 sm:p-5 space-y-4 text-xs overflow-y-auto">
              <div className="grid grid-cols-2 gap-3 bg-slate-50 p-3 rounded-xl border border-slate-200/60">
                <div>
                  <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                    Recipient
                  </p>
                  <p className="font-semibold text-slate-800 mt-0.5">
                    {selectedLog.name || "N/A"}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                    Phone Number
                  </p>
                  <p className="font-mono font-semibold text-teal-700 mt-0.5">
                    {selectedLog.phone}
                  </p>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                    Delivery Status
                  </p>
                  <span className="inline-block mt-0.5 font-bold text-slate-700">
                    {selectedLog.deliveryStatus ||
                      selectedLog.delivery_status ||
                      "Status unavailable"}
                  </span>
                </div>
                <div>
                  <p className="text-slate-400 text-[10px] uppercase font-bold tracking-wider">
                    Sent At
                  </p>
                  <p className="font-mono text-slate-600 mt-0.5">
                    {selectedLog.createdAt
                      ? new Date(selectedLog.createdAt).toLocaleString("en-IN")
                      : "N/A"}
                  </p>
                </div>
              </div>

              {(selectedLog.deliveryErrors ||
                selectedLog.delivery_errors) && (
                <div>
                  <p className="text-slate-500 font-bold uppercase tracking-wider text-[10px] mb-1">
                    Delivery Errors
                  </p>
                  <pre className="whitespace-pre-wrap break-words p-3 bg-rose-50 border border-rose-100 rounded-xl text-rose-700">
                    {typeof (selectedLog.deliveryErrors ||
                      selectedLog.delivery_errors) === "string"
                      ? selectedLog.deliveryErrors ||
                        selectedLog.delivery_errors
                      : JSON.stringify(
                          selectedLog.deliveryErrors ||
                            selectedLog.delivery_errors,
                          null,
                          2,
                        )}
                  </pre>
                </div>
              )}

              <div>
                <div className="flex items-center justify-between mb-1.5">
                  <p className="text-slate-500 font-bold uppercase tracking-wider text-[10px]">
                    Message Content
                  </p>
                  <button
                    onClick={() => handleCopy(selectedLog.message, "msg")}
                    className="inline-flex items-center gap-1 text-[11px] font-semibold text-teal-600 hover:text-teal-700 transition cursor-pointer"
                  >
                    {copiedMsg ? (
                      <>
                        <Check className="w-3 h-3 text-emerald-600" />
                        <span>Copied!</span>
                      </>
                    ) : (
                      <>
                        <Copy className="w-3 h-3" />
                        <span>Copy Message</span>
                      </>
                    )}
                  </button>
                </div>
                <div className="p-3.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-700 font-sans leading-relaxed whitespace-pre-wrap max-h-48 overflow-y-auto">
                  {selectedLog.message}
                </div>
              </div>

              {selectedLog.mediaUrl && (
                <div>
                  <p className="text-slate-500 font-bold uppercase tracking-wider text-[10px] mb-1">
                    Attached Media
                  </p>
                  <a
                    href={selectedLog.mediaUrl}
                    target="_blank"
                    rel="noreferrer"
                    className="inline-flex items-center gap-2 p-2 bg-teal-50 text-teal-700 rounded-xl border border-teal-200 hover:bg-teal-100 transition w-full"
                  >
                    <ExternalLink className="w-3.5 h-3.5 shrink-0" />
                    <span className="truncate">{selectedLog.mediaUrl}</span>
                  </a>
                </div>
              )}
            </div>

            <div className="px-5 py-3 border-t border-slate-100 bg-slate-50 flex justify-end">
              <button
                onClick={() => setSelectedLog(null)}
                className="px-4 py-1.5 text-xs font-semibold text-slate-700 bg-white border border-slate-200 rounded-xl hover:bg-slate-100 transition cursor-pointer"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
