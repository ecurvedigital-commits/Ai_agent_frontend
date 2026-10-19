import api from "../api/axios";

export const fetchWhatsappReplies = async () => {
  try {
    const response = await api.get("/whatsapp/replies");
    return response.data?.data || response.data || [];
  } catch (error) {
    console.error("fetchWhatsappReplies Error:", error);
    return [];
  }
};
