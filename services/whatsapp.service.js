import api from "../api/axios";

export const fetchWhatsappTemplates = async () => {
  const response = await api.get("/leads/whatsapp/templates");
  return response?.data ?? response ?? [];
};

export const sendWhatsappTemplate = async (payload) => {
  const response = await api.post("/leads/whatsapp/send", payload, {
    headers: {
      "Content-Type": "application/json",
    },
  });
  return response;
};

export const fetchWhatsappSendHistory = async () => {
  return api.get("/leads/outreach/whatsapp-history");
};

export const fetchWhatsappReplies = async () => {
  const response = await api.get("/whatsapp/replies");
  const payload = response?.data ?? response;

  if (Array.isArray(payload)) {
    return payload;
  }

  if (Array.isArray(payload?.data)) {
    return payload.data;
  }

  if (payload?.success === false) {
    throw new Error(payload.message || "Failed to fetch WhatsApp replies");
  }

  throw new Error("Unexpected WhatsApp replies response");
};
