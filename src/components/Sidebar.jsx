import React from "react";
import { useNavigate, useLocation } from "react-router-dom";
import {
  LayoutDashboard,
  Target,
  Users,
  Bot,
  BarChart3,
  Settings,
  LogOut,
  Radio,
  Sparkles,
} from "lucide-react";
import logo from "../assets/logo.png";

export default function Sidebar() {
  const navigate = useNavigate();
  const location = useLocation();

  const menuItems = [
    { name: "Lead Generation", icon: Target, path: "/dashboard", active: true },
    { name: "Extracted Prospects", icon: Users, path: "#", badge: "128" },
    { name: "AI Outreach Agent", icon: Bot, path: "#", badge: "Active" },
    { name: "Analytics & ROI", icon: BarChart3, path: "#" },
    { name: "API & Integrations", icon: LayoutDashboard, path: "#" },
    { name: "Agent Settings", icon: Settings, path: "#" },
  ];

  return (
    <aside className="w-64 h-screen bg-white border-r border-slate-200 flex flex-col justify-between shrink-0 select-none">
      <div>
        {/* Logo Section */}
        <div className="p-5 border-b border-slate-100 flex items-center gap-3">
          <img
            src={logo}
            alt="ECURVE Logo"
            className="h-8 w-auto object-contain"
          />
          <div>
            <h2 className="text-xs font-bold text-slate-900 tracking-tight">
              ECURVE AI
            </h2>
            <p className="text-[10px] font-mono text-cyan-600">v2.6 ROBOTICS</p>
          </div>
        </div>

        {/* AI Agent Status Pill */}
        <div className="mx-4 mt-4 p-3 bg-gradient-to-r from-cyan-50/80 to-blue-50/80 border border-cyan-200/80 rounded-xl flex items-center justify-between">
          <div className="flex items-center gap-2">
            <span className="relative flex h-2.5 w-2.5">
              <span className="animate-ping absolute inline-flex h-full w-full rounded-full bg-emerald-400 opacity-75"></span>
              <span className="relative inline-flex rounded-full h-2.5 w-2.5 bg-emerald-500"></span>
            </span>
            <span className="text-xs font-semibold text-slate-800">
              Agent Armed
            </span>
          </div>
          <Sparkles
            className="w-3.5 h-3.5 text-cyan-600 animate-spin"
            style={{ animationDuration: "4s" }}
          />
        </div>

        {/* Navigation Links */}
        <nav className="p-3 space-y-1 mt-2">
          {menuItems.map((item, idx) => {
            const Icon = item.icon;
            const isActive = item.active || location.pathname === item.path;

            return (
              <a
                key={idx}
                href={item.path}
                className={`flex items-center justify-between px-3 py-2.5 rounded-xl text-xs font-medium transition-all ${
                  isActive
                    ? "bg-slate-900 text-white shadow-sm"
                    : "text-slate-600 hover:bg-slate-100 hover:text-slate-900"
                }`}
              >
                <div className="flex items-center gap-3">
                  <Icon
                    className={`w-4 h-4 ${isActive ? "text-cyan-400" : "text-slate-400"}`}
                  />
                  <span>{item.name}</span>
                </div>
                {item.badge && (
                  <span
                    className={`text-[10px] px-2 py-0.5 rounded-full font-mono ${
                      isActive
                        ? "bg-cyan-500/20 text-cyan-300 border border-cyan-400/30"
                        : "bg-slate-100 text-slate-600"
                    }`}
                  >
                    {item.badge}
                  </span>
                )}
              </a>
            );
          })}
        </nav>
      </div>

      {/* User / Sign Out Footer */}
      <div className="p-4 border-t border-slate-100">
        <div className="flex items-center justify-between p-2 rounded-xl bg-slate-50 border border-slate-200/80 mb-2">
          <div className="flex items-center gap-2.5">
            <div className="w-7 h-7 rounded-lg bg-gradient-to-tr from-cyan-500 to-blue-600 flex items-center justify-center text-white font-bold text-xs">
              EC
            </div>
            <div className="text-left">
              <p className="text-xs font-bold text-slate-800">Operator 01</p>
              <p className="text-[10px] text-slate-400 font-mono">ecurve.ai</p>
            </div>
          </div>
          <Radio className="w-3.5 h-3.5 text-emerald-500 animate-pulse" />
        </div>

        <button
          onClick={() => navigate("/login")}
          className="w-full flex items-center justify-center gap-2 py-2 text-xs font-semibold text-red-600 hover:bg-red-50 rounded-lg transition cursor-pointer"
        >
          <LogOut className="w-3.5 h-3.5" />
          <span>Exit Console</span>
        </button>
      </div>
    </aside>
  );
}
