import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import WhatsAppCallback from "./pages/WhatsAppCallback";
import SentEmails from "./pages/SentEmails";
import SentWhatsApp from "./pages/SentWhatsApp";
import OutreachStats from "./pages/OutreachStats";
import Invoices from "./pages/Invoices";

function App() {
  return (
    <BrowserRouter basename="/aiagent">
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/whatsapp-callback" element={<WhatsAppCallback />} />
        <Route path="/sent-emails" element={<SentEmails />} />
        <Route path="/sent-whatsapp" element={<SentWhatsApp />} />
        <Route path="/outreach-stats" element={<OutreachStats />} />
        <Route path="/invoices" element={<Invoices />} />
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
