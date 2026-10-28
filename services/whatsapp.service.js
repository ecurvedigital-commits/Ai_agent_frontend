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
  try {
    const response = await api.get("/whatsapp/replies");
    return response.data?.data || response.data || [];
  } catch (error) {
    console.error("fetchWhatsappReplies Error:", error);
    return [];
  }
};
