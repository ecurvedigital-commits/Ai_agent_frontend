import api, { backendBaseUrl } from "../api/axios";

const getPayloadData = (response) => response?.data ?? response;
const getUploadProgressHandler = (onProgress) => (event) => {
  if (event.total) onProgress?.(Math.round((event.loaded / event.total) * 100));
};

export const getInvoiceRows = (payload) => {
  if (Array.isArray(payload)) return payload;
  const candidates = [
    payload?.data,
    payload?.invoices,
    payload?.data?.invoices,
    payload?.data?.data,
    payload?.results,
  ];
  return candidates.find(Array.isArray) || null;
};

export const fetchInvoices = async () => {
  const response = await api.get("/invoices");
  const payload = getPayloadData(response);
  if (payload?.success === false) {
    throw new Error(payload.message || "Unable to load invoices");
  }
  const invoices = getInvoiceRows(payload);
  if (invoices) return invoices;
  throw new Error("Unexpected invoices response");
};

export const deleteInvoice = (invoiceId) =>
  api.delete(`/invoices/${encodeURIComponent(invoiceId)}`);

export const deleteAllInvoices = () => api.delete("/invoices/bulk");

export const fetchInvoiceDashboard = async (year, month) => {
  const response = await api.get("/invoices/dashboard", {
    params: { year, month },
  });
  const payload = getPayloadData(response);
  if (payload?.success === false) {
    throw new Error(payload.message || "Unable to load invoice dashboard");
  }
  const dashboard = payload?.data ?? payload;
  if (!dashboard?.summary || !Array.isArray(dashboard.clients)) {
    throw new Error("Unexpected invoice dashboard response");
  }
  return dashboard;
};

export const fetchInvoiceProfile = async () => {
  const response = await api.get("/invoices/profile");
  const payload = getPayloadData(response);
  if (payload?.success === false) {
    throw new Error(payload.message || "Unable to load company profile");
  }
  return payload?.data?.profile || payload?.profile || payload?.data || payload;
};

export const fetchInvoicePdfPreview = (pdfUrl) => {
  if (
    typeof pdfUrl !== "string" ||
    !pdfUrl.startsWith("/api/invoices/") ||
    !pdfUrl.includes("?preview=true")
  ) {
    throw new Error("Invalid invoice PDF preview URL");
  }
  return api.get(`${backendBaseUrl}${pdfUrl}`, {
    responseType: "blob",
  });
};

export const fetchInvoiceDeliveryPdf = (pdfUrl) => {
  if (typeof pdfUrl !== "string" || !pdfUrl.trim()) {
    throw new Error("Invalid sent invoice PDF URL");
  }

  let resolvedUrl;
  try {
    resolvedUrl = new URL(pdfUrl, `${backendBaseUrl}/`);
  } catch {
    throw new Error("Invalid sent invoice PDF URL");
  }

  if (resolvedUrl.origin !== new URL(backendBaseUrl).origin) {
    throw new Error("Sent invoice PDF must be hosted by the invoice API");
  }

  return api.get(resolvedUrl.href, { responseType: "blob" });
};

export const updateInvoiceProfile = (profile) =>
  api.put("/invoices/profile", profile);

export const uploadInvoiceLogo = (file, onProgress) => {
  const formData = new FormData();
  formData.append("logo", file);
  return api.post("/invoices/profile/logo", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: getUploadProgressHandler(onProgress),
  });
};

export const importInvoices = (file, onProgress) => {
  const formData = new FormData();
  formData.append("file", file);
  return api.post("/invoices/import", formData, {
    headers: { "Content-Type": "multipart/form-data" },
    onUploadProgress: getUploadProgressHandler(onProgress),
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
