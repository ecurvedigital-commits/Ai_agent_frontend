import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Eye,
  Download,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  Loader2,
  Mail,
  Menu,
  MessageCircle,
  Plus,
  RefreshCw,
  RotateCcw,
  Settings2,
  Upload,
  X,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import ecurveLogo from "../assets/logo.png";
import "../invoice-print.css";
import {
  downloadInvoicePdf,
  emailInvoicePdf,
  fetchInvoiceDashboard,
  fetchInvoicePdfPreview,
  fetchInvoiceProfile,
  fetchInvoiceWhatsappTemplates,
  fetchInvoices,
  getInvoiceRows,
  importInvoices,
  sendInvoiceWhatsapp,
  updateInvoiceProfile,
  uploadInvoiceLogo,
} from "../../services/invoiceService";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const getInvoiceId = (invoice) => {
  const id = invoice?._id || invoice?.id || invoice?.invoiceId;
  if (id) return String(id);
  const pdfPath = invoice?.pdfUrl?.match(
    /\/api\/invoices\/([^/?]+)\/pdf(?:\?|$)/,
  );
  return pdfPath ? decodeURIComponent(pdfPath[1]) : "";
};
const getClientSelectionKey = (client, index) =>
  String(
    client?._id ||
      client?.id ||
      `${client?.name || "client"}-${client?.phone || index}`,
  );
const getInvoiceSelectionKey = (invoice) =>
  getInvoiceId(invoice) ||
  `${invoice?.clientName || ""}-${invoice?.phone || ""}-${getInvoiceNumber(invoice)}`;
const getInvoiceNumber = (invoice) =>
  invoice?.invoiceNumber || invoice?.invoice_number || invoice?.number || "—";
const getClientName = (invoice) =>
  invoice?.clientName || invoice?.client?.name || invoice?.client || "Unknown client";
const getAmount = (invoice) =>
  invoice?.totalAmount ?? invoice?.total ?? invoice?.grandTotal ?? invoice?.amount;
const formatCurrency = (amount) =>
  amount == null || amount === ""
    ? "—"
    : new Intl.NumberFormat("en-IN", {
        style: "currency",
        currency: "INR",
        maximumFractionDigits: 2,
      }).format(Number(amount) || 0);
const formatDate = (date) => {
  if (!date) return "—";
  const parsedDate = new Date(date);
  return Number.isNaN(parsedDate.getTime())
    ? String(date)
    : parsedDate.toLocaleDateString("en-IN");
};
const getTemplateName = (template) =>
  template?.name || template?.templateName || template?.id || "";
const getDeliveryCounts = (counts = {}) => ({
  sentCount: Number(counts?.sentCount) || 0,
  failedCount: Number(counts?.failedCount) || 0,
  notSentCount: Number(counts?.notSentCount) || 0,
});
const getStatusClass = (status) => {
  const normalized = String(status || "Not sent").toLowerCase();
  if (normalized === "sent" || normalized === "delivered") {
    return "bg-emerald-50 text-emerald-700";
  }
  if (normalized === "failed") return "bg-rose-50 text-rose-700";
  return "bg-slate-100 text-slate-600";
};
const getDeliveryStatus = (invoice, channel) =>
  invoice?.[`${channel}Status`] ||
  invoice?.[channel]?.status ||
  "Not sent";
const getWhatsappDeliveryStatus = (invoice) =>
  invoice?.whatsappDeliveryStatus ||
  invoice?.whatsappDelivery?.status ||
  "Not sent";
const getWhatsappError = (invoice) => {
  const candidates = [
    invoice?.whatsappError,
    invoice?.whatsappDeliveryError,
    invoice?.whatsappErrorMessage,
    invoice?.whatsappFailureReason,
    invoice?.whatsappStatusDescription,
    invoice?.whatsapp?.error,
    invoice?.whatsapp?.errorMessage,
    invoice?.whatsapp?.details,
    invoice?.whatsappDelivery?.error,
    invoice?.whatsappDelivery?.errorMessage,
    invoice?.whatsappResponse?.error,
    invoice?.delivery?.whatsapp?.error,
  ];
  const error = candidates.find(Boolean);
  if (Array.isArray(error)) {
    return error
      .map((item) => item?.message || item?.title || String(item))
      .filter(Boolean)
      .join("; ");
  }
  if (typeof error === "string") return error;
  return (
    error?.message ||
    error?.title ||
    error?.error_data?.details ||
    error?.error?.message ||
    ""
  );
};
const getSkippedRowLabel = (row, index) => {
  if (typeof row === "string") return row;
  if (typeof row === "number") return `Row ${row}`;
  const rowNumber = row?.rowNumber ?? row?.row ?? row?.rowIndex;
  const reason =
    row?.reason || row?.message || row?.error || "Missing mobile number";
  return `${rowNumber != null ? `Row ${rowNumber}: ` : `Skipped row ${index + 1}: `}${reason}`;
};
const toDateInputValue = (date) => {
  const localDate = new Date(date.getTime() - date.getTimezoneOffset() * 60000);
  return localDate.toISOString().slice(0, 10);
};
const createInvoiceDraft = () => {
  const today = toDateInputValue(new Date());
  const billingMonth = today.slice(0, 7);
  return {
    invoiceNumber: `INV-${billingMonth.replace("-", "")}-${Math.random()
      .toString(36)
      .slice(2, 8)
      .toUpperCase()}`,
    issueDate: today,
    dueDate: "",
    billingMonth,
    clientName: "",
    clientAddress: "",
    clientEmail: "",
    clientPhone: "",
    placeOfSupply: "",
    items: [{ description: "", hsnSac: "", quantity: 1, unitPrice: 0, taxRate: 0 }],
  };
};
const roundMoney = (value) => Math.round((Number(value) + Number.EPSILON) * 100) / 100;
const makeInvoicePayload = (draft, profile) => {
  const items = draft.items.map((item) => {
    const quantity = Number(item.quantity) || 0;
    const unitPrice = Number(item.unitPrice) || 0;
    const taxRate = Number(item.taxRate) || 0;
    const amount = roundMoney(quantity * unitPrice);
    const taxAmount = roundMoney((amount * taxRate) / 100);
    return {
      description: item.description.trim(),
      hsnSac: item.hsnSac.trim(),
      quantity,
      unitPrice,
      taxRate,
      amount,
      taxAmount,
    };
  });
  const subtotal = roundMoney(items.reduce((sum, item) => sum + item.amount, 0));
  const taxTotal = roundMoney(items.reduce((sum, item) => sum + item.taxAmount, 0));
  return {
    invoiceNumber: draft.invoiceNumber.trim(),
    issueDate: draft.issueDate,
    dueDate: draft.dueDate || null,
    billingMonth: draft.billingMonth,
    company: {
      name: profile.companyName || "",
      address: profile.address || "",
      email: profile.email || "",
      phone: profile.phone || "",
      gstin: profile.gstin || "",
    },
    clientName: draft.clientName.trim(),
    clientAddress: draft.clientAddress.trim(),
    clientEmail: draft.clientEmail.trim(),
    clientPhone: draft.clientPhone.trim(),
    placeOfSupply: draft.placeOfSupply.trim(),
    items,
    subtotal,
    taxTotal,
    total: roundMoney(subtotal + taxTotal),
  };
};

