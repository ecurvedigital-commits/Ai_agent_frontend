import React, { useState } from "react";
import { Send, Phone, Search, CheckCheck, Menu, X } from "lucide-react";
import Sidebar from "../components/Sidebar";

export default function WhatsAppCallback() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedChat, setSelectedChat] = useState(0);
  const [messageInput, setMessageInput] = useState("");

  const [chats, setChats] = useState([
    {
      id: 1,
      name: "Alex Morgan",
      phone: "+1 (555) 234-5678",
      time: "10:42 AM",
      messages: [
        {
          sender: "user",
          text: "Hey, I saw your AI robotics software demo. Interested!",
          time: "10:30 AM",
        },
        {
          sender: "operator",
          text: "Hello Alex! Glad you liked it. Would you like a live technical walkthrough today?",
          time: "10:35 AM",
        },
        {
          sender: "user",
          text: "Yes, let's do it around 3 PM.",
          time: "10:42 AM",
        },
      ],
    },
    {
      id: 2,
      name: "Sarah Jenkins",
      phone: "+44 20 7946 0912",
      time: "9:15 AM",
      messages: [
        {
          sender: "user",
          text: "What are your pricing tiers for enterprise setup?",
          time: "9:10 AM",
        },
        {
          sender: "operator",
          text: "Hi Sarah, our enterprise plans start custom depending on API bandwidth. I can share the brochure.",
          time: "9:15 AM",
        },
      ],
    },
  ]);

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageInput.trim()) return;

    const updatedChats = [...chats];
    updatedChats[selectedChat].messages.push({
      sender: "operator",
      text: messageInput,
      time: new Date().toLocaleTimeString([], {
        hour: "2-digit",
        minute: "2-digit",
      }),
    });

    setChats(updatedChats);
    setMessageInput("");
  };

  return (
    <div className="flex h-screen w-screen bg-slate-50 overflow-hidden">
      <div className="hidden lg:block h-full">
        <Sidebar />
      </div>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-slate-900/40 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          ></div>
          <div className="relative w-64 h-full bg-white z-10 shadow-2xl flex flex-col">
            <button
              onClick={() => setMobileMenuOpen(false)}
              className="absolute top-3 right-3 p-1.5 rounded-lg bg-slate-100 text-slate-600 hover:bg-slate-200"
            >
              <X className="w-4 h-4" />
            </button>
            <Sidebar onCloseMobile={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      <div className="flex-1 flex flex-col h-full overflow-hidden">
        <header className="h-16 bg-white border-b border-slate-200/80 px-4 lg:px-6 flex items-center justify-between shrink-0">
          <div className="flex items-center gap-3">
            <button
              onClick={() => setMobileMenuOpen(true)}
              className="lg:hidden p-2 text-slate-700 hover:bg-slate-100 rounded-xl cursor-pointer"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <h1 className="text-sm font-bold text-slate-900">
                WhatsApp Callback & Inbox
              </h1>
              <p className="text-xs text-slate-500 hidden sm:block">
                Manage incoming lead replies and direct messaging
              </p>
            </div>
          </div>
        </header>

        <div className="flex-1 flex flex-col lg:flex-row overflow-hidden p-3 lg:p-6 gap-4 lg:gap-6">
          <div className="w-full lg:w-80 bg-white border border-slate-200/80 rounded-2xl flex flex-col overflow-hidden shadow-xs h-48 lg:h-auto shrink-0">
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  placeholder="Search conversations..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {chats.map((chat, idx) => (
                <div
                  key={chat.id}
                  onClick={() => setSelectedChat(idx)}
                  className={`p-3.5 flex items-start gap-3 cursor-pointer transition ${
                    selectedChat === idx
                      ? "bg-cyan-50/60 border-l-4 border-cyan-600"
                      : "hover:bg-slate-50"
                  }`}
                >
                  <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                    {chat.name.charAt(0)}
                  </div>
                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between">
                      <h4 className="text-xs font-bold text-slate-900 truncate">
                        {chat.name}
                      </h4>
                      <span className="text-[10px] text-slate-400 font-mono">
                        {chat.time}
                      </span>
                    </div>
                    <p className="text-xs text-slate-500 truncate mt-0.5">
                      {chat.messages[chat.messages.length - 1].text}
                    </p>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <div className="flex-1 bg-white border border-slate-200/80 rounded-2xl flex flex-col overflow-hidden shadow-xs">
            <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white">
              <div className="flex items-center gap-3">
                <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-600 text-white flex items-center justify-center font-bold text-xs">
                  {chats[selectedChat].name.charAt(0)}
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900">
                    {chats[selectedChat].name}
                  </h3>
                  <p className="text-[10px] text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                    <Phone className="w-3 h-3 text-emerald-500" />{" "}
                    {chats[selectedChat].phone}
                  </p>
                </div>
              </div>
              <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold rounded-full font-mono hidden sm:inline-block">
                Active WhatsApp Session
              </span>
            </div>

            <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
              {chats[selectedChat].messages.map((msg, i) => (
                <div
                  key={i}
                  className={`flex flex-col ${msg.sender === "operator" ? "items-end" : "items-start"}`}
                >
                  <div
                    className={`max-w-xs sm:max-w-md px-4 py-2.5 rounded-2xl text-xs shadow-2xs ${
                      msg.sender === "operator"
                        ? "bg-slate-900 text-white rounded-br-xs"
                        : "bg-white text-slate-800 border border-slate-200/80 rounded-bl-xs"
                    }`}
                  >
                    <p>{msg.text}</p>
                  </div>
                  <div className="flex items-center gap-1 mt-1">
                    <span className="text-[10px] text-slate-400 font-mono">
                      {msg.time}
                    </span>
                    {msg.sender === "operator" && (
                      <CheckCheck className="w-3 h-3 text-cyan-500" />
                    )}
                  </div>
                </div>
              ))}
            </div>

            <form
              onSubmit={handleSendMessage}
              className="p-3 border-t border-slate-100 bg-white flex items-center gap-2"
            >
              <input
                type="text"
                value={messageInput}
                onChange={(e) => setMessageInput(e.target.value)}
                placeholder="Type your WhatsApp message..."
                className="flex-1 bg-slate-50 border border-slate-200 rounded-xl px-4 py-2.5 text-xs focus:outline-none focus:border-cyan-500"
              />
              <button
                type="submit"
                className="px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer shadow-xs"
              >
                <span>Send</span>
                <Send className="w-3.5 h-3.5" />
              </button>
            </form>
          </div>
        </div>
      </div>
    </div>
  );
}
