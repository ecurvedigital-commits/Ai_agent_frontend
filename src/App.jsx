import { lazy, Suspense } from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import WhatsAppCallback from "./pages/WhatsAppCallback";
import SentEmails from "./pages/SentEmails";
import SentWhatsApp from "./pages/SentWhatsApp";
import OutreachStats from "./pages/OutreachStats";

const Invoices = lazy(() => import("./pages/Invoices"));

function App() {
  return (
    <BrowserRouter basename={import.meta.env.BASE_URL}>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/whatsapp-callback" element={<WhatsAppCallback />} />
        <Route path="/sent-emails" element={<SentEmails />} />
        <Route path="/sent-whatsapp" element={<SentWhatsApp />} />
        <Route path="/outreach-stats" element={<OutreachStats />} />
        <Route
          path="/invoices"
          element={
            <Suspense
              fallback={
                <div className="flex h-dvh items-center justify-center bg-slate-50 text-sm text-slate-500">
                  Loading invoices…
                </div>
              }
            >
              <Invoices />
            </Suspense>
          }
        />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
