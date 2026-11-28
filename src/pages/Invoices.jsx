import { useEffect, useRef, useState } from "react";
import {
  AlertCircle,
  CheckCircle2,
  Download,
  FileSpreadsheet,
  FileText,
  ImagePlus,
  Loader2,
  Mail,
  Menu,
  MessageCircle,
  RefreshCw,
  Settings2,
  Upload,
  X,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import {
  downloadInvoicePdf,
  emailInvoicePdf,
  fetchInvoiceWhatsappTemplates,
  fetchInvoices,
  importInvoices,
  sendInvoiceWhatsapp,
  updateInvoiceProfile,
  uploadInvoiceLogo,
} from "../../services/invoiceService";

const getErrorMessage = (error, fallback) =>
  error?.response?.data?.message ||
  error?.message ||
  fallback;

const getInvoiceId = (invoice) => invoice?._id || invoice?.id;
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

export default function Invoices() {
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);
  const [invoices, setInvoices] = useState([]);
  const [loading, setLoading] = useState(true);
  const [loadError, setLoadError] = useState("");
  const [notice, setNotice] = useState(null);
  const [busyAction, setBusyAction] = useState("");
  const [importFile, setImportFile] = useState(null);
  const [profileOpen, setProfileOpen] = useState(false);
  const [profile, setProfile] = useState({
    companyName: "",
    email: "",
    phone: "",
    address: "",
    taxId: "",
  });
  const [whatsappInvoice, setWhatsappInvoice] = useState(null);
  const [templates, setTemplates] = useState([]);
  const [selectedTemplate, setSelectedTemplate] = useState("");
  const [templateError, setTemplateError] = useState("");
  const importInputRef = useRef(null);
  const logoInputRef = useRef(null);

  const loadInvoices = async () => {
    setLoading(true);
    setLoadError("");
    try {
      setInvoices(await fetchInvoices());
    } catch (error) {
      setLoadError(getErrorMessage(error, "Unable to load invoices."));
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

  const runAction = async (actionId, operation, successMessage) => {
    setBusyAction(actionId);
    setNotice(null);
    try {
      const response = await operation();
      if (response?.success === false) {
        throw new Error(response.message || "The request was not successful.");
      }
      setNotice({ type: "success", text: successMessage });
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

  const handleImport = async (event) => {
    event.preventDefault();
    if (!importFile) {
      setNotice({ type: "error", text: "Choose an .xlsx file to import." });
      return;
    }
    const succeeded = await runAction(
      "import",
      () => importInvoices(importFile),
      "Invoice spreadsheet imported.",
    );
    if (succeeded) {
      setImportFile(null);
      if (importInputRef.current) importInputRef.current.value = "";
      await loadInvoices();
    }
  };

  const handleSaveProfile = async (event) => {
    event.preventDefault();
    const succeeded = await runAction(
      "profile",
      () => updateInvoiceProfile(profile),
      "Company profile saved.",
    );
    if (succeeded) setProfileOpen(false);
  };

  const handleLogoUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;
    if (!["image/png", "image/jpeg"].includes(file.type)) {
      setNotice({ type: "error", text: "Logo must be a PNG or JPEG image." });
      return;
    }
    await runAction(
      "logo",
      () => uploadInvoiceLogo(file),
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

  const handleEmail = async (invoice) => {
    const id = getInvoiceId(invoice);
    if (!id) {
      setNotice({ type: "error", text: "This invoice has no email ID." });
      return;
    }
    await runAction(
      `email-${id}`,
      () => emailInvoicePdf(id),
      `Invoice emailed to ${invoice.email || invoice.client?.email || "the client"}.`,
    );
  };

  const openWhatsappDialog = async (invoice) => {
    setWhatsappInvoice(invoice);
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
    const id = getInvoiceId(whatsappInvoice);
    if (!id || !selectedTemplate) return;
    const succeeded = await runAction(
      `whatsapp-${id}`,
      () => sendInvoiceWhatsapp(id, selectedTemplate),
      "Invoice sent on WhatsApp.",
    );
    if (succeeded) setWhatsappInvoice(null);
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
              onClick={() => {
                setNotice(null);
                setProfileOpen(true);
              }}
              className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-white px-3 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50"
            >
              <Settings2 className="h-4 w-4" />
              <span className="hidden sm:inline">Company profile</span>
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

          <section className="grid gap-4 sm:grid-cols-2">
            <div className="flex flex-col justify-between gap-4 rounded-2xl border border-slate-200/80 bg-white p-4 shadow-2xs sm:flex-row sm:items-center">
              <div>
                <div className="mb-1 flex items-center gap-2 text-xs font-bold uppercase tracking-wider text-slate-500">
                  <FileSpreadsheet className="h-4 w-4 text-emerald-600" />
                  Import Excel invoices
                </div>
                <p className="text-[11px] leading-relaxed text-slate-500">
                  Upload an .xlsx file. Rows with the same invoice number are grouped together.
                </p>
              </div>
              <form onSubmit={handleImport} className="flex min-w-0 flex-col gap-2 sm:w-72">
                <input
                  ref={importInputRef}
                  type="file"
                  accept=".xlsx,application/vnd.openxmlformats-officedocument.spreadsheetml.sheet"
                  onChange={(event) => setImportFile(event.target.files?.[0] || null)}
                  className="block w-full text-[11px] text-slate-600 file:mr-2 file:rounded-lg file:border-0 file:bg-slate-100 file:px-2.5 file:py-2 file:text-[11px] file:font-semibold file:text-slate-700"
                />
                <button
                  type="submit"
                  disabled={busyAction === "import"}
                  className="inline-flex items-center justify-center gap-2 rounded-xl bg-slate-900 px-3 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60"
                >
                  {busyAction === "import" ? (
                    <Loader2 className="h-4 w-4 animate-spin" />
                  ) : (
                    <Upload className="h-4 w-4" />
                  )}
                  Import invoices
                </button>
              </form>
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
                  Download PDF or send it to the client by email or WhatsApp.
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

      {profileOpen && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
          <form
            onSubmit={handleSaveProfile}
            className="w-full max-w-lg rounded-2xl bg-white p-5 shadow-2xl"
          >
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Company invoice profile</h2>
                <p className="mt-1 text-xs text-slate-500">These details appear on generated invoices.</p>
              </div>
              <button type="button" onClick={() => setProfileOpen(false)} aria-label="Close profile form" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
                <X className="h-4 w-4" />
              </button>
            </div>
            <div className="grid gap-3 sm:grid-cols-2">
              {[
                ["companyName", "Company name", "text"],
                ["email", "Business email", "email"],
                ["phone", "Phone", "tel"],
                ["taxId", "GSTIN / Tax ID", "text"],
              ].map(([key, label, type]) => (
                <label key={key} className="space-y-1 text-[11px] font-semibold text-slate-600">
                  {label}
                  <input
                    type={type}
                    value={profile[key]}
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
                  onChange={(event) => setProfile((current) => ({ ...current, address: event.target.value }))}
                  className="w-full resize-y rounded-xl border border-slate-200 px-3 py-2.5 text-xs font-normal text-slate-800 outline-none focus:border-cyan-500"
                />
              </label>
            </div>
            <div className="mt-5 flex justify-end gap-2">
              <button type="button" onClick={() => setProfileOpen(false)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button type="submit" disabled={busyAction === "profile"} className="inline-flex items-center gap-2 rounded-xl bg-slate-900 px-4 py-2 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-60">
                {busyAction === "profile" && <Loader2 className="h-4 w-4 animate-spin" />}
                Save profile
              </button>
            </div>
          </form>
        </div>
      )}

      {whatsappInvoice && (
        <div className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4">
          <form onSubmit={handleWhatsappSend} className="w-full max-w-md rounded-2xl bg-white p-5 shadow-2xl">
            <div className="mb-4 flex items-start justify-between">
              <div>
                <h2 className="text-sm font-bold text-slate-900">Send invoice on WhatsApp</h2>
                <p className="mt-1 text-xs text-slate-500">
                  Invoice {getInvoiceNumber(whatsappInvoice)} will be sent as a PDF document.
                </p>
              </div>
              <button type="button" onClick={() => setWhatsappInvoice(null)} aria-label="Close WhatsApp dialog" className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100">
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
              <button type="button" onClick={() => setWhatsappInvoice(null)} className="rounded-xl border border-slate-200 px-4 py-2 text-xs font-semibold text-slate-600 hover:bg-slate-50">
                Cancel
              </button>
              <button
                type="submit"
                disabled={!selectedTemplate || Boolean(templateError) || busyAction === `whatsapp-${getInvoiceId(whatsappInvoice)}`}
                className="inline-flex items-center gap-2 rounded-xl bg-emerald-600 px-4 py-2 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                {busyAction === `whatsapp-${getInvoiceId(whatsappInvoice)}` ? <Loader2 className="h-4 w-4 animate-spin" /> : <MessageCircle className="h-4 w-4" />}
                Send invoice
              </button>
            </div>
          </form>
        </div>
      )}
    </div>
  );
}
