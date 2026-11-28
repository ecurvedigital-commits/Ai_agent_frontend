import { useNavigate, useLocation } from "react-router-dom";
import {
  Target,
  MessageSquareText,
  Mail,
  Send,
  Bot,
  Sparkles,
  Radio,
  LogOut,
  ChartNoAxesCombined,
  FileText,
} from "lucide-react";
import logo from "../assets/logo.png";

export default function Sidebar({ onCloseMobile }) {
  const navigate = useNavigate();
  const location = useLocation();

  const handleNavClick = (path) => {
    navigate(path);
    if (onCloseMobile) onCloseMobile();
  };

  const isActive = (path) => location.pathname === path;

  return (
    <div className="w-64 h-full bg-white border-r border-slate-200/80 flex flex-col justify-between shrink-0 select-none shadow-[2px_0_15px_rgba(0,0,0,0.02)]">
      <div>
        <div className="p-4 border-b border-slate-100 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <div className="p-1 rounded-xl bg-slate-50 border border-slate-100 shadow-2xs">
              <img
                src={logo}
                alt="ECURVE Logo"
                className="h-7 w-auto object-contain"
              />
            </div>
            <div>
              <h2 className="text-xs font-extrabold text-slate-900 tracking-tight leading-none">
                ECURVE AI
              </h2>
              <p className="text-[10px] font-mono text-cyan-600 mt-0.5 font-semibold">
                ROBOTICS OS v2.6
              </p>
            </div>
          </div>
          <span className="relative flex h-2 w-2">
            <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
            <span className="relative inline-flex rounded-full h-2 w-2 bg-emerald-500"></span>
          </span>
        </div>

        <div className="mx-3 mt-3 p-3 bg-gradient-to-r from-cyan-500/10 via-blue-500/10 to-indigo-500/10 border border-cyan-200/80 rounded-xl relative overflow-hidden">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <div className="w-6 h-6 rounded-lg bg-cyan-600 text-white flex items-center justify-center shadow-xs">
                <Bot className="w-3.5 h-3.5" />
              </div>
              <div>
                <p className="text-xs font-bold text-slate-900 leading-tight">
                  Hunter Agent
                </p>
                <p className="text-[10px] text-cyan-700 font-mono">
                  Meta & SMTP Synced
                </p>
              </div>
            </div>
            <Sparkles
              className="w-4 h-4 text-cyan-600 animate-spin"
              style={{ animationDuration: "4s" }}
            />
          </div>
        </div>

        <nav className="p-3 space-y-1 mt-2">
          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick("/outreach-stats");
            }}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition cursor-pointer ${
              isActive("/outreach-stats")
                ? "bg-slate-900 text-white shadow-xs font-semibold"
                : "text-slate-600 hover:bg-slate-100/80 font-medium"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <ChartNoAxesCombined
                className={`w-4 h-4 ${
                  isActive("/outreach-stats")
                    ? "text-cyan-400"
                    : "text-cyan-500"
                }`}
              />
              <span>Outreach Stats</span>
            </div>
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold border ${
                isActive("/outreach-stats")
                  ? "bg-cyan-500/20 text-cyan-300 border-transparent"
                  : "bg-cyan-50 text-cyan-700 border-cyan-200"
              }`}
            >
              DATA
            </span>
          </a>

          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick("/dashboard");
            }}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition cursor-pointer ${
              isActive("/dashboard")
                ? "bg-slate-900 text-white shadow-xs font-semibold"
                : "text-slate-600 hover:bg-slate-100/80 font-medium"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Target
                className={`w-4 h-4 ${
                  isActive("/dashboard") ? "text-cyan-400" : "text-cyan-500"
                }`}
              />
              <span>Lead Intelligence</span>
            </div>
            <span
              className={`text-[10px] px-1.5 py-0.5 rounded font-mono font-bold ${
                isActive("/dashboard")
                  ? "bg-cyan-500/20 text-cyan-300"
                  : "bg-cyan-50 text-cyan-700"
              }`}
            >
              APP
            </span>
          </a>

          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick("/whatsapp-callback");
            }}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition cursor-pointer ${
              isActive("/whatsapp-callback")
                ? "bg-slate-900 text-white shadow-xs font-semibold"
                : "text-slate-600 hover:bg-slate-100/80 font-medium"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <MessageSquareText
                className={`w-4 h-4 ${
                  isActive("/whatsapp-callback")
                    ? "text-emerald-400"
                    : "text-emerald-500"
                }`}
              />
              <span>WhatsApp Callback</span>
            </div>
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold border ${
                isActive("/whatsapp-callback")
                  ? "bg-emerald-500/20 text-emerald-300 border-transparent"
                  : "bg-emerald-50 text-emerald-700 border-emerald-200"
              }`}
            >
              INBOX
            </span>
          </a>

          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick("/sent-emails");
            }}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition cursor-pointer ${
              isActive("/sent-emails")
                ? "bg-slate-900 text-white shadow-xs font-semibold"
                : "text-slate-600 hover:bg-slate-100/80 font-medium"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Mail
                className={`w-4 h-4 ${
                  isActive("/sent-emails")
                    ? "text-indigo-400"
                    : "text-indigo-500"
                }`}
              />
              <span>Sent Emails</span>
            </div>
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold border ${
                isActive("/sent-emails")
                  ? "bg-indigo-500/20 text-indigo-300 border-transparent"
                  : "bg-indigo-50 text-indigo-700 border-indigo-200"
              }`}
            >
              OUTBOX
            </span>
          </a>

          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick("/sent-whatsapp");
            }}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition cursor-pointer ${
              isActive("/sent-whatsapp")
                ? "bg-slate-900 text-white shadow-xs font-semibold"
                : "text-slate-600 hover:bg-slate-100/80 font-medium"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <Send
                className={`w-4 h-4 ${
                  isActive("/sent-whatsapp") ? "text-teal-400" : "text-teal-500"
                }`}
              />
              <span>Sent WhatsApp</span>
            </div>
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold border ${
                isActive("/sent-whatsapp")
                  ? "bg-teal-500/20 text-teal-300 border-transparent"
                  : "bg-teal-50 text-teal-700 border-teal-200"
              }`}
            >
              SENT
            </span>
          </a>

          <a
            href="#"
            onClick={(e) => {
              e.preventDefault();
              handleNavClick("/invoices");
            }}
            className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs transition cursor-pointer ${
              isActive("/invoices")
                ? "bg-slate-900 text-white shadow-xs font-semibold"
                : "text-slate-600 hover:bg-slate-100/80 font-medium"
            }`}
          >
            <div className="flex items-center gap-2.5">
              <FileText
                className={`w-4 h-4 ${
                  isActive("/invoices") ? "text-cyan-400" : "text-cyan-500"
                }`}
              />
              <span>Invoices</span>
            </div>
            <span
              className={`text-[9px] px-1.5 py-0.5 rounded font-mono font-bold border ${
                isActive("/invoices")
                  ? "bg-cyan-500/20 text-cyan-300 border-transparent"
                  : "bg-cyan-50 text-cyan-700 border-cyan-200"
              }`}
            >
              BILLING
            </span>
          </a>
        </nav>
      </div>

      <div className="p-3 border-t border-slate-100">
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/80 mb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs shadow-xs">
              AI
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-slate-800 leading-tight">
                Operator 01
              </p>
              <p className="text-[10px] text-slate-400 font-mono">ecurve.ai</p>
            </div>
          </div>
          <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
        </div>

        <button
          onClick={() => navigate("/login")}
          className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-rose-600 hover:bg-rose-50 rounded-xl transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Sign Out Session</span>
        </button>
      </div>
    </div>
  );
}