export default function Invoices() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState(null);
  const [busyAction, setBusyAction] = useState("");
  const [uploadProgress, setUploadProgress] = useState(0);
  const [importFile, setImportFile] = useState(null);
  const [importSummary, setImportSummary] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profileLoading, setProfileLoading] = useState(false);
  const [profileLoaded, setProfileLoaded] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [profile, setProfile] = useState({
    companyName: "",
    email: "",
    phone: "",
    address: "",
    gstin: "",
  });
  const [invoiceComposerOpen, setInvoiceComposerOpen] = useState(false);
  const [invoiceDraft, setInvoiceDraft] = useState(null);
  const [invoicePreview, setInvoicePreview] = useState(null);
  const [whatsappInvoices, setWhatsappInvoices] = useState([]);
  const [selectedClientKeys, setSelectedClientKeys] = useState([]);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [templateError, setTemplateError] = useState("");
  const initialDate = new Date();
  const [dashboardYear, setDashboardYear] = useState(initialDate.getFullYear());
  const [dashboardMonth, setDashboardMonth] = useState(initialDate.getMonth() + 1);
  const [dashboard, setDashboard] = useState(null);
  const [dashboardLoading, setDashboardLoading] = useState(true);
  const [dashboardError, setDashboardError] = useState("");
  const [previewPdf, setPreviewPdf] = useState(null);
  const importInputRef = useRef(null);
  const logoInputRef = useRef(null);

  const loadInvoices = async () => {
    setLoading(true);
    setLoadError("");
    try {
      const data = await fetchInvoices();
      setInvoices(data);
      return data;
    } catch (error) {
      setLoadError(getErrorMessage(error, "Unable to load invoices."));
      return [];
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    let active = true;
    fetchInvoices()
      .then((data) => {
        if (active) setInvoices(data);
      })
      .catch((error) => {
        if (active) {
          setLoadError(getErrorMessage(error, "Unable to load invoices."));
        }
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, []);

  useEffect(() => {
    let active = true;
    fetchInvoiceDashboard(dashboardYear, dashboardMonth)
      .then((data) => {
        if (active) {
          setDashboard(data);
          setDashboardError("");
        }
      })
      .catch((error) => {
        if (active) {
          setDashboardError(
            getErrorMessage(error, "Unable to load invoice dashboard."),
          );
        }
      })
      .finally(() => {
        if (active) setDashboardLoading(false);
      });

    return () => {
      active = false;
    };
  }, [dashboardYear, dashboardMonth]);

  useEffect(
    () => () => {
      if (previewPdf?.url) URL.revokeObjectURL(previewPdf.url);
    },
    [previewPdf],
  );

  const loadDashboard = async () => {
    setDashboardLoading(true);
    setDashboardError("");
    try {
      setDashboard(await fetchInvoiceDashboard(dashboardYear, dashboardMonth));
    } catch (error) {
      setDashboardError(
        getErrorMessage(error, "Unable to load invoice dashboard."),
      );
    } finally {
      setDashboardLoading(false);
    }
  };

  const runAction = async (actionId, operation, successMessage) => {
    setBusyAction(actionId);
    setNotice(null);
    try {
      const response = await operation();
      if (response?.success === false) {
        throw new Error(response.message || "The request was not successful.");
      }
      const notification =
        typeof successMessage === "function"
          ? successMessage(response)
          : successMessage;
      setNotice(
        typeof notification === "string"
          ? { type: "success", text: notification }
          : notification,
      );
      return true;
    } catch (error) {
      setNotice({
        type: "error",
        text: getErrorMessage(error, "The request failed. Please try again."),
      });
      return false;
    } finally {
      setBusyAction("");
    }
  };

  const handleImport = async (file) => {
    if (!file) return;
    if (!file.name.toLowerCase().endsWith(".xlsx")) {
      setNotice({ type: "error", text: "Choose a valid .xlsx workbook." });
      return;
    }
    setImportFile(file);
    setImportSummary(null);
    setUploadProgress(0);
    let completedImport = null;
    const succeeded = await runAction(
      "import",
      async () => {
        const result = await importInvoices(file, setUploadProgress);
        setUploadProgress(100);
        const responseData = result?.data ?? result;
        const importedInvoices = getInvoiceRows(result) || [];
        const countValue =
          responseData?.count ??
          responseData?.invoiceCount ??
          responseData?.importedCount;
        const count =
          countValue == null
            ? importedInvoices.length
            : Number(countValue) || 0;
        const rawSkippedRows = responseData?.skippedRows ?? 0;
        const skippedRowDetails = Array.isArray(responseData?.skippedRowDetails)
          ? responseData.skippedRowDetails
          : Array.isArray(rawSkippedRows)
            ? rawSkippedRows
            : Array.isArray(rawSkippedRows?.rows)
              ? rawSkippedRows.rows
              : [];
        const skippedCount = Math.max(
          typeof rawSkippedRows === "number"
            ? rawSkippedRows
            : Number(rawSkippedRows?.count) || 0,
          skippedRowDetails.length,
        );
        const allRowsSkipped = count === 0 && skippedCount > 0;
        if (
          (result?.success === false || responseData?.success === false) &&
          !allRowsSkipped
        ) {
          throw new Error(
            result?.message ||
              responseData?.message ||
              "Invoice spreadsheet import failed.",
          );
        }

        const refreshedInvoices = await loadInvoices();
        await loadDashboard();
        if (refreshedInvoices.length === 0 && importedInvoices.length > 0) {
          setInvoices(importedInvoices);
        }
        completedImport = { count, skippedCount, skippedRowDetails };
        return completedImport;
      },
      ({ count, skippedCount }) =>
        `${count} invoice${count === 1 ? "" : "s"} imported; ${skippedCount} row${skippedCount === 1 ? "" : "s"} skipped.`,
    );
    if (succeeded) setImportSummary(completedImport);
    setImportFile(null);
    if (importInputRef.current) importInputRef.current.value = "";
  };

  const openCompanyProfile = async () => {
    setProfileOpen(true);
    setProfileLoading(true);
    setNotice(null);
    try {
      const savedProfile = await fetchInvoiceProfile();
      if (savedProfile && typeof savedProfile === "object") {
        setProfile((current) => ({
          ...current,
          ...savedProfile,
          gstin: savedProfile.gstin || savedProfile.taxId || current.gstin,
        }));
      }
      setProfileLoaded(true);
    } catch (error) {
      setNotice({
        type: "error",
        text: getErrorMessage(error, "Unable to load company profile."),
      });
    } finally {
      setProfileLoading(false);
    }
  };

  const resetPanelView = () => {
    const now = new Date();
    const year = now.getFullYear();
    const month = now.getMonth() + 1;
    const periodChanged = year !== dashboardYear || month !== dashboardMonth;

    setMobileMenuOpen(false);
    setSelectedClientKeys([]);
    setProfileOpen(false);
    setInvoiceComposerOpen(false);
    setInvoicePreview(null);
    setWhatsappInvoices([]);
    setTemplates([]);
    setSelectedTemplate("");
    setTemplateError("");
    setPreviewPdf(null);
    setImportFile(null);
    setImportSummary(null);
    setNotice(null);
    setLoadError("");
    setDashboardError("");
    setDashboardYear(year);
    setDashboardMonth(month);
    if (importInputRef.current) importInputRef.current.value = "";
    if (logoInputRef.current) logoInputRef.current.value = "";
    setResetConfirmOpen(false);

    if (!periodChanged) loadDashboard();
  };

  const openInvoiceComposer = async () => {
    if (!profileLoaded) {
      setProfileLoading(true);
      try {
        const savedProfile = await fetchInvoiceProfile();
        setProfile((current) => ({
          ...current,
          ...(savedProfile || {}),
          gstin: savedProfile?.gstin || savedProfile?.taxId || current.gstin,
        }));
        setProfileLoaded(true);
      } catch (error) {
        setNotice({
          type: "error",
          text: getErrorMessage(error, "Unable to load company profile."),
        });
        return;
      } finally {
        setProfileLoading(false);
      }
    }
    setInvoiceDraft(createInvoiceDraft());
    setInvoiceComposerOpen(true);
    setNotice(null);
  };

  const updateInvoiceDraft = (field, value) => {
    setInvoiceDraft((current) => ({ ...current, [field]: value }));
  };

  const updateInvoiceDraftItem = (index, field, value) => {
    setInvoiceDraft((current) => ({
      ...current,
      items: current.items.map((item, itemIndex) =>
        itemIndex === index ? { ...item, [field]: value } : item,
      ),
    }));
  };

  const handleGenerateInvoice = (event) => {
    event.preventDefault();
    const items = invoiceDraft?.items.filter(
      (item) => item.description.trim(),
    );
    if (!invoiceDraft?.clientName.trim() || !items?.length) {
      setNotice({
        type: "error",
        text: "Enter the client name and at least one invoice item.",
      });
      return;
    }

    const invoice = makeInvoicePayload({ ...invoiceDraft, items }, profile);
    setInvoicePreview(invoice);
    setInvoiceComposerOpen(false);
    setNotice({
      type: "success",
      text: "One-page invoice preview is ready. This frontend draft is not saved to the backend.",
    });
  };

  const printInvoice = () => {
    if (!invoicePreview) return;
    const previousTitle = document.title;
    document.title = invoicePreview.invoiceNumber;
    window.print();
    window.setTimeout(() => {
      document.title = previousTitle;
    }, 1000);
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    const succeeded = await runAction(
      "profile",
      () => updateInvoiceProfile(profile),
      "Company profile saved.",
    );
    if (succeeded) {
      setProfileLoaded(true);
      setProfileOpen(false);
    }
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setNotice({ type: "error", text: "Logo must be a PNG or JPEG image." });
      return;
    }
    setUploadProgress(0);
    await runAction(
      "logo",
      async () => {
        const response = await uploadInvoiceLogo(file, setUploadProgress);
        setUploadProgress(100);
        return response;
      },
      "Company logo uploaded.",
    );
  };

  const handleDownload = async (invoice) => {
    const id = getInvoiceId(invoice);
    if (!id) {
      setNotice({ type: "error", text: "This invoice has no download ID." });
      return;
    }
    const succeeded = await runAction(
      `download-${id}`,
      async () => {
        const pdf = await downloadInvoicePdf(id);
        const blob =
          pdf instanceof Blob ? pdf : new Blob([pdf], { type: "application/pdf" });
        const url = URL.createObjectURL(blob);
        const anchor = document.createElement("a");
        anchor.href = url;
        anchor.download = `invoice-${getInvoiceNumber(invoice)}.pdf`;
        document.body.appendChild(anchor);
        anchor.click();
        anchor.remove();
        URL.revokeObjectURL(url);
      },
      "Invoice PDF downloaded.",
    );
    return succeeded;
  };

  const handlePreview = async (pdfUrl, invoiceNumber) => {
    if (!pdfUrl) {
      setNotice({ type: "error", text: "No PDF preview is available for this invoice." });
      return;
    }
    await runAction(
      `preview-${invoiceNumber}`,
      async () => {
        const pdf = await fetchInvoicePdfPreview(pdfUrl);
        const blob =
          pdf instanceof Blob ? pdf : new Blob([pdf], { type: "application/pdf" });
        setPreviewPdf({
          label: invoiceNumber,
          url: URL.createObjectURL(blob),
        });
      },
      "Invoice PDF preview opened.",
    );
  };

  const handleEmail = async (invoice) => {
    const id = getInvoiceId(invoice);
    if (!id) {
      setNotice({ type: "error", text: "This invoice has no email ID." });
      return;
    }
    const sent = await runAction(
      `email-${id}`,
      () => emailInvoicePdf(id),
      `Invoice emailed to ${invoice.email || invoice.client?.email || "the client"}.`,
    );
    if (sent) await Promise.all([loadInvoices(), loadDashboard()]);
  };

  const sendInvoiceBatch = async (actionId, targets, sendRequest) => {
    if (targets.length === 0) {
      setNotice({
        type: "error",
        text: "Select at least one client with invoices first.",
      });
      return false;
    }

    return runAction(
      actionId,
      async () => {
        const result = { sent: 0, failures: [] };
        for (const invoice of targets) {
          const invoiceNumber = getInvoiceNumber(invoice);
          const id = getInvoiceId(invoice);
          if (!id) {
            result.failures.push(`${invoiceNumber}: missing invoice ID`);
            continue;
          }
          try {
            const response = await sendRequest(id, invoice);
            if (response?.success === false) {
              throw new Error(response.message || "Send request failed.");
            }
            result.sent += 1;
          } catch (error) {
            result.failures.push(
              `${invoiceNumber}: ${getErrorMessage(error, "Send failed")}`,
            );
          }
        }
        await Promise.all([loadInvoices(), loadDashboard()]);
        return result;
      },
      ({ sent, failures }) => ({
        type: failures.length > 0 ? "error" : "success",
        text: [
          `${sent} invoice${sent === 1 ? "" : "s"} sent`,
          `${failures.length} failed`,
          ...failures.slice(0, 3),
          ...(failures.length > 3
            ? [`and ${failures.length - 3} more failures`]
            : []),
        ].join(". "),
      }),
    );
  };

  const handleBulkEmail = () =>
    sendInvoiceBatch(
      "bulk-email",
      selectedClientInvoices,
      (invoiceId) => emailInvoicePdf(invoiceId),
    );

  const openWhatsappDialog = async (targets) => {
    const targetInvoices = (Array.isArray(targets) ? targets : [targets]).filter(
      Boolean,
    );
    if (targetInvoices.length === 0) {
      setNotice({
        type: "error",
        text: "Select at least one client with invoices first.",
      });
      return;
    }
    setWhatsappInvoices(targetInvoices);
    setSelectedTemplate("");
    setTemplateError("");
    setTemplates([]);
    try {
      const list = await fetchInvoiceWhatsappTemplates();
      setTemplates(list);
      const firstTemplate = list.find((template) => {
        const header = template?.components?.find(
          (component) => component.type?.toUpperCase() === "HEADER",
        );
        return header?.format?.toUpperCase() === "DOCUMENT";
      });
      if (firstTemplate) setSelectedTemplate(getTemplateName(firstTemplate));
      if (!firstTemplate) {
        setTemplateError("No approved document-header templates are available.");
      }
    } catch (error) {
      setTemplateError(
        getErrorMessage(error, "Unable to load WhatsApp templates."),
      );
    }
  };

  const handleWhatsappSend = async (event) => {
    event.preventDefault();
    if (whatsappInvoices.length === 0 || !selectedTemplate) return;
    await sendInvoiceBatch(
      "bulk-whatsapp",
      whatsappInvoices,
      (invoiceId) => sendInvoiceWhatsapp(invoiceId, selectedTemplate),
    );
    setWhatsappInvoices([]);
  };

  const documentTemplates = templates.filter((template) =>
    template?.components?.some(
      (component) =>
        component.type?.toUpperCase() === "HEADER" &&
        component.format?.toUpperCase() === "DOCUMENT",
    ),
  );
  const totalValue = invoices.reduce(
    (sum, invoice) => sum + (Number(getAmount(invoice)) || 0),
    0,
  );
  const dashboardSummary = dashboard?.summary || {};
  const emailCounts = getDeliveryCounts(dashboardSummary.email);
  const whatsappCounts = getDeliveryCounts(dashboardSummary.whatsapp);
  const currentYear = new Date().getFullYear();
  const dashboardYears = Array.from({ length: 7 }, (_, index) => currentYear - 3 + index);
  const monthOptions = [
    "January",
    "February",
    "March",
    "April",
    "May",
    "June",
    "July",
    "August",
    "September",
    "October",
    "November",
    "December",
  ];
  const dashboardClients = dashboard?.clients || [];
  const dashboardClientKeys = dashboardClients.map(getClientSelectionKey);
  const allClientsSelected =
    dashboardClientKeys.length > 0 &&
    dashboardClientKeys.every((key) => selectedClientKeys.includes(key));
  const selectedClientInvoices = dashboardClients
    .filter((client, index) =>
      selectedClientKeys.includes(getClientSelectionKey(client, index)),
    )
    .flatMap((client) =>
      (client.months || []).flatMap((month) =>
        (month.invoices || []).map((invoice) => ({
          ...invoice,
          clientName: invoice.clientName || client.name,
          phone: invoice.phone || client.phone,
        })),
      ),
    )
    .filter(
      (invoice, index, invoicesForSelection) =>
        invoicesForSelection.findIndex(
          (item) =>
            getInvoiceSelectionKey(item) === getInvoiceSelectionKey(invoice),
        ) === index,
    );
  const draftTotals = invoiceDraft
    ? makeInvoicePayload(invoiceDraft, profile)
    : null;

  return (
    <div className="flex h-dvh w-full overflow-hidden bg-slate-50 font-sans">
      <div className="hidden h-full shrink-0 lg:block">
        <Sidebar />
      </div>

      {mobileMenuOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <button
            type="button"
            aria-label="Close navigation menu"
            className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs"
            onClick={() => setMobileMenuOpen(false)}
          />
          <div className="relative z-10 h-full w-72 max-w-[85vw] bg-white shadow-2xl">
            <Sidebar onCloseMobile={() => setMobileMenuOpen(false)} />
          </div>
        </div>
      )}

      <main className="flex h-full min-w-0 flex-1 flex-col overflow-hidden">
        <header className="flex shrink-0 items-center justify-between gap-3 border-b border-slate-200/80 bg-white px-4 py-3 sm:px-6">
          <div className="flex min-w-0 items-center gap-3">
            <button
              type="button"
              onClick={() => setMobileMenuOpen(true)}
              aria-label="Open navigation menu"
              className="rounded-xl p-2 text-slate-700 hover:bg-slate-100 lg:hidden"
            >
              <Menu className="h-5 w-5" />
            </button>
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border border-cyan-100 bg-cyan-50 text-cyan-700">
              <FileText className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <h1 className="truncate text-sm font-bold text-slate-900 sm:text-base">
                Invoice Management
              </h1>
              <p className="hidden text-xs text-slate-500 sm:block">
                Import, manage and deliver client invoices
              </p>
            </div>
          </div>
          <div className="flex shrink-0 items-center gap-2">
            <button
              type="button"
              onClick={openInvoiceComposer}
              className="inline-flex items-center gap-2 rounded-xl bg-cyan-700 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-800"
            >
              <Plus className="h-4 w-4" />
              <span className="hidden sm:inline">Create invoice</span>
            </button>
            <button
              type="button"
              onClick={openCompanyProfile}
              disabled={profileLoading}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">Company profile</span>
            </button>
            <button
              type="button"
              onClick={() => setResetConfirmOpen(true)}
              disabled={Boolean(busyAction)}
              className="inline-flex items-center gap-2 rounded-xl border border-rose-200 bg-white px-3 py-2 text-xs font-semibold text-rose-700 hover:bg-rose-50 disabled:opacity-50"
              title="Clear panel filters and temporary UI state"
            >
              <RotateCcw className="h-4 w-4" />
              <span className="hidden sm:inline">Reset view</span>
            </button>
            <button
              type="button"
              onClick={loadInvoices}
              disabled={loading}
              aria-label="Refresh invoices"
              className="rounded-xl border border-slate-200 bg-white p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
            >
              <RefreshCw className={`h-4 w-4 ${loading ? "animate-spin" : ""}`} />
            </button>
          </div>
        </header>

        <div className="flex-1 space-y-5 overflow-y-auto p-3 sm:p-6">
          {notice && (
            <div
              role={notice.type === "error" ? "alert" : "status"}
              className={`flex items-start gap-2 rounded-xl border px-4 py-3 text-xs ${
                notice.type === "error"
                  ? "border-rose-200 bg-rose-50 text-rose-700"
                  : "border-emerald-200 bg-emerald-50 text-emerald-700"
              }`}
            >
              {notice.type === "error" ? (
                <AlertCircle className="h-4 w-4 shrink-0" />
              ) : (
                <CheckCircle2 className="h-4 w-4 shrink-0" />
              )}
              {notice.text}
              <button
                type="button"
                aria-label="Dismiss notification"
                onClick={() => setNotice(null)}
                className="ml-auto"
              >
                <X className="h-4 w-4" />
              </button>
            </div>
          )}

          <section className="space-y-4">
            <div className="flex flex-col gap-3 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Invoice dashboard</h2>
                <p className="mt-1 text-[11px] text-slate-500">
                  Monthly invoice totals and delivery status by client.
                </p>
              </div>
              <div className="flex items-center gap-2">
                <label className="sr-only" htmlFor="invoice-dashboard-month">Month</label>
                <select
                  id="invoice-dashboard-month"
                  value={dashboardMonth}
                  onChange={(event) => {
                    setDashboardLoading(true);
                    setSelectedClientKeys([]);
                    setDashboardMonth(Number(event.target.value));
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-cyan-500"
                >
                  {monthOptions.map((month, index) => (
                    <option key={month} value={index + 1}>{month}</option>
                  ))}
                </select>
                <label className="sr-only" htmlFor="invoice-dashboard-year">Year</label>
                <select
                  id="invoice-dashboard-year"
                  value={dashboardYear}
                  onChange={(event) => {
                    setDashboardLoading(true);
                    setSelectedClientKeys([]);
                    setDashboardYear(Number(event.target.value));
                  }}
                  className="rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs text-slate-700 outline-none focus:border-cyan-500"
                >
                  {dashboardYears.map((year) => (
                    <option key={year} value={year}>{year}</option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={loadDashboard}
                  disabled={dashboardLoading}
                  aria-label="Refresh invoice dashboard"
                  className="rounded-xl border border-slate-200 p-2 text-slate-600 hover:bg-slate-50 disabled:opacity-50"
                >
                  <RefreshCw className={`h-4 w-4 ${dashboardLoading ? "animate-spin" : ""}`} />
                </button>
              </div>
            </div>

            {dashboardError && (
              <div role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {dashboardError}
                <button type="button" onClick={loadDashboard} className="ml-2 font-bold underline">
                  Retry
                </button>
              </div>
            )}

            <div className="grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Invoices this month</p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {dashboardLoading ? "—" : dashboardSummary.invoiceCount ?? 0}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-slate-500">Monthly amount</p>
                <p className="mt-1 text-xl font-extrabold text-slate-900">
                  {dashboardLoading ? "—" : formatCurrency(dashboardSummary.totalAmount ?? 0)}
                </p>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-indigo-600">Email delivery</p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                  <span className="font-semibold text-emerald-700">Sent {emailCounts.sentCount}</span>
                  <span className="font-semibold text-rose-700">Failed {emailCounts.failedCount}</span>
                  <span className="text-slate-500">Not sent {emailCounts.notSentCount}</span>
                </div>
              </div>
              <div className="rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
                <p className="text-[10px] font-bold uppercase tracking-wider text-emerald-700">WhatsApp delivery</p>
                <div className="mt-2 flex flex-wrap gap-x-3 gap-y-1 text-[11px]">
                  <span className="font-semibold text-emerald-700">Sent {whatsappCounts.sentCount}</span>
                  <span className="font-semibold text-rose-700">Failed {whatsappCounts.failedCount}</span>
                  <span className="text-slate-500">Not sent {whatsappCounts.notSentCount}</span>
                </div>
              </div>
            </div>

            <div className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
              <div className="flex flex-col gap-3 border-b border-slate-100 px-4 py-3 sm:px-5">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                  <h3 className="text-xs font-bold text-slate-800">
                    Client breakdown
                    {dashboard?.period && (
                      <span className="ml-2 font-normal text-slate-500">
                        {monthOptions[(dashboard.period.month || dashboardMonth) - 1]} {dashboard.period.year}
                      </span>
                    )}
                  </h3>
                  <div className="flex flex-wrap items-center gap-2">
                    <label className="mr-1 inline-flex items-center gap-1.5 text-[10px] font-medium text-slate-600">
                      <input
                        type="checkbox"
                        checked={allClientsSelected}
                        disabled={dashboardLoading || dashboardClientKeys.length === 0}
                        onChange={(event) =>
                          setSelectedClientKeys(
                            event.target.checked ? dashboardClientKeys : [],
                          )
                        }
                        className="rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                      />
                      Select all
                    </label>
                    <span className="text-[10px] text-slate-500">
                      {selectedClientKeys.length} clients · {selectedClientInvoices.length} invoices
                    </span>
                    <button
                      type="button"
                      onClick={handleBulkEmail}
                      disabled={selectedClientInvoices.length === 0 || busyAction === "bulk-email" || dashboardLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-indigo-200 bg-indigo-50 px-2.5 py-1.5 text-[10px] font-semibold text-indigo-700 hover:bg-indigo-100 disabled:opacity-50"
                    >
                      {busyAction === "bulk-email" ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <Mail className="h-3 w-3" />
                      )}
                      Email selected
                    </button>
                    <button
                      type="button"
                      onClick={() => openWhatsappDialog(selectedClientInvoices)}
                      disabled={selectedClientInvoices.length === 0 || busyAction === "bulk-whatsapp" || dashboardLoading}
                      className="inline-flex items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-2.5 py-1.5 text-[10px] font-semibold text-emerald-700 hover:bg-emerald-100 disabled:opacity-50"
                    >
                      {busyAction === "bulk-whatsapp" ? (
                        <Loader2 className="h-3 w-3 animate-spin" />
                      ) : (
                        <MessageCircle className="h-3 w-3" />
                      )}
                      WhatsApp selected
                    </button>
                  </div>
                </div>
              </div>
              {dashboardLoading ? (
                <div className="flex items-center justify-center gap-2 p-8 text-xs text-slate-500">
                  <Loader2 className="h-4 w-4 animate-spin text-cyan-600" />
                  Loading monthly dashboard…
                </div>
              ) : !dashboardError && (dashboard?.clients || []).length === 0 ? (
                <p className="p-8 text-center text-xs text-slate-500">
                  No client invoices found for this month.
                </p>
              ) : (
                <div className="divide-y divide-slate-100">
                  {dashboardClients.map((client, clientIndex) => {
                    const clientKey = getClientSelectionKey(client, clientIndex);
                    return (
                    <article key={clientKey} className="p-4 sm:px-5">
                      <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
                        <div className="flex items-start gap-2">
                          <input
                            type="checkbox"
                            aria-label={`Select invoices for ${client.name || "client"}`}
                            checked={selectedClientKeys.includes(clientKey)}
                            disabled={dashboardLoading}
                            onChange={(event) =>
                              setSelectedClientKeys((current) =>
                                event.target.checked
                                  ? [...new Set([...current, clientKey])]
                                  : current.filter((key) => key !== clientKey),
                              )
                            }
                            className="mt-0.5 rounded border-slate-300 text-cyan-600 focus:ring-cyan-500"
                          />
                          <div>
                            <h4 className="text-xs font-bold text-slate-900">{client.name || "Unknown client"}</h4>
                            {client.phone && <p className="mt-0.5 text-[10px] text-slate-500">{client.phone}</p>}
                          </div>
                        </div>
                        <span className="text-xs font-bold text-slate-800">
                          {formatCurrency((client.months || []).reduce(
                            (sum, entry) => sum + (Number(entry.totalAmount) || 0),
                            0,
                          ))}
                        </span>
                      </div>

                      <div className="mt-3 space-y-3">
                        {(client.months || []).map((entry, monthIndex) => (
                          <div key={`${entry.month || "month"}-${monthIndex}`} className="rounded-xl border border-slate-100 bg-slate-50/70 p-3">
                            <div className="flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
                              <div>
                                <span className="text-[11px] font-bold text-slate-700">{entry.month || "Selected month"}</span>
                                <span className="ml-2 text-[10px] text-slate-500">
                                  {(entry.invoices || []).length} {(entry.invoices || []).length === 1 ? "invoice" : "invoices"}
                                </span>
                              </div>
                              <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
                                <span className="text-[11px] font-bold text-slate-800">{formatCurrency(entry.totalAmount)}</span>
                                <span className="text-[10px] text-indigo-700">
                                  Email: {Number(entry.email?.sentCount) || 0} sent · {Number(entry.email?.failedCount) || 0} failed
                                </span>
                                <span className="text-[10px] text-emerald-700">
                                  WhatsApp: {Number(entry.whatsapp?.sentCount) || 0} sent · {Number(entry.whatsapp?.failedCount) || 0} failed
                                </span>
                              </div>
                            </div>

                            {(entry.invoices || []).length > 0 && (
                              <div className="mt-2 divide-y divide-slate-200/70 border-t border-slate-200/70">
                                {entry.invoices.map((invoice, invoiceIndex) => {
                                  const invoiceNumber = invoice.invoiceNumber || `Invoice ${invoiceIndex + 1}`;
                                  const previewAction = `preview-${invoiceNumber}`;
                                  const emailStatus = getDeliveryStatus(invoice, "email");
                                  const whatsappStatus = getDeliveryStatus(invoice, "whatsapp");
                                  const whatsappDeliveryStatus = getWhatsappDeliveryStatus(invoice);
                                  const whatsappError = getWhatsappError(invoice);
                                  return (
                                    <div key={`${invoiceNumber}-${invoiceIndex}`} className="flex flex-col gap-2 py-2.5 sm:flex-row sm:items-center sm:justify-between">
                                      <div className="flex min-w-0 items-center gap-3">
                                        <span className="truncate text-[11px] font-semibold text-slate-800">{invoiceNumber}</span>
                                        <span className="shrink-0 text-[11px] text-slate-600">{formatCurrency(invoice.total)}</span>
                                      </div>
                                      <div className="flex flex-wrap items-center gap-2">
                                        <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${getStatusClass(emailStatus)}`}>
                                          Email: {emailStatus}
                                        </span>
                                        <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${getStatusClass(whatsappStatus)}`}>
                                          WhatsApp: {whatsappStatus}
                                        </span>
                                        <span className={`rounded-full px-2 py-1 text-[9px] font-bold ${getStatusClass(whatsappDeliveryStatus)}`}>
                                          Delivery: {whatsappDeliveryStatus}
                                        </span>
                                        {invoice.pdfUrl && (
                                          <button
                                            type="button"
                                            onClick={() => handlePreview(invoice.pdfUrl, invoiceNumber)}
                                            disabled={busyAction === previewAction}
                                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 bg-white px-2 py-1.5 text-[10px] font-semibold text-slate-700 hover:border-cyan-200 hover:text-cyan-700 disabled:opacity-50"
                                          >
                                            {busyAction === previewAction ? (
                                              <Loader2 className="h-3 w-3 animate-spin" />
                                            ) : (
                                              <Eye className="h-3 w-3" />
                                            )}
                                            Preview PDF
                                          </button>
                                        )}
                                      </div>
                                      {(whatsappError ||
                                        String(whatsappStatus).toLowerCase() === "failed" ||
                                        String(whatsappDeliveryStatus).toLowerCase() === "failed") && (
                                        <p className="text-[10px] text-rose-700 sm:ml-auto">
                                          WhatsApp detail: {whatsappError || "Delivery failed; no error details were provided."}
                                        </p>
                                      )}
                                    </div>
                                  );
                                })}
                              </div>
                            )}
                          </div>
                        ))}
                      </div>
                    </article>
                    );
                  })}
                </div>
              )}
            </div>
          </section>

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
              <div>
                <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  Import Excel invoices
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Choose an .xlsx workbook to import it immediately. Same invoice-number rows are grouped. The backend creates a default company profile on first use; add your details and logo any time.
                </p>
              </div>
              <div className="flex min-w-0 flex-col gap-2 sm:w-72">
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(event) => {
                    const file = event.target.files?.[0];
                    event.target.value = "";
                    handleImport(file);
                  }}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => importInputRef.current?.click()}
                  disabled={busyAction === "import"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {busyAction === "import" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  {busyAction === "import" ? "Importing invoices…" : "Choose Excel to import"}
                </button>
                {importFile && (
                  <p className="truncate text-[10px] text-slate-500" title={importFile.name}>
                    Selected: {importFile.name}
                  </p>
                )}
                {busyAction === "import" && (
                  <div className="space-y-1">
                    <div
                      role="progressbar"
                      aria-label="Excel upload progress"
                      aria-valuemin="0"
                      aria-valuemax="100"
                      aria-valuenow={uploadProgress}
                      className="h-1.5 overflow-hidden rounded-full bg-slate-200"
                    >
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-[width]"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="text-right text-[10px] text-slate-500">
                      {uploadProgress === 100
                        ? "Processing imported invoices…"
                        : `Uploading ${uploadProgress}%`}
                    </p>
                  </div>
                )}
                {importSummary && (
                  <div className="rounded-lg border border-emerald-100 bg-emerald-50 p-2 text-[10px] text-emerald-800">
                    <p className="font-semibold">
                      Imported: {importSummary.count} · Skipped: {importSummary.skippedCount}
                    </p>
                    {importSummary.skippedRowDetails.length > 0 && (
                      <ul className="mt-1 list-inside list-disc space-y-0.5">
                        {importSummary.skippedRowDetails.slice(0, 5).map((row, index) => (
                          <li key={`${getSkippedRowLabel(row, index)}-${index}`}>
                            {getSkippedRowLabel(row, index)}
                          </li>
                        ))}
                        {importSummary.skippedRowDetails.length > 5 && (
                          <li>And {importSummary.skippedRowDetails.length - 5} more skipped rows</li>
                        )}
                      </ul>
                    )}
                    {importSummary.skippedCount > 0 &&
                      importSummary.skippedRowDetails.length === 0 && (
                        <p className="mt-1">
                          Skipped row details were not returned by the API.
                        </p>
                      )}
                  </div>
                )}
              </div>
            </div>

            <div className="flex items-center justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs">
              <div>
                <p className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  Invoices in account
                </p>
                <p className="mt-1 text-2xl font-extrabold text-slate-900">
                  {loading ? "—" : invoices.length}
                </p>
                <p className="text-[11px] text-slate-500">
                  Total value: {formatCurrency(totalValue)}
                </p>
              </div>
              <div className="flex flex-col gap-2">
                <input
                  ref={logoInputRef}
                  type="file"
                  accept="image/png,image/jpeg"
                  onChange={handleLogoUpload}
                  className="hidden"
                />
                <button
                  type="button"
                  onClick={() => logoInputRef.current?.click()}
                  disabled={busyAction === "logo"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl border border-slate-200 px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-50"
                >
                  {busyAction === "logo" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <ImagePlus className="h-4 w-4" />
                  )}
                  Upload logo
                </button>
                {busyAction === "logo" && (
                  <div className="space-y-1">
                    <div
                      role="progressbar"
                      aria-label="Logo upload progress"
                      aria-valuemin="0"
                      aria-valuemax="100"
                      aria-valuenow={uploadProgress}
                      className="h-1.5 overflow-hidden rounded-full bg-slate-200"
                    >
                      <div
                        className="h-full rounded-full bg-emerald-500 transition-[width]"
                        style={{ width: `${uploadProgress}%` }}
                      />
                    </div>
                    <p className="text-right text-[10px] text-slate-500">
                      Uploading {uploadProgress}%
                    </p>
                  </div>
                )}
                <span className="text-center text-[10px] text-slate-400">
                  PNG or JPEG
                </span>
              </div>
            </div>
          </section>

          <section className="overflow-hidden rounded-2xl border border-slate-200/80 bg-white shadow-2xs">
            <div className="flex flex-col gap-1 border-b border-slate-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-5">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Invoices</h2>
                <p className="mt-0.5 text-[11px] text-slate-500">
                  PDF invoice server par banti hai. Download icon se PDF lein; email icon se client ke email par bhejein; WhatsApp icon se approved document template chunein aur client ke phone par bhejein. SMTP/Meta settings configured honi chahiye.
                </p>
              </div>
              <span className="text-[11px] font-medium text-slate-500">
                {invoices.length} {invoices.length === 1 ? "invoice" : "invoices"}
              </span>
            </div>

            {loadError && (
              <div role="alert" className="m-4 rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">
                {loadError}
                <button type="button" onClick={loadInvoices} className="ml-2 font-bold underline">
                  Retry
                </button>
              </div>
            )}

            <div className="overflow-x-auto">
              <table className="w-full min-w-[780px] text-left">
                <thead className="bg-slate-50 text-[10px] uppercase tracking-wider text-slate-500">
                  <tr>
                    <th className="px-5 py-3 font-bold">Invoice</th>
                    <th className="px-5 py-3 font-bold">Client</th>
                    <th className="px-5 py-3 font-bold">Date</th>
                    <th className="px-5 py-3 font-bold">Due date</th>
                    <th className="px-5 py-3 text-right font-bold">Total</th>
                    <th className="px-5 py-3 text-right font-bold">Actions</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100">
                  {loading ? (
                    <tr>
                      <td colSpan="6" className="px-5 py-12 text-center text-xs text-slate-500">
                        <Loader2 className="mx-auto mb-2 h-5 w-5 animate-spin text-cyan-600" />
                        Loading invoices…
                      </td>
                    </tr>
                  ) : !loadError && invoices.length === 0 ? (
                    <tr>
                      <td colSpan="6" className="px-5 py-12 text-center">
                        <FileText className="mx-auto mb-2 h-6 w-6 text-slate-300" />
                        <p className="text-xs font-semibold text-slate-600">No invoices yet</p>
                        <p className="mt-1 text-[11px] text-slate-400">
                          Import your Excel workbook to create invoices.
                        </p>
                      </td>
                    </tr>
                  ) : (
                    invoices.map((invoice, index) => {
                      const id = getInvoiceId(invoice) || `${getInvoiceNumber(invoice)}-${index}`;
                      const emailing = busyAction === `email-${getInvoiceId(invoice)}`;
                      const downloading = busyAction === `download-${getInvoiceId(invoice)}`;
                      return (
                        <tr key={id} className="text-xs hover:bg-slate-50/70">
                          <td className="px-5 py-4 font-bold text-slate-900">
                            {getInvoiceNumber(invoice)}
                          </td>
                          <td className="px-5 py-4">
                            <p className="font-semibold text-slate-800">{getClientName(invoice)}</p>
                            <p className="mt-0.5 text-[10px] text-slate-500">
                              {invoice.email || invoice.client?.email || invoice.phone || invoice.client?.phone || ""}
                            </p>
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {formatDate(invoice.date || invoice.invoiceDate)}
                          </td>
                          <td className="px-5 py-4 text-slate-600">
                            {formatDate(invoice.dueDate || invoice.due_date)}
                          </td>
                          <td className="px-5 py-4 text-right font-bold text-slate-900">
                            {formatCurrency(getAmount(invoice))}
                          </td>
                          <td className="px-5 py-4">
                            <div className="flex justify-end gap-1.5">
                              <button
                                type="button"
                                title="Download invoice PDF"
                                aria-label={`Download invoice ${getInvoiceNumber(invoice)}`}
                                disabled={downloading || loading}
                                onClick={() => handleDownload(invoice)}
                                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-cyan-200 hover:bg-cyan-50 hover:text-cyan-700 disabled:opacity-50"
                              >
                                {downloading ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Download className="h-3.5 w-3.5" />}
                              </button>
                              <button
                                type="button"
                                title="Email invoice PDF"
                                aria-label={`Email invoice ${getInvoiceNumber(invoice)}`}
                                disabled={emailing || loading}
                                onClick={() => handleEmail(invoice)}
                                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-indigo-200 hover:bg-indigo-50 hover:text-indigo-700 disabled:opacity-50"
                              >
                                {emailing ? <Loader2 className="h-3.5 w-3.5 animate-spin" /> : <Mail className="h-3.5 w-3.5" />}
                              </button>
                              <button
                                type="button"
                                title="Send invoice on WhatsApp"
                                aria-label={`Send invoice ${getInvoiceNumber(invoice)} on WhatsApp`}
                                disabled={loading}
                                onClick={() => openWhatsappDialog(invoice)}
                                className="rounded-lg border border-slate-200 p-2 text-slate-600 hover:border-emerald-200 hover:bg-emerald-50 hover:text-emerald-700 disabled:opacity-50"
                              >
                                <MessageCircle className="h-3.5 w-3.5" />
                              </button>
                            </div>
                          </td>
                        </tr>
                      );
                    })
                  )}
                </tbody>
              </table>
            </div>
          </section>
        </div>
      </main>

      {invoiceComposerOpen && invoiceDraft && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-3 sm:p-5">
          <form
            onSubmit={handleGenerateInvoice}
            className="max-h-[94vh] w-full max-w-4xl overflow-y-auto rounded-2xl bg-white p-4 shadow-2xl sm:p-6"
          >
            <div className="mb-5 flex items-start justify-between gap-3">
              <div>
                <h2 className="text-base font-bold text-slate-900">Create invoice</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Fill in the client and line items. The preview is formatted to fit on one A4 page.
                </p>
              </div>
              <button
                type="button"
                aria-label="Close invoice form"
                onClick={() => setInvoiceComposerOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </div>

            <div className="space-y-5">
              <section>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                  Invoice details
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
                  {[
                    ["invoiceNumber", "Invoice number", "text"],
                    ["issueDate", "Issue date", "date"],
                    ["dueDate", "Due date (optional)", "date"],
                    ["billingMonth", "Billing month", "month"],
                  ].map(([field, label, type]) => (
                    <label key={field} className="space-y-1 text-[11px] font-semibold text-slate-600">
                      {label}
                      <input
                        type={type}
                        value={invoiceDraft[field]}
                        required={field !== "dueDate"}
                        onChange={(event) => updateInvoiceDraft(field, event.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-normal text-slate-800 outline-none focus:border-cyan-500"
                      />
                    </label>
                  ))}
                </div>
              </section>

              <section>
                <h3 className="mb-2 text-xs font-bold uppercase tracking-wide text-slate-600">
                  Bill to
                </h3>
                <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
                  {[
                    ["clientName", "Client name", "text"],
                    ["clientEmail", "Client email", "email"],
                    ["clientPhone", "Client phone", "tel"],
                    ["placeOfSupply", "Place of supply", "text"],
                  ].map(([field, label, type]) => (
                    <label key={field} className="space-y-1 text-[11px] font-semibold text-slate-600">
                      {label}
                      <input
                        type={type}
                        value={invoiceDraft[field]}
                        required={field === "clientName"}
                        onChange={(event) => updateInvoiceDraft(field, event.target.value)}
                        className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-normal text-slate-800 outline-none focus:border-cyan-500"
                      />
                    </label>
                  ))}
                  <label className="space-y-1 text-[11px] font-semibold text-slate-600 sm:col-span-2 lg:col-span-3">
                    Client address
                    <textarea
                      rows="2"
                      maxLength="240"
                      value={invoiceDraft.clientAddress}
                      onChange={(event) => updateInvoiceDraft("clientAddress", event.target.value)}
                      className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-normal text-slate-800 outline-none focus:border-cyan-500"
                    />
                  </label>
                </div>
              </section>

              <section>
                <div className="mb-2 flex items-center justify-between gap-2">
                  <h3 className="text-xs font-bold uppercase tracking-wide text-slate-600">
                    Items
                  </h3>
                  <button
                    type="button"
                    disabled={invoiceDraft.items.length >= 8}
                    onClick={() =>
                      setInvoiceDraft((current) => ({
                        ...current,
                        items: [
                          ...current.items,
                          { description: "", hsnSac: "", quantity: 1, unitPrice: 0, taxRate: 0 },
                        ],
                      }))
                    }
                    className="inline-flex items-center gap-1 rounded-lg border border-cyan-200 px-2.5 py-1.5 text-[10px] font-semibold text-cyan-700 hover:bg-cyan-50 disabled:opacity-50"
                  >
                    <Plus className="h-3 w-3" />
                    Add item {invoiceDraft.items.length}/8
                  </button>
                </div>

                <div className="space-y-3">
                  {invoiceDraft.items.map((item, index) => (
                    <div key={index} className="rounded-xl border border-slate-200 bg-slate-50/60 p-3">
                      <div className="mb-2 flex items-center justify-between">
                        <span className="text-[10px] font-bold text-slate-500">
                          Item {index + 1}
                        </span>
                        <button
                          type="button"
                          aria-label={`Remove item ${index + 1}`}
                          disabled={invoiceDraft.items.length <= 1}
                          onClick={() =>
                            setInvoiceDraft((current) => ({
                              ...current,
                              items: current.items.filter((_, itemIndex) => itemIndex !== index),
                            }))
                          }
                          className="rounded-md p-1 text-slate-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-30"
                        >
                          <X className="h-3.5 w-3.5" />
                        </button>
                      </div>
                      <div className="grid gap-2 sm:grid-cols-2 lg:grid-cols-6">
                        <label className="space-y-1 text-[10px] font-semibold text-slate-600 sm:col-span-2 lg:col-span-2">
                          Description
                          <input
                            type="text"
                            maxLength="90"
                            required
                            value={item.description}
                            onChange={(event) => updateInvoiceDraftItem(index, "description", event.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-normal text-slate-800 outline-none focus:border-cyan-500"
                          />
                        </label>
                        <label className="space-y-1 text-[10px] font-semibold text-slate-600">
                          HSN/SAC
                          <input
                            type="text"
                            maxLength="20"
                            value={item.hsnSac}
                            onChange={(event) => updateInvoiceDraftItem(index, "hsnSac", event.target.value)}
                            className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-normal text-slate-800 outline-none focus:border-cyan-500"
                          />
                        </label>
                        {[
                          ["quantity", "Quantity", "0.01"],
                          ["unitPrice", "Unit price (₹)", "0"],
                          ["taxRate", "Tax %", "0"],
                        ].map(([field, label, min]) => (
                          <label key={field} className="space-y-1 text-[10px] font-semibold text-slate-600">
                            {label}
                            <input
                              type="number"
                              min={min}
                              step="any"
                              required
                              value={item[field]}
                              onChange={(event) => updateInvoiceDraftItem(index, field, event.target.value)}
                              className="w-full rounded-lg border border-slate-200 bg-white px-2.5 py-2 text-xs font-normal text-slate-800 outline-none focus:border-cyan-500"
                            />
                          </label>
                        ))}
                      </div>
                      <p className="mt-2 text-right text-[10px] text-slate-500">
                        Line amount: {formatCurrency(draftTotals?.items[index]?.amount || 0)} · Tax: {formatCurrency(draftTotals?.items[index]?.taxAmount || 0)}
                      </p>
                    </div>
                  ))}
                </div>
              </section>

              <div className="flex flex-wrap justify-end gap-x-5 gap-y-1 border-t border-slate-200 pt-3 text-xs">
                <span>Subtotal: <strong>{formatCurrency(draftTotals?.subtotal || 0)}</strong></span>
                <span>Tax: <strong>{formatCurrency(draftTotals?.taxTotal || 0)}</strong></span>
                <span className="text-cyan-700">Total: <strong>{formatCurrency(draftTotals?.total || 0)}</strong></span>
              </div>

              <p className="rounded-lg bg-amber-50 px-3 py-2 text-[10px] leading-relaxed text-amber-800">
                This creates a frontend-only invoice draft for print/save as PDF. Email and WhatsApp sending require a saved invoice ID from a backend create endpoint.
              </p>
            </div>

            <div className="mt-5 flex justify-end gap-2 border-t border-slate-100 pt-4">
              <button
                type="button"
                onClick={() => setInvoiceComposerOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="submit"
                className="inline-flex items-center gap-2 rounded-xl bg-cyan-700 px-4 py-2 text-xs font-semibold text-white hover:bg-cyan-800"
              >
                <Eye className="h-4 w-4" />
                Preview invoice
              </button>
            </div>
          </form>
        </div>
      )}

      {invoicePreview && (
        <div className="invoice-preview-overlay">
          <div
            role="dialog"
            aria-modal="true"
            aria-label={`Invoice preview ${invoicePreview.invoiceNumber}`}
            className="invoice-preview-dialog"
          >
            <div className="invoice-preview-toolbar">
              <div>
                <p className="text-xs font-bold text-slate-900">
                  One-page invoice · {invoicePreview.invoiceNumber}
                </p>
                <p className="mt-0.5 text-[10px] text-slate-500">
                  Print dialog mein “Save as PDF” choose karein. This draft is not stored on the server.
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-2">
                <button
                  type="button"
                  onClick={printInvoice}
                  className="rounded-lg bg-cyan-700 px-3 py-2 text-xs font-semibold text-white hover:bg-cyan-800"
                >
                  Print / Save PDF
                </button>
                <button
                  type="button"
                  aria-label="Close invoice preview"
                  onClick={() => setInvoicePreview(null)}
                  className="invoice-preview-close rounded-lg border border-slate-200 p-2 text-slate-600 hover:bg-slate-50"
                >
                  <X className="h-4 w-4" />
                </button>
              </div>
            </div>

            <article className="invoice-paper">
              <header className="invoice-paper-header">
                <div>
                  <img
                    src={profile.logoUrl || profile.logo || ecurveLogo}
                    alt={`${invoicePreview.company.name || "Company"} logo`}
                    className="invoice-paper-logo"
                  />
                </div>
                <div className="invoice-paper-company">
                  <strong>{invoicePreview.company.name || "Company name"}</strong>
                  {invoicePreview.company.address}
                  {invoicePreview.company.email && <div>{invoicePreview.company.email}</div>}
                  {invoicePreview.company.phone && <div>{invoicePreview.company.phone}</div>}
                  {invoicePreview.company.gstin && <div>GSTIN: {invoicePreview.company.gstin}</div>}
                </div>
              </header>

              <section className="invoice-paper-billing">
                <div className="invoice-paper-client">
                  <div className="invoice-paper-label">Bill to</div>
                  <strong>{invoicePreview.clientName}</strong>
                  {invoicePreview.clientAddress && <div>{invoicePreview.clientAddress}</div>}
                  {invoicePreview.clientEmail && <div>{invoicePreview.clientEmail}</div>}
                  {invoicePreview.clientPhone && <div>{invoicePreview.clientPhone}</div>}
                  {invoicePreview.placeOfSupply && <div>Place of supply: {invoicePreview.placeOfSupply}</div>}
                </div>
                <div className="invoice-paper-meta">
                  <div>
                    <div className="invoice-paper-label">Invoice number</div>
                    <strong>{invoicePreview.invoiceNumber}</strong>
                  </div>
                  <div>
                    <div className="invoice-paper-label">Billing month</div>
                    <strong>{invoicePreview.billingMonth}</strong>
                  </div>
                  <div>
                    <div className="invoice-paper-label">Issue date</div>
                    {formatDate(invoicePreview.issueDate)}
                  </div>
                  <div>
                    <div className="invoice-paper-label">Due date</div>
                    {invoicePreview.dueDate ? formatDate(invoicePreview.dueDate) : "—"}
                  </div>
                </div>
              </section>

              <h1 className="invoice-paper-title">Invoice</h1>

              <table className="invoice-paper-table">
                <colgroup>
                  <col style={{ width: "34%" }} />
                  <col style={{ width: "14%" }} />
                  <col style={{ width: "12%" }} />
                  <col style={{ width: "16%" }} />
                  <col style={{ width: "10%" }} />
                  <col style={{ width: "14%" }} />
                </colgroup>
                <thead>
                  <tr>
                    <th>Description</th>
                    <th>HSN/SAC</th>
                    <th className="invoice-number-cell">Qty</th>
                    <th className="invoice-number-cell">Unit price</th>
                    <th className="invoice-number-cell">Tax %</th>
                    <th className="invoice-number-cell">Amount</th>
                  </tr>
                </thead>
                <tbody>
                  {invoicePreview.items.map((item, index) => (
                    <tr key={`${item.description}-${index}`}>
                      <td className="invoice-description">{item.description}</td>
                      <td>{item.hsnSac || "—"}</td>
                      <td className="invoice-number-cell">{item.quantity}</td>
                      <td className="invoice-number-cell">{formatCurrency(item.unitPrice)}</td>
                      <td className="invoice-number-cell">{item.taxRate}%</td>
                      <td className="invoice-number-cell">{formatCurrency(item.amount)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>

              <section className="invoice-paper-summary">
                <div className="invoice-paper-place">
                  <div className="invoice-paper-label">Billing period</div>
                  {invoicePreview.billingMonth}
                </div>
                <div className="invoice-paper-totals">
                  <div className="invoice-paper-total-row">
                    <span>Subtotal</span>
                    <span>{formatCurrency(invoicePreview.subtotal)}</span>
                  </div>
                  <div className="invoice-paper-total-row">
                    <span>Tax total</span>
                    <span>{formatCurrency(invoicePreview.taxTotal)}</span>
                  </div>
                  <div className="invoice-paper-total-row grand">
                    <span>Total</span>
                    <span>{formatCurrency(invoicePreview.total)}</span>
                  </div>
                </div>
              </section>

              <footer className="invoice-paper-footer">
                <div className="invoice-paper-company">
                  {invoicePreview.company.email}
                  {invoicePreview.company.phone && ` · ${invoicePreview.company.phone}`}
                </div>
                <div className="invoice-paper-signature">Authorized signatory</div>
              </footer>
            </article>
          </div>
        </div>
      )}

      {profileOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Company invoice profile</h2>
                <p className="mt-1 text-xs text-slate-500">A default profile is created automatically on first use. These details appear on generated invoices and can be updated any time.</p>
              </div>
              <button type="button" onClick={() => setProfileOpen(false)} aria-label="Close profile form" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            {profileLoading && (
              <p className="mb-3 flex items-center gap-2 text-xs text-slate-500">
                <Loader2 className="h-4 w-4 animate-spin" />
                Loading saved company details…
              </p>
            )}
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["companyName", "Company name", "text"],
                ["email", "Business email", "email"],
                ["phone", "Phone", "tel"],
                ["gstin", "GSTIN", "text"],
              ].map(([key, label, type]) => (
                <label key={key} className="space-y-1 text-[11px] font-semibold text-slate-600">
                  {label}
                  <input
                    type={type}
                    value={profile[key]}
                    disabled={profileLoading}
                    onChange={(event) => setProfile((current) => ({ ...current, [key]: event.target.value }))}
                    className="w-full rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-normal text-slate-800 outline-none focus:border-cyan-500"
                  />
                </label>
              ))}
              <label className="space-y-1 text-[11px] font-semibold text-slate-600 sm:col-span-2">
                Business address
                <textarea
                  rows="3"
                  value={profile.address}
                  disabled={profileLoading}
                  onChange={(event) => setProfile((current) => ({ ...current, address: event.target.value }))}
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-normal text-slate-800 outline-none focus:border-cyan-500"
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setProfileOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button type="submit" disabled={profileLoading || busyAction === "profile"} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
                {busyAction === "profile" && <Loader2 className="h-4 w-4 animate-spin" />}
                Save profile
              </button>
            </div>
          </form>
        </div>
      )}

      {resetConfirmOpen && (
        <div className="fixed inset-0 z-[80] flex items-center justify-center bg-slate-900/50 p-4">
          <section
            role="alertdialog"
            aria-modal="true"
            aria-labelledby="invoice-reset-title"
            className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="flex items-start gap-3">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-rose-50 text-rose-600">
                <RotateCcw className="h-4 w-4" />
              </div>
              <div>
                <h2 id="invoice-reset-title" className="text-sm font-bold text-slate-900">
                  Reset invoice panel?
                </h2>
                <p className="mt-1 text-xs leading-relaxed text-slate-600">
                  This clears filters, client selections, upload results, notices, and open panels. Saved invoices, company profile, and logo will not be deleted.
                </p>
              </div>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button
                type="button"
                onClick={() => setResetConfirmOpen(false)}
                className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50"
              >
                Cancel
              </button>
              <button
                type="button"
                onClick={resetPanelView}
                disabled={Boolean(busyAction)}
                className="inline-flex items-center gap-2 rounded-xl bg-rose-600 px-4 py-2 text-xs font-semibold text-white hover:bg-rose-700 disabled:opacity-50"
              >
                <RotateCcw className="h-3.5 w-3.5" />
                Reset view
              </button>
            </div>
          </section>
        </div>
      )}

      {whatsappInvoices.length > 0 && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleWhatsappSend} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Send invoice{whatsappInvoices.length === 1 ? "" : "s"} on WhatsApp</h2>
                <p className="mt-1 text-xs text-slate-500">
                  {whatsappInvoices.length === 1
                    ? `Invoice ${getInvoiceNumber(whatsappInvoices[0])} will be sent as a PDF document.`
                    : `${whatsappInvoices.length} selected invoices will be sent as PDF documents.`}
                </p>
              </div>
              <button type="button" onClick={() => setWhatsappInvoices([])} aria-label="Close WhatsApp dialog" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            {templateError ? (
              <p role="alert" className="rounded-xl border border-rose-200 bg-rose-50 p-3 text-xs text-rose-700">{templateError}</p>
            ) : documentTemplates.length === 0 ? (
              <p className="rounded-xl bg-slate-50 p-3 text-xs text-slate-500">Loading approved document templates…</p>
            ) : (
              <label className="block space-y-1.5 text-[11px] font-semibold text-slate-600">
                Approved document-header template
                <select
                  value={selectedTemplate}
                  onChange={(event) => setSelectedTemplate(event.target.value)}
                  required
                  className="w-full rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-xs text-slate-800 outline-none focus:border-emerald-500"
                >
                  {documentTemplates.map((template, index) => {
                    const name = getTemplateName(template);
                    return <option key={template.id || name || index} value={name}>{name}</option>;
                  })}
                </select>
              </label>
            )}
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setWhatsappInvoices([])} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedTemplate || Boolean(templateError) || busyAction === "bulk-whatsapp"}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {busyAction === "bulk-whatsapp" ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
                {busyAction === "bulk-whatsapp" ? "Sending invoices…" : `Send ${whatsappInvoices.length} invoice${whatsappInvoices.length === 1 ? "" : "s"}`}
              </button>
            </div>
          </form>
        </div>
      )}

      {previewPdf && (
        <div className="fixed inset-0 z-[70] flex items-center justify-center bg-slate-900/60 p-3 sm:p-6">
          <section
            role="dialog"
            aria-modal="true"
            aria-label={`Invoice PDF preview: ${previewPdf.label}`}
            className="flex h-full max-h-[90vh] w-full max-w-5xl flex-col overflow-hidden rounded-2xl bg-white shadow-2xl"
          >
            <header className="flex items-center justify-between gap-3 border-b border-slate-200 px-4 py-3">
              <div className="flex min-w-0 items-center gap-2">
                <FileText className="h-4 w-4 shrink-0 text-cyan-600" />
                <h2 className="truncate text-xs font-bold text-slate-900">
                  Invoice preview · {previewPdf.label}
                </h2>
              </div>
              <button
                type="button"
                aria-label="Close PDF preview"
                onClick={() => setPreviewPdf(null)}
                className="rounded-lg p-1.5 text-slate-500 hover:bg-slate-100"
              >
                <X className="h-4 w-4" />
              </button>
            </header>
            <iframe
              title={`PDF preview for invoice ${previewPdf.label}`}
              src={previewPdf.url}
              className="min-h-0 flex-1 bg-slate-100"
            />
          </section>
        </div>
      )}
    </div>
  );
}
