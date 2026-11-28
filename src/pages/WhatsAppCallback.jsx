import React, { useState, useEffect, useRef } from "react";
import {
  Send,
  Phone,
  Search,
  CheckCheck,
  Menu,
  X,
  RefreshCw,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import { fetchWhatsappReplies } from "../../services/whatsapp.service";

const READ_REPLIES_STORAGE_KEY = "whatsapp-replies-read-v1";

const loadReadReplies = () => {
  try {
    const stored = localStorage.getItem(READ_REPLIES_STORAGE_KEY);
    if (!stored) return {};
    const parsed = JSON.parse(stored);
    return parsed && typeof parsed === "object" && !Array.isArray(parsed)
      ? parsed
      : {};
  } catch (error) {
    console.error("Unable to load WhatsApp read state:", error);
    return {};
  }
};

const getReplyText = (item) => {
  const candidates = [
    item.message?.text?.body,
    item.message?.text,
    item.message?.body,
    item.message,
    item.text?.body,
    item.text,
    item.tag,
  ];
  const text = candidates.find(
    (value) => typeof value === "string" && value.trim(),
  );

  return text?.replace(/^REPLIED:\s*/i, "").trim() || "Message received";
};

const getMessageDate = (item) => {
  const date = new Date(item.createdAt || item.updatedAt || Date.now());
  return Number.isNaN(date.getTime()) ? new Date() : date;
};

const formatTime = (date) =>
  date.toLocaleTimeString([], {
    hour: "2-digit",
    minute: "2-digit",
  });

const getLatestIncomingMessage = (chat) =>
  [...chat.messages].reverse().find((message) => message.sender === "user");

const isChatUnread = (chat, readState) => {
  const latestIncoming = getLatestIncomingMessage(chat);
  if (!latestIncoming) return false;
  const lastSeen = readState[chat.id];
  if (!lastSeen) return true;
  return (
    latestIncoming.timestamp > lastSeen.timestamp ||
    (latestIncoming.timestamp === lastSeen.timestamp &&
      latestIncoming.id !== lastSeen.messageId)
  );
};

export default function WhatsAppCallback() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [selectedChat, setSelectedChat] = useState("");
  const [messageInput, setMessageInput] = useState("");
  const [searchQuery, setSearchQuery] = useState("");
  const [chats, setChats] = useState([]);
  const [readReplies, setReadReplies] = useState(loadReadReplies);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const activeChatIdRef = useRef("");

  const loadReplies = async () => {
    try {
      const data = await fetchWhatsappReplies();
      setLoadError("");
      const activeChatId = activeChatIdRef.current;
      if (activeChatId) {
        const latestActiveReply = data.reduce((latest, item) => {
          if (
            String(item.phone || "") !== activeChatId ||
            item.direction?.toLowerCase() === "outbound"
          ) {
            return latest;
          }
          const date = getMessageDate(item);
          return !latest || date.getTime() > latest.timestamp
            ? {
                messageId:
                  item._id || item.messageId || `${activeChatId}-${date.getTime()}`,
                timestamp: date.getTime(),
              }
            : latest;
        }, null);

        if (latestActiveReply) {
          setReadReplies((previous) => {
            const lastSeen = previous[activeChatId];
            if (
              lastSeen?.messageId === latestActiveReply.messageId &&
              lastSeen?.timestamp === latestActiveReply.timestamp
            ) {
              return previous;
            }
            return { ...previous, [activeChatId]: latestActiveReply };
          });
        }
      }

      setChats((prevChats) => {
        const conversations = new Map();

        data.forEach((item, idx) => {
          const phone = String(item.phone || "");
          const id =
            phone || item._id || item.messageId || `reply-${idx}`;
          const date = getMessageDate(item);
          const conversation = conversations.get(id) || {
            id,
            name: String(
              item.name ||
                (phone ? `Lead (${phone.slice(-4)})` : "Unknown contact"),
            ),
            phone,
            messages: [],
          };

          conversation.messages.push({
            id: item._id || item.messageId || `${id}-${date.getTime()}`,
            sender:
              item.direction?.toLowerCase() === "outbound"
                ? "operator"
                : "user",
            text: getReplyText(item),
            time: formatTime(date),
            timestamp: date.getTime(),
          });
          conversations.set(id, conversation);
        });

        return [...conversations.values()]
          .map((conversation) => {
            const previousChat = prevChats.find(
              (chat) =>
                conversation.phone
                  ? chat.phone === conversation.phone
                  : chat.id === conversation.id,
            );
            const localMessages =
              previousChat?.messages.filter(
                (message) => message.sender === "operator",
              ) || [];
            const messages = [...conversation.messages, ...localMessages].sort(
              (a, b) => a.timestamp - b.timestamp,
            );

            return {
              ...conversation,
              messages,
              time: messages[messages.length - 1]?.time || "",
            };
          })
          .sort((a, b) => {
            const aLatest = a.messages[a.messages.length - 1]?.timestamp || 0;
            const bLatest = b.messages[b.messages.length - 1]?.timestamp || 0;
            return bLatest - aLatest;
          });
      });
    } catch (err) {
      console.error(err);
      setLoadError(err.message || "Unable to load WhatsApp replies");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadReplies();
    const interval = setInterval(loadReplies, 6000);
    return () => clearInterval(interval);
  }, []);

  useEffect(() => {
    try {
      localStorage.setItem(
        READ_REPLIES_STORAGE_KEY,
        JSON.stringify(readReplies),
      );
    } catch (error) {
      console.error("Unable to save WhatsApp read state:", error);
    }
  }, [readReplies]);

  const filteredChats = chats.filter(
    (chat) =>
      chat.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      chat.phone.includes(searchQuery),
  );

  const activeChat =
    filteredChats.find((chat) => chat.id === selectedChat) ||
    filteredChats[0] ||
    null;

  useEffect(() => {
    activeChatIdRef.current = activeChat?.id || "";
  }, [activeChat?.id]);

  const markChatAsRead = (chat) => {
    const latestIncoming = getLatestIncomingMessage(chat);
    if (!latestIncoming) return;
    setReadReplies((previous) => {
      const lastSeen = previous[chat.id];
      if (
        lastSeen?.messageId === latestIncoming.id &&
        lastSeen?.timestamp === latestIncoming.timestamp
      ) {
        return previous;
      }
      return {
        ...previous,
        [chat.id]: {
          messageId: latestIncoming.id,
          timestamp: latestIncoming.timestamp,
        },
      };
    });
  };

  const handleSendMessage = (e) => {
    e.preventDefault();
    if (!messageInput.trim() || !activeChat) return;

    const date = new Date();
    setChats((previousChats) =>
      previousChats.map((chat) =>
        chat.id === activeChat.id
          ? {
              ...chat,
              messages: [
                ...chat.messages,
                {
                  id: `local-${date.getTime()}`,
                  sender: "operator",
                  text: messageInput.trim(),
                  time: formatTime(date),
                  timestamp: date.getTime(),
                },
              ],
              time: formatTime(date),
            }
          : chat,
      ),
    );
    setMessageInput("");
  };

  return (
    <div className="flex h-dvh w-full bg-slate-50 overflow-hidden">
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

      <div className="flex-1 min-w-0 flex flex-col h-full overflow-hidden">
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
          <button
            onClick={loadReplies}
            className="p-2 text-slate-600 hover:bg-slate-100 rounded-xl cursor-pointer flex items-center gap-1.5 text-xs border border-slate-200"
          >
            <RefreshCw className="w-3.5 h-3.5" />
            <span className="hidden sm:inline">Refresh</span>
          </button>
        </header>

        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto lg:overflow-hidden p-3 lg:p-6 gap-4 lg:gap-6">
          <div className="w-full lg:w-80 bg-white border border-slate-200/80 rounded-2xl flex flex-col overflow-hidden shadow-xs h-48 min-h-48 lg:h-auto shrink-0">
            <div className="p-3 border-b border-slate-100">
              <div className="relative">
                <Search className="w-4 h-4 text-slate-400 absolute left-3 top-3" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search conversations..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-9 pr-3 py-2 text-xs focus:outline-none focus:border-cyan-500"
                />
              </div>
            </div>

            {loadError && (
              <div className="px-3 py-2 text-xs text-red-700 bg-red-50 border-b border-red-100">
                {loadError}
              </div>
            )}

            <div className="flex-1 overflow-y-auto divide-y divide-slate-100">
              {loading ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  Loading replies...
                </div>
              ) : filteredChats.length === 0 ? (
                <div className="p-4 text-center text-xs text-slate-400">
                  No incoming replies found
                </div>
              ) : (
                filteredChats.map((chat) => {
                  const unread = isChatUnread(chat, readReplies);
                  return (
                    <div
                      key={chat.id}
                      onClick={() => {
                        setSelectedChat(chat.id);
                        markChatAsRead(chat);
                      }}
                      className={`p-3.5 flex items-start gap-3 cursor-pointer transition ${
                        activeChat?.id === chat.id
                          ? "bg-cyan-50/60 border-l-4 border-cyan-600"
                          : "hover:bg-slate-50"
                      }`}
                    >
                      <div className="w-9 h-9 rounded-full bg-slate-900 text-white flex items-center justify-center font-bold text-xs shrink-0">
                        {chat.name.charAt(0)}
                      </div>
                      <div className="flex-1 min-w-0">
                        <div className="flex items-center justify-between">
                          <h4
                            className={`text-xs text-slate-900 truncate ${
                              unread ? "font-extrabold" : "font-semibold"
                            }`}
                          >
                            {chat.name}
                          </h4>
                          <span
                            className={`text-[10px] font-mono ${
                              unread
                                ? "font-bold text-emerald-700"
                                : "text-slate-400"
                            }`}
                          >
                            {chat.time}
                          </span>
                        </div>
                        <div className="mt-0.5 flex items-center gap-2">
                          <p
                            className={`min-w-0 flex-1 truncate text-xs ${
                              unread
                                ? "font-bold text-slate-800"
                                : "text-slate-500"
                            }`}
                          >
                            {chat.messages[chat.messages.length - 1]?.text ||
                              "No message"}
                          </p>
                          {unread && (
                            <span
                              aria-label="Unread reply"
                              title="Unread reply"
                              className="h-2 w-2 shrink-0 rounded-full bg-emerald-500"
                            />
                          )}
                        </div>
                      </div>
                    </div>
                  );
                })
              )}
            </div>
          </div>

          <div className="flex-1 min-h-[55vh] lg:min-h-0 bg-white border border-slate-200/80 rounded-2xl flex flex-col overflow-hidden shadow-xs shrink-0 lg:shrink">
            {activeChat ? (
              <>
                <div className="p-4 border-b border-slate-100 flex items-center justify-between bg-white">
                  <div className="flex items-center gap-3">
                    <div className="w-9 h-9 rounded-full bg-gradient-to-tr from-cyan-600 to-blue-600 text-white flex items-center justify-center font-bold text-xs">
                      {activeChat.name.charAt(0)}
                    </div>
                    <div>
                      <h3 className="text-xs font-bold text-slate-900">
                        {activeChat.name}
                      </h3>
                      <p className="text-[10px] text-slate-500 font-mono flex items-center gap-1 mt-0.5">
                        <Phone className="w-3 h-3 text-emerald-500" />{" "}
                        {activeChat.phone}
                      </p>
                    </div>
                  </div>
                  <span className="px-2.5 py-1 bg-emerald-50 text-emerald-700 border border-emerald-200 text-[10px] font-bold rounded-full font-mono hidden sm:inline-block">
                    Active WhatsApp Session
                  </span>
                </div>

                <div className="flex-1 overflow-y-auto p-4 space-y-3 bg-slate-50/50">
                  {activeChat.messages.map((msg, i) => (
                    <div
                      key={msg.id || i}
                      className={`flex flex-col ${msg.sender === "operator" ? "items-end" : "items-start"}`}
                    >
                      <div
                        className={`max-w-[85%] sm:max-w-md px-4 py-2.5 rounded-2xl text-xs shadow-2xs ${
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
                    className="flex-1 min-w-0 bg-slate-50 border border-slate-200 rounded-xl px-3 sm:px-4 py-2.5 text-xs focus:outline-none focus:border-cyan-500"
                  />
                  <button
                    type="submit"
                    className="px-3 sm:px-4 py-2.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-semibold flex items-center gap-2 transition cursor-pointer shadow-xs shrink-0"
                  >
                    <span>Send</span>
                    <Send className="w-3.5 h-3.5" />
                  </button>
                </form>
              </>
            ) : (
              <div className="flex-1 flex items-center justify-center text-xs text-slate-400">
                Select a conversation to start messaging
              </div>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}
