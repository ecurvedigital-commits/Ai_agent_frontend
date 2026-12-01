import { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import {
  Mail,
  Lock,
  Eye,
  EyeOff,
  ArrowRight,
  Cpu,
  Crosshair,
  Radio,
  ShieldCheck,
  CheckCircle2,
  Terminal,
  Zap,
  Flame,
  Binary,
} from "lucide-react";
import logo from "../assets/logo.png";
import heroImg from "../assets/hero.png";
import { loginUser } from "../../services/auth";

export default function Login() {
  const navigate = useNavigate();
  const [showPassword, setShowPassword] = useState(false);
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [isLoading, setIsLoading] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");
  const [showModal, setShowModal] = useState(false);

  const [hexCode, setHexCode] = useState("0x7F4A...B9");
  useEffect(() => {
    const interval = setInterval(() => {
      const chars = "0123456789ABCDEF";
      let res = "0x";
      for (let i = 0; i < 4; i++) res += chars[Math.floor(Math.random() * 16)];
      res +=
        "..." +
        chars[Math.floor(Math.random() * 16)] +
        chars[Math.floor(Math.random() * 16)];
      setHexCode(res);
    }, 1800);
    return () => clearInterval(interval);
  }, []);

  const handleQuickDemo = () => {
    setEmail("commander.mecha@ecurve.ai");
    setPassword("TITAN-OVERRIDE-99X");
  };

  const handleSubmit = async (e) => {
    e.preventDefault();
    setIsLoading(true);
    setErrorMessage("");

    try {
      const data = await loginUser(email, password);
      if (data.success) {
        localStorage.setItem("token", data.token);
        setShowModal(true);
      } else {
        setErrorMessage(data.message || "Login failed");
        setIsLoading(false);
      }
    } catch (err) {
      setErrorMessage(err.message || "Invalid credentials or server error");
      setIsLoading(false);
    }
  };

  const handleModalClose = () => {
    setShowModal(false);
    try {
      navigate("/dashboard");
    } catch {
      window.location.href = `${import.meta.env.BASE_URL}dashboard`;
    }
  };

  return (
    <div className="min-h-dvh w-full bg-[#F1F5F9] text-slate-800 flex flex-col overflow-x-hidden select-none font-sans relative">
      <div
        className="absolute inset-0 opacity-[0.04] pointer-events-none"
        style={{
          backgroundImage: `
            linear-gradient(to right, #0284c7 1.5px, transparent 1.5px),
            linear-gradient(to bottom, #0284c7 1.5px, transparent 1.5px)
          `,
          backgroundSize: "32px 32px",
        }}
      />

      <div className="absolute top-0 right-0 w-48 h-12 bg-[repeating-linear-gradient(45deg,#0284c7_0,#0284c7_2px,transparent_0,transparent_10px)] opacity-10 pointer-events-none" />
      <div className="absolute bottom-0 left-0 w-48 h-12 bg-[repeating-linear-gradient(45deg,#0284c7_0,#0284c7_2px,transparent_0,transparent_10px)] opacity-10 pointer-events-none" />

      <header className="w-full px-3 sm:px-5 py-2.5 flex items-center justify-between gap-2 border-b border-slate-200/90 bg-white/80 backdrop-blur-md z-30">
        <div className="flex items-center gap-3">
          <img
            src={logo}
            alt="ECURVE Logo"
            className="h-8 w-auto object-contain"
          />
          <div className="h-4 w-px bg-slate-300 mx-1 hidden sm:block" />
          <div className="hidden sm:flex items-center gap-1.5 font-mono text-[10px] uppercase tracking-widest text-slate-500">
            <span className="w-2 h-2 bg-cyan-500 rounded-xs animate-ping" />
            <span>APEX ROBOTIC ENGINE // PROTOCOL: TITAN-9</span>
          </div>
        </div>

        <div className="flex items-center gap-3 font-mono text-[11px]">
          <div className="hidden md:flex items-center gap-2 bg-slate-100 border border-slate-200 px-3 py-1 rounded">
            <Binary className="w-3.5 h-3.5 text-cyan-600 animate-pulse" />
            <span className="text-slate-600">
              NEURAL BUS:{" "}
              <span className="text-cyan-600 font-bold">{hexCode}</span>
            </span>
          </div>

          <div className="flex items-center gap-1.5 px-3 py-1 rounded bg-gradient-to-r from-red-500/10 to-cyan-500/10 border border-cyan-400/40 text-cyan-700 text-xs font-semibold">
            <Flame className="w-3.5 h-3.5 text-red-500 animate-bounce" />
            <span className="text-[10px] tracking-wider uppercase font-bold">
              COMBAT AI: ARMED
            </span>
          </div>
        </div>
      </header>

      <main className="flex-1 w-full max-w-[1040px] mx-auto px-3 sm:px-4 py-4 sm:py-3 flex items-center justify-center z-20">
        <div className="w-full bg-white/95 backdrop-blur-2xl border-2 border-slate-200/90 rounded-2xl shadow-[0_25px_70px_-15px_rgba(2,132,199,0.12)] overflow-hidden grid grid-cols-1 lg:grid-cols-12 relative">
          <div className="absolute top-2 left-2 text-cyan-600/70 font-mono text-[9px] pointer-events-none">
            ◤ SYS_CORE.01
          </div>
          <div className="absolute top-2 right-2 text-cyan-600/70 font-mono text-[9px] pointer-events-none">
            TARGET_LOCK ◢
          </div>

          <div className="lg:col-span-6 p-4 sm:p-7 flex flex-col justify-between border-b lg:border-b-0 lg:border-r border-slate-200">
            <div>
              <div className="inline-flex items-center gap-1.5 px-2.5 py-0.5 rounded bg-cyan-100/60 border border-cyan-300 text-cyan-800 text-[10px] font-mono font-bold tracking-widest uppercase mb-2">
                <Terminal className="w-3 h-3 text-cyan-600" />
                <span>ROBOTIC AGENT CONTROLLER</span>
              </div>

              <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight leading-none glow-cyber">
                ecurve-ai-lead-generation-agent
              </h1>

              <p className="text-xs text-slate-500 mt-2 font-mono leading-relaxed">
                Deploy autonomous search-and-strike lead prospecting units into
                live channels.
              </p>

              {errorMessage && (
                <div className="mt-3 p-2.5 bg-red-500/10 border-l-4 border-red-500 rounded-r-lg flex items-center gap-2 text-xs text-red-800">
                  <span className="font-mono font-bold">{errorMessage}</span>
                </div>
              )}

              <form onSubmit={handleSubmit} className="mt-4 space-y-3">
                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] font-mono font-bold tracking-widest uppercase text-slate-600">
                      OPERATOR_ID // EMAIL
                    </label>
                    <span className="text-[9px] font-mono text-cyan-600">
                      [SECURE_LINK]
                    </span>
                  </div>
                  <div className="relative group">
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-cyan-600 transition" />
                    <input
                      type="email"
                      required
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      placeholder="commander@ecurve.ai"
                      className="w-full pl-9 pr-3 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:bg-white transition"
                    />
                  </div>
                </div>

                <div>
                  <div className="flex justify-between items-center mb-1">
                    <label className="text-[10px] font-mono font-bold tracking-widest uppercase text-slate-600">
                      ENCRYPTION_PASSCODE
                    </label>
                    <a
                      href="#"
                      className="text-[10px] font-mono text-cyan-600 hover:underline"
                    >
                      OVERRIDE?
                    </a>
                  </div>
                  <div className="relative group">
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400 group-focus-within:text-cyan-600 transition" />
                    <input
                      type={showPassword ? "text" : "password"}
                      required
                      value={password}
                      onChange={(e) => setPassword(e.target.value)}
                      placeholder="••••••••••••"
                      className="w-full pl-9 pr-10 py-2 bg-slate-50 border border-slate-300 rounded-lg text-xs font-mono text-slate-900 focus:outline-none focus:border-cyan-500 focus:ring-2 focus:ring-cyan-500/20 focus:bg-white transition"
                    />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute right-3 top-1/2 -translate-y-1/2 text-slate-400 hover:text-slate-600 cursor-pointer"
                    >
                      {showPassword ? (
                        <EyeOff className="w-3.5 h-3.5" />
                      ) : (
                        <Eye className="w-3.5 h-3.5" />
                      )}
                    </button>
                  </div>
                </div>

                <div className="flex items-center justify-between pt-1">
                  <label className="flex items-center gap-1.5 cursor-pointer">
                    <input
                      type="checkbox"
                      defaultChecked
                      className="w-3.5 h-3.5 rounded text-cyan-600 border-slate-300 focus:ring-cyan-500 cursor-pointer"
                    />
                    <span className="text-[11px] font-mono text-slate-600">
                      Lock Terminal Session
                    </span>
                  </label>

                  <button
                    type="button"
                    onClick={handleQuickDemo}
                    className="text-[10px] font-mono font-bold text-cyan-600 hover:text-cyan-800 bg-cyan-50 hover:bg-cyan-100 border border-cyan-200 px-2 py-0.5 rounded cursor-pointer transition"
                  >
                    ⚡ [LOAD_DEMO_CORE]
                  </button>
                </div>

                <button
                  type="submit"
                  disabled={isLoading}
                  className="w-full mt-2 py-3 px-4 bg-gradient-to-r from-cyan-600 via-blue-600 to-indigo-700 hover:from-cyan-500 hover:to-blue-500 text-white font-mono font-bold text-xs uppercase tracking-widest rounded-lg shadow-lg hover:shadow-cyan-500/30 active:scale-[0.99] transition-all flex items-center justify-center gap-2 cursor-pointer disabled:opacity-75 relative overflow-hidden group"
                >
                  <span className="absolute inset-0 w-1/3 bg-white/20 skew-x-12 -translate-x-full group-hover:translate-x-[400%] transition-transform duration-1000" />

                  {isLoading ? (
                    <div className="flex items-center gap-2">
                      <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin" />
                      <span>AUTHENTICATING...</span>
                    </div>
                  ) : (
                    <>
                      <span>ENGAGE AUTONOMOUS AGENT</span>
                      <ArrowRight className="w-4 h-4 group-hover:translate-x-1 transition-transform" />
                    </>
                  )}
                </button>
              </form>
            </div>

            <div className="mt-4 pt-2.5 border-t border-slate-100 flex items-center justify-between text-[10px] font-mono text-slate-400">
              <span className="flex items-center gap-1">
                <ShieldCheck className="w-3.5 h-3.5 text-emerald-500" />
                QUANTUM_KEY_256 READY
              </span>
              <span>STARK_V9 ARCHITECTURE</span>
            </div>
          </div>

          <div className="hidden md:flex lg:col-span-6 bg-gradient-to-b from-slate-50 via-cyan-50/20 to-slate-100/50 p-6 sm:p-7 flex-col justify-between items-center relative overflow-hidden">
            <div className="w-full flex items-center justify-between font-mono text-[10px] text-slate-500 border-b border-slate-200/80 pb-2">
              <div className="flex items-center gap-1.5 text-cyan-600 font-bold">
                <Crosshair
                  className="w-3.5 h-3.5 animate-spin"
                  style={{ animationDuration: "6s" }}
                />
                <span>AI MECHA TARGETING RADAR</span>
              </div>
              <span className="px-2 py-0.5 rounded bg-emerald-100 text-emerald-800 font-bold text-[9px] animate-pulse">
                [LOCK: ACQUIRED]
              </span>
            </div>

            <div className="relative my-3 w-full max-w-[270px] aspect-square flex items-center justify-center">
              <div className="absolute inset-0 rounded-full border border-cyan-400/30 animate-radar pointer-events-none">
                <div className="w-1/2 h-1/2 bg-gradient-to-br from-cyan-400/20 to-transparent rounded-tl-full" />
              </div>
              <div className="absolute w-40 h-40 bg-gradient-to-r from-cyan-400 via-blue-500 to-pink-500 rounded-full animate-reactor pointer-events-none" />

              <div className="absolute inset-2 border-2 border-dashed border-cyan-500/40 rounded-xl animate-target-box pointer-events-none">
                <div className="absolute -top-1.5 -left-1.5 w-3 h-3 border-t-2 border-l-2 border-cyan-500" />
                <div className="absolute -top-1.5 -right-1.5 w-3 h-3 border-t-2 border-r-2 border-cyan-500" />
                <div className="absolute -bottom-1.5 -left-1.5 w-3 h-3 border-b-2 border-l-2 border-cyan-500" />
                <div className="absolute -bottom-1.5 -right-1.5 w-3 h-3 border-b-2 border-r-2 border-cyan-500" />
              </div>

              <div className="relative z-10 w-full h-full flex items-center justify-center overflow-hidden rounded-xl">
                <img
                  src={heroImg}
                  alt="Khatarnak Robotic AI"
                  className="max-h-40 sm:max-h-44 w-auto object-contain drop-shadow-[0_15px_30px_rgba(2,132,199,0.35)] select-none hover:scale-105 transition-transform duration-300"
                />
                <div className="absolute inset-x-0 h-1 bg-gradient-to-r from-transparent via-cyan-400 to-transparent shadow-[0_0_18px_#06b6d4] animate-laser-grid pointer-events-none" />
              </div>

              <div className="absolute -bottom-2 -left-2 bg-slate-900/90 text-cyan-400 border border-cyan-500/50 shadow-md rounded px-2 py-0.5 text-[9px] font-mono flex items-center gap-1.5 z-20">
                <Zap className="w-3 h-3 text-cyan-400 fill-cyan-400" />
                <span>AI EXTRACTOR: 99.9%</span>
              </div>

              <div className="absolute -top-2 -right-2 bg-slate-900/90 text-pink-400 border border-pink-500/50 shadow-md rounded px-2 py-0.5 text-[9px] font-mono flex items-center gap-1.5 z-20">
                <Cpu className="w-3 h-3 text-pink-400" />
                <span>OVERCLOCK: 4.8 GHz</span>
              </div>
            </div>

            <div className="w-full bg-slate-900 text-white rounded-lg p-2.5 font-mono border border-slate-700 shadow-inner flex items-center justify-between">
              <div>
                <div className="flex items-center gap-1.5">
                  <span className="w-2 h-2 rounded-full bg-emerald-400 animate-ping" />
                  <span className="text-[10px] text-emerald-400 font-bold uppercase">
                    AUTONOMOUS LEAD HARVEST
                  </span>
                </div>
                <p className="text-[11px] text-slate-300 mt-0.5">
                  Scraping high-intent pipeline signals...
                </p>
              </div>

              <div className="flex items-end gap-1 h-5 pl-2 border-l border-slate-700">
                <span className="w-1 bg-cyan-400 rounded-full h-2 animate-pulse" />
                <span
                  className="w-1 bg-cyan-400 rounded-full h-4 animate-pulse"
                  style={{ animationDelay: "0.2s" }}
                />
                <span
                  className="w-1 bg-blue-500 rounded-full h-5 animate-pulse"
                  style={{ animationDelay: "0.4s" }}
                />
                <span
                  className="w-1 bg-pink-500 rounded-full h-3 animate-pulse"
                  style={{ animationDelay: "0.1s" }}
                />
              </div>
            </div>
          </div>
        </div>
      </main>

      {showModal && (
        <div className="fixed inset-0 bg-slate-900/60 backdrop-blur-sm z-50 flex items-center justify-center p-4">
          <div className="bg-white border-2 border-cyan-500/50 rounded-2xl p-6 max-w-md w-full shadow-2xl text-center relative overflow-hidden animate-in fade-in zoom-in duration-200">
            <div className="absolute top-0 left-0 right-0 h-1.5 bg-gradient-to-r from-cyan-500 via-blue-500 to-indigo-500" />

            <div className="w-12 h-12 bg-emerald-100 text-emerald-600 rounded-full flex items-center justify-center mx-auto mb-3 shadow-inner">
              <CheckCircle2 className="w-7 h-7" />
            </div>

            <h3 className="text-lg font-black text-slate-900 font-mono tracking-wide uppercase">
              Login Successfully
            </h3>

            <p className="text-xs text-slate-600 mt-2 font-mono leading-relaxed">
              Welcome toh ecurve agent. Neural network link established
              securely.
            </p>

            <button
              onClick={handleModalClose}
              className="mt-5 w-full py-2.5 px-4 bg-gradient-to-r from-cyan-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white font-mono font-bold text-xs uppercase tracking-widest rounded-lg shadow-md transition cursor-pointer"
            >
              PROCEED TO DASHBOARD HUD
            </button>
          </div>
        </div>
      )}

      <footer className="w-full px-3 sm:px-5 py-2 border-t border-slate-200 bg-white/70 backdrop-blur-md flex flex-col sm:flex-row items-start sm:items-center justify-between gap-1 sm:gap-3 text-[9px] sm:text-[10px] font-mono text-slate-500 z-30">
        <div>
          <span>ECURVE ROBOTICS DIVISION // CORE v2.6.4</span>
        </div>
        <div className="flex items-center gap-4">
          <span className="text-cyan-700 flex items-center gap-1">
            <Radio className="w-3 h-3 text-cyan-600 animate-pulse" />
            TELEMETRY LINK: ENCRYPTED
          </span>
          <span className="hidden sm:inline text-slate-400">
            [ALL RIGHTS RESERVED]
          </span>
        </div>
      </footer>
    </div>
  );
}
