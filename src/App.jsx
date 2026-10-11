import React from "react";
import { BrowserRouter, Routes, Route, Navigate } from "react-router-dom";
import Login from "./pages/Login";
import Dashboard from "./pages/Dashboard";
import WhatsAppCallback from "./pages/WhatsAppCallback";
import SentEmails from "./pages/SentEmails"; // <-- Yeh line hona zaroori hai

function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/" element={<Login />} />
        <Route path="/login" element={<Login />} />
        <Route path="/dashboard" element={<Dashboard />} />
        <Route path="/whatsapp-callback" element={<WhatsAppCallback />} />

        {/* <-- Yeh Route hona zaroori hai --> */}
        <Route path="/sent-emails" element={<SentEmails />} />

        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
