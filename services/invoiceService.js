import api from "../api/axios";

const getPayloadData = (response) => response?.data ?? response;

export const fetchInvoices = async () => {
  const response = await api.get("/invoices");
  const payload = getPayloadData(response);
  if (payload?.success === false) {
    throw new Error(payload.message || "Unable to load invoices");
  }
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  throw new Error("Unexpected invoices response");
};

export const updateInvoiceProfile = (profile) =>
  api.put("/invoices/profile", profile);

export const uploadInvoiceLogo = (file) => {
  const formData = new FormData();
  formData.append("logo", file);
  return api.post("/invoices/profile/logo", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const importInvoices = (file) => {
  const formData = new FormData();
  formData.append("file", file);
  return api.post("/invoices/import", formData, {
    headers: { "Content-Type": "multipart/form-data" },
  });
};

export const fetchInvoiceWhatsappTemplates = async () => {
  const response = await api.get("/invoices/whatsapp/templates");
  const payload = getPayloadData(response);
  if (payload?.success === false) {
    throw new Error(payload.message || "Unable to load WhatsApp templates");
  }
  if (Array.isArray(payload)) return payload;
  if (Array.isArray(payload?.data)) return payload.data;
  throw new Error("Unexpected WhatsApp templates response");
};

export const downloadInvoicePdf = (invoiceId) =>
  api.get(`/invoices/${encodeURIComponent(invoiceId)}/pdf`, {
    responseType: "blob",
  });

export const emailInvoicePdf = (invoiceId) =>
  api.post(`/invoices/${encodeURIComponent(invoiceId)}/email`);

export const sendInvoiceWhatsapp = (invoiceId, templateName) =>
  api.post(`/invoices/${encodeURIComponent(invoiceId)}/whatsapp`, {
    templateName,
  });
