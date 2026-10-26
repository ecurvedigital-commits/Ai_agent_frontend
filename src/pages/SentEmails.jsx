import React, { useState, useEffect } from "react";
import {
  Mail,
  Search,
  Menu,
  X,
  CheckCircle2,
  Send,
  Loader2,
  MailOpen,
  Inbox,
  ChevronLeft,
  ChevronRight,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import { fetchOutreachHistory } from "../../services/leadService";

export default function SentEmails() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedContact, setSelectedContact] = useState(0);
  const [emailLogs, setEmailLogs] = useState([]);
  const [isLoading, setIsLoading] = useState(true);
  const [searchQuery, setSearchQuery] = useState("");

  // Pagination States
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;

  useEffect(() => {
    const loadHistory = async () => {
      setIsLoading(true);
      try {
        const rawData = await fetchOutreachHistory();
        if (!rawData || rawData.length === 0) {
          setEmailLogs([]);
          setIsLoading(false);
          return;
        }

        const grouped = {};
        rawData.forEach((item) => {
          const email = item.recipientEmail;
          if (!grouped[email]) {
            grouped[email] = {
              id: email,
              name: item.recipientName || "Unknown",
              email: email,
              sentCount: 0,
              history: [],
            };
          }
          const dateObj = new Date(item.createdAt);
          grouped[email].history.push({
            id: item._id,
            subject: item.subject || "No Subject",
            date: dateObj.toLocaleDateString("en-US", {
              month: "short",
              day: "2-digit",
              year: "numeric",
            }),
            time: dateObj.toLocaleTimeString("en-US", {
              hour: "2-digit",
              minute: "2-digit",
            }),
            status: item.status || "Sent",
          });
          grouped[email].sentCount += 1;
        });

        const formattedLogs = Object.values(grouped);
        formattedLogs.forEach((log) => {
          log.history.sort(
            (a, b) =>
              new Date(`${b.date} ${b.time}`) - new Date(`${a.date} ${a.time}`),
          );
        });

        setEmailLogs(formattedLogs);
      } catch (error) {
        console.error("Failed to load outreach history", error);
      } finally {
        setIsLoading(false);
      }
    };
    loadHistory();
  }, []);

  // Filter & Pagination Logic
  const filteredLogs = emailLogs.filter(
    (contact) =>
      contact.email.toLowerCase().includes(searchQuery.toLowerCase()) ||
      contact.name.toLowerCase().includes(searchQuery.toLowerCase()),
  );

  const totalPages = Math.ceil(filteredLogs.length / itemsPerPage);
  const paginatedLogs = filteredLogs.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage,
  );

  useEffect(() => setCurrentPage(1), [searchQuery]);

  return (
    <div className="flex h-dvh w-full bg-slate-50 overflow-hidden relative">
      {/* Desktop Sidebar */}
      <div className="hidden lg:block h-full shrink-0 z-30">
        <Sidebar />
      </div>

      {/* Mobile Sidebar Overlay */}
      {mobileMenuOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={() => setMobileMenuOpen(false)}
        />
      )}

      {/* Mobile Sidebar Drawer */}
      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 bg-white shadow-2xl transform transition-transform duration-300 ease-in-out lg:hidden flex flex-col ${mobileMenuOpen ? "translate-x-0" : "-translate-x-full"}`}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-200">
          <span className="font-extrabold text-sm text-slate-900">
            ECURVE AI Menu
          </span>
          <button
            onClick={() => setMobileMenuOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <Sidebar onCloseMobile={() => setMobileMenuOpen(false)} />
        </div>
      </div>

      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between shrink-0 gap-3">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 lg:hidden cursor-pointer transition"
              title="Open Menu"
            >
              <Menu className="w-5 h-5" />
            </button>
            <h1 className="text-sm font-bold text-slate-900">
              Email Outreach Logs
            </h1>
          </div>
        </header>

        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden p-3 lg:p-6 gap-4 lg:gap-6">
          {/* Left Panel */}
          <div className="w-full lg:w-80 bg-white border border-slate-200/80 rounded-2xl flex flex-col overflow-hidden shadow-xs h-[35vh] min-h-56 lg:h-auto shrink-0">
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {isLoading ? (
                <div className="p-4 text-center text-xs">Loading...</div>
              ) : paginatedLogs.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  No logs found
                </div>
              ) : (
                paginatedLogs.map((contact, idx) => (
                  <div
                    key={contact.id}
                    onClick={() => setSelectedContact(idx)}
                    className={`p-3.5 cursor-pointer ${selectedContact === idx ? "bg-indigo-50/60 border-l-4 border-indigo-600" : "hover:bg-slate-50"}`}
                  >
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-900 truncate">
                        {contact.name}
                      </h4>
                      <span className="text-[10px] bg-indigo-100 text-indigo-700 px-1.5 py-0.5 rounded font-mono font-bold">
                        Sent: {contact.sentCount}
                      </span>
                    </div>
                    <p className="text-[11px] text-slate-500 font-mono mt-0.5 truncate">
                      {contact.email}
                    </p>
                  </div>
                ))
              )}
            </div>

            {/* Pagination */}
            {totalPages > 1 && (
              <div className="p-2 border-t border-slate-100 flex items-center justify-between bg-slate-50">
                <button
                  onClick={() => setCurrentPage((p) => Math.max(1, p - 1))}
                  disabled={currentPage === 1}
                  className="p-1.5 rounded-lg hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronLeft className="w-4 h-4" />
                </button>
                <span className="text-[10px] font-bold text-slate-600">
                  Page {currentPage} / {totalPages}
                </span>
                <button
                  onClick={() =>
                    setCurrentPage((p) => Math.min(totalPages, p + 1))
                  }
                  disabled={currentPage === totalPages}
                  className="p-1.5 rounded-lg hover:bg-slate-200 disabled:opacity-30 cursor-pointer"
                >
                  <ChevronRight className="w-4 h-4" />
                </button>
              </div>
            )}
          </div>

          {/* Right Panel */}
          <div className="flex-1 min-h-[50vh] lg:min-h-0 bg-white border border-slate-200/80 rounded-2xl flex flex-col overflow-hidden shadow-xs relative h-[55vh] lg:h-auto shrink-0 lg:shrink">
            {filteredLogs.length > 0 ? (
              <>
                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white shrink-0">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-indigo-600 to-purple-600 text-white flex items-center justify-center font-bold text-xs shrink-0">
                      {filteredLogs[selectedContact]?.name.charAt(0)}
                    </div>
                    <div className="truncate">
                      <h3 className="text-xs font-bold text-slate-900 truncate">
                        {filteredLogs[selectedContact]?.name}
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono truncate">
                        {filteredLogs[selectedContact]?.email}
                      </p>
                    </div>
                  </div>
                </div>
                <div className="flex-1 overflow-y-auto p-4 space-y-4 bg-slate-50/50">
                  {filteredLogs[selectedContact]?.history.map((email) => (
                    <div
                      key={email.id}
                      className="bg-white border border-slate-200/80 rounded-xl p-4 shadow-2xs flex flex-col sm:flex-row justify-between items-start sm:items-center gap-2"
                    >
                      <div>
                        <p className="text-xs font-bold text-slate-900">
                          {email.subject}
                        </p>
                        <p className="text-[10px] text-slate-400 font-mono mt-0.5">
                          {email.date} • {email.time}
                        </p>
                      </div>
                      <span
                        className={`text-[10px] font-bold px-2 py-1 rounded-md shrink-0 ${email.status === "Success" ? "bg-indigo-50 text-indigo-700" : "bg-slate-100 text-slate-600"}`}
                      >
                        {email.status === "Success"
                          ? "Delivered"
                          : email.status}
                      </span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              <div className="flex flex-col items-center justify-center h-full text-slate-400">
                <Inbox className="w-12 h-12 mb-2" />{" "}
                <p className="text-xs">No history found</p>
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
