import api from "../api/axios";

export const searchLeads = async (city, category) => {
  try {
    const payload = {
      city,
      category,
    };
    const response = await api.post("/leads/search", payload);
    return response.data?.data || response.data || [];
  } catch (error) {
    console.error("searchLeads Error:", error);
    return [];
  }
};

export const fetchCitySuggestions = async (query) => {
  if (!query || !query.trim()) return [];
  try {
    const response = await api.get(
      `/leads/cities?query=${encodeURIComponent(query)}`,
    );
    return response.data?.data || response.data || [];
  } catch (error) {
    console.error("fetchCitySuggestions Error:", error);
    return [];
  }
};

export const fetchCategorySuggestions = async (query = "") => {
  try {
    const response = await api.get(
      `/leads/categories?query=${encodeURIComponent(query)}`,
    );
    return response.data?.data || response.data || [];
  } catch (error) {
    console.error("fetchCategorySuggestions Error:", error);
    return [];
  }
};

export const generateAIPitch = async (businessName, category, rating) => {
  const normalizedBusinessName = businessName?.trim();
  const normalizedCategory = category?.trim();

  if (!normalizedBusinessName || !normalizedCategory) {
    throw new Error("Business name and category are required to generate a pitch.");
  }

  try {
    const response = await api.post("/leads/generate-pitch", {
      businessName: normalizedBusinessName,
      category: normalizedCategory,
      rating,
    });
    return (
      response.data?.pitch ||
      `Hello ${normalizedBusinessName}! Noticed your impressive ${rating}★ reputation in ${normalizedCategory}. ECURVE AI helps top brands automate client pipelines and 3x monthly appointments. Let's connect!`
    );
  } catch {
    return `Hello ${normalizedBusinessName}! Noticed your impressive ${rating}★ reputation in ${normalizedCategory}. ECURVE AI helps top brands automate client pipelines and 3x monthly appointments. Let's connect!`;
  }
};

export const sendBulkOutreach = async (
  leads,
  channel,
  message,
  templateName,
  bannerFile = null,
) => {
  const formData = new FormData();
  formData.append("leads", JSON.stringify(leads));
  formData.append("channel", channel);
  formData.append("message", message);
  formData.append("templateName", templateName);

  if (bannerFile) {
    formData.append("banner", bannerFile);
  }

  const response = await api.post("/leads/outreach", formData, {
    headers: {
      "Content-Type": "multipart/form-data",
    },
  });
  return response.data;
};


export const fetchOutreachHistory = async () => {
  try {
    const response = await api.get("/leads/outreach/history");
    return response.data?.data || response.data || [];
  } catch (error) {
    console.error("fetchOutreachHistory Error:", error);
    return [];
  }
};

export const fetchOutreachStats = async ({ from, to, timezone }) => {
  const response = await api.get("/leads/outreach/stats", {
    params: { from, to, timezone },
  });
  return response?.data?.data ?? response?.data ?? response;
};

export const getWhatsAppSentHistory = async () => {
  try {
    const response = await api.get("/leads/outreach/whatsapp-history");
    return response;
  } catch (error) {
    console.error("getWhatsAppSentHistory Error:", error);
    return null;
  }
};
