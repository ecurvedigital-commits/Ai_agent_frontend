import React, { useState, useEffect, useRef } from "react";
import { useNavigate } from "react-router-dom";
import {
  AlertCircle,
  MapPin,
  Layers,
  Search,
  Zap,
  Phone,
  Globe,
  Star,
  Mail,
  ArrowUpRight,
  Flame,
  ShieldCheck,
  Send,
  X,
  Loader2,
  Image as ImageIcon,
  Upload,
  Trash2,
  ChevronDown,
  Target,
  LayoutGrid,
  List,
  Copy,
  Check,
  CheckCircle2,
  Bot,
  Sparkles,
  Filter,
  Building2,
  Clock,
  FileSpreadsheet,
  RotateCcw,
  Menu,
  UserPlus,
  Users,
  Plus,
} from "lucide-react";
import Sidebar from "../components/Sidebar";
import WhatsAppMediaGallery from "../components/WhatsAppMediaGallery";
import {
  searchLeads,
  fetchCitySuggestions,
  fetchCategorySuggestions,
  generateAIPitch,
  sendBulkOutreach,
} from "../../services/leadService";
import {
  fetchWhatsappTemplates,
  sendWhatsappTemplate,
  fetchWhatsappSendHistory,
} from "../../services/whatsapp.service";

const DEFAULT_CITIES = [
  "Delhi",
  "Meerut",
  "Noida",
  "Mumbai",
  "Bengaluru",
  "Jaipur",
  "Lucknow",
];

const DEFAULT_CATEGORIES = [
  "Real Estate & Builders",
  "IT & Software Services",
  "Restaurants & Cafes",
  "Dental & Healthcare",
  "Marketing & Advertising",
  "Fitness & Gyms",
  "Law Firms & Advocates",
  "Hotels & Resorts",
];

const getEmailAcceptedCount = (response, fallbackCount) => {
  const payload = response?.data?.data ?? response?.data ?? response;
  const reportedCount = [
    payload?.emailSentRecipientCount,
    payload?.sentRecipientCount,
    payload?.acceptedCount,
    payload?.sentCount,
    payload?.successCount,
  ].find(
    (count) =>
      count !== null &&
      count !== undefined &&
      count !== "" &&
      Number.isInteger(Number(count)),
  );
  if (payload?.success === false) return 0;
  return reportedCount === undefined
    ? fallbackCount
    : Math.min(fallbackCount, Math.max(0, Number(reportedCount)));
};

const TEMPLATES = {
  "Real Estate & Builders": [
    {
      id: "re_1",
      name: "High-Ticket Buyer Acquisition",
      text: "Hi {name}! Saw your high rating ({rating}★). We help luxury developers generate 20+ pre-qualified property buyers each month using autonomous AI targeting.",
    },
    {
      id: "re_2",
      name: "Project Launch Outreach",
      text: "Greetings {name}, congratulations on your recent developments. Our AI agent directly connects institutional investors and luxury home seekers with your sales team.",
    },
  ],
  "IT & Software Services": [
    {
      id: "it_1",
      name: "Enterprise B2B Client Pipeline",
      text: "Hello {name} team! Loved your {rating}★ client feedback. We build automated B2B prospecting engines that book direct discovery calls with CTOs and Founders.",
    },
    {
      id: "it_2",
      name: "Tech Talent & Client Pitch",
      text: "Hi {name}, our AI Hunter Agent automates high-intent lead qualification for software agencies, helping close 3x more monthly retainer clients.",
    },
  ],
  "Dental & Healthcare": [
    {
      id: "hc_1",
      name: "Patient Booking Stream",
      text: "Hello Dr. {name}! Outstanding {rating}★ reviews on Google. Our AI booking bot automates patient inquiries and fills high-ticket clinical appointments 24/7.",
    },
  ],
  "Restaurants & Cafes": [
    {
      id: "res_1",
      name: "Weekend Footfall & Corporate Catering",
      text: "Hi {name}! Impressive {rating}★ food reviews. We deploy AI marketing sequences that drive corporate bookings and weekend private events automatically.",
    },
  ],
  General: [
    {
      id: "gen_1",
      name: "Direct Executive Introduction",
      text: "Hi {name} leadership, noticed your top-tier {rating}★ market presence. ECURVE AI automates high-conversion sales outreach specifically built for {category}.",
    },
  ],
};

const getWhatsAppTemplateFields = (template) =>
  (template?.components || []).flatMap((component, componentIndex) => {
    const type = component.type?.toUpperCase();
    if (type !== "BODY" && type !== "HEADER") return [];

    const format = component.format?.toUpperCase();
    if (type === "HEADER" && ["IMAGE", "VIDEO", "DOCUMENT"].includes(format)) {
      return [
        {
          key: `${componentIndex}-0`,
          componentIndex,
          parameterIndex: 0,
          componentType: type.toLowerCase(),
          format: format.toLowerCase(),
        },
      ];
    }

    const placeholders = Array.from(
      (component.text || "").matchAll(/\{\{\s*(\d+)\s*\}\}/g),
      (match) => Number(match[1]),
    );
    const parameterCount = placeholders.length
      ? Math.max(...placeholders)
      : 0;

    return Array.from({ length: parameterCount }, (_, parameterIndex) => ({
      key: `${componentIndex}-${parameterIndex}`,
      componentIndex,
      parameterIndex,
      componentType: type.toLowerCase(),
      format: "text",
    }));
  });

const buildWhatsAppTemplateComponents = (template, values, selectedMedia) => {
  const fields = getWhatsAppTemplateFields(template);
  const missingField = fields.find(
    (field) =>
      field.format !== "image" &&
      field.format !== "video" &&
      !values[field.key]?.trim(),
  );
  if (missingField) {
    throw new Error(
      `Please provide ${missingField.format === "text" ? "all template text values" : `the header ${missingField.format} URL`}.`,
    );
  }

  const mediaField = fields.find((field) =>
    ["image", "video"].includes(field.format),
  );
  if (mediaField && !selectedMedia) {
    throw new Error(
      `Select a ${mediaField.format} from the WhatsApp Media Library.`,
    );
  }
  if (mediaField && selectedMedia.type !== mediaField.format) {
    throw new Error(
      `The selected media is a ${selectedMedia.type}; this template requires a ${mediaField.format}.`,
    );
  }

  const invalidMediaField = fields.find((field) => {
    if (field.format === "text") return false;
    const url =
      ["image", "video"].includes(field.format)
        ? selectedMedia?.url
        : values[field.key];
    try {
      return new URL(url.trim()).protocol !== "https:";
    } catch {
      return true;
    }
  });
  if (invalidMediaField) {
    throw new Error(
      `The header ${invalidMediaField.format} must be a public HTTPS URL.`,
    );
  }

  return (template.components || []).flatMap((component, componentIndex) => {
    const type = component.type?.toUpperCase();
    if (type !== "BODY" && type !== "HEADER") return [];

    const fieldsForComponent = fields.filter(
      (field) => field.componentIndex === componentIndex,
    );
    if (fieldsForComponent.length === 0) return [];

    const mediaField = fieldsForComponent.find(
      (field) => field.format !== "text",
    );
    if (mediaField) {
      return [
        {
          type: "header",
          parameters: [
            {
              type: mediaField.format,
              [mediaField.format]: {
                link:
                  mediaField.format === "image" || mediaField.format === "video"
                    ? selectedMedia.url
                    : values[mediaField.key].trim(),
              },
            },
          ],
        },
      ];
    }

    return [
      {
        type: type.toLowerCase(),
        parameters: fieldsForComponent.map((field) => ({
          type: "text",
          text: values[field.key].trim(),
        })),
      },
    ];
  });
};

const normalizeWhatsAppPhone = (phone) => {
  let digits = String(phone || "").replace(/\D/g, "");
  if (digits.length === 11 && digits.startsWith("0")) {
    digits = digits.slice(1);
  }
  if (digits.length === 10) {
    digits = `91${digits}`;
  }
  return digits.length >= 11 && digits.length <= 15 ? digits : "";
};

const formatWhatsAppPhone = (phone) => {
  const normalized = normalizeWhatsAppPhone(phone);
  return normalized ? `+${normalized}` : phone;
};

export default function Dashboard() {
  const navigate = useNavigate();
  const [selectedCity, setSelectedCity] = useState("");
  const [selectedCategory, setSelectedCategory] = useState("");
  const [citySearchInput, setCitySearchInput] = useState("");
  const [citySuggestions, setCitySuggestions] = useState([]);
  const [showSuggestions, setShowSuggestions] = useState(false);
  const [categories, setCategories] = useState(DEFAULT_CATEGORIES);
  const [viewMode, setViewMode] = useState("grid");
  const [isScanning, setIsScanning] = useState(false);
  const [isEnrichingContacts, setIsEnrichingContacts] = useState(false);
  const [copiedId, setCopiedId] = useState(null);
  const [filterHotOnly, setFilterHotOnly] = useState(false);
  const [leads, setLeads] = useState([]);
  const [isCustomExcelLoaded, setIsCustomExcelLoaded] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const [visibleCount, setVisibleCount] = useState(20);
  const suggestionRef = useRef(null);
  const excelInputRef = useRef(null);

  const [activeModalLead, setActiveModalLead] = useState(null);
  const [showBulkModal, setShowBulkModal] = useState(false);
  const [isManualMode, setIsManualMode] = useState(false);

  const [manualContacts, setManualContacts] = useState([
    { id: 1, name: "", phone: "", email: "" },
    { id: 2, name: "", phone: "", email: "" },
  ]);

  const [outreachChannel, setOutreachChannel] = useState("whatsapp");
  const [selectedTemplateId, setSelectedTemplateId] = useState("");
  const [whatsappTemplates, setWhatsappTemplates] = useState([]);
  const [selectedWhatsAppTemplateName, setSelectedWhatsAppTemplateName] =
    useState("");
  const [selectedWhatsAppTemplateLanguage, setSelectedWhatsAppTemplateLanguage] =
    useState("");
  const [selectedWhatsAppTemplateComponents, setSelectedWhatsAppTemplateComponents] =
    useState([]);
  const [whatsappComponentValues, setWhatsappComponentValues] = useState({});
  const [selectedWhatsAppMedia, setSelectedWhatsAppMedia] = useState(null);
  const [whatsappSendResults, setWhatsappSendResults] = useState([]);
  const [isRefreshingWhatsAppStatus, setIsRefreshingWhatsAppStatus] =
    useState(false);
  const [whatsappHistoryError, setWhatsappHistoryError] = useState("");
  const [whatsappSuccessMessage, setWhatsappSuccessMessage] = useState("");
  const [isLoadingWhatsAppTemplates, setIsLoadingWhatsAppTemplates] =
    useState(false);
  const [whatsappTemplateError, setWhatsappTemplateError] = useState("");
  const [pitchText, setPitchText] = useState("");
  const [customSubject, setCustomSubject] = useState("ECURVE AI Outreach");
  const [instagramLink, setInstagramLink] = useState("");
  const [calendarLink, setCalendarLink] = useState("");
  const [isGeneratingAI, setIsGeneratingAI] = useState(false);
  const [isSendingOutreach, setIsSendingOutreach] = useState(false);
  const [blastResult, setBlastResult] = useState(null);

  const [bannerFile, setBannerFile] = useState(null);
  const [bannerPreview, setBannerPreview] = useState(null);
  const fileInputRef = useRef(null);

  const selectedWhatsAppTemplate = selectedWhatsAppTemplateName
    ? {
        name: selectedWhatsAppTemplateName,
        language: selectedWhatsAppTemplateLanguage,
        components: selectedWhatsAppTemplateComponents,
      }
    : null;
  const whatsappTemplateFields =
    selectedWhatsAppTemplateName
      ? getWhatsAppTemplateFields(selectedWhatsAppTemplate)
      : [];
  const whatsappTemplateTextFields = whatsappTemplateFields.filter(
    (field) => !["image", "video"].includes(field.format),
  );

  const fetchLeads = async (city, category) => {
    setIsScanning(true);
    setVisibleCount(20);
    setIsCustomExcelLoaded(false);
    try {
      const data = await searchLeads(city, category);
      let leadList = Array.isArray(data) ? data : data?.data || [];

      leadList = leadList.map((lead, idx) => ({
        place_id: lead.place_id || `lead_${idx}_${Date.now()}`,
        name: lead.name || "Business Lead",
        category: lead.category || category,
        city: lead.city || city,
        address: lead.address || "Location Available",
        rating: lead.rating || 4.5,
        reviews: lead.reviews || 10,
        phone:
          lead.phone && lead.phone !== "Not Available" && lead.phone !== ""
            ? lead.phone
            : "Not Available",
        website:
          lead.website &&
          lead.website !== "Not Available" &&
          lead.website !== ""
            ? lead.website
            : "Not Available",
        email:
          lead.email && lead.email !== "Not Available" && lead.email !== ""
            ? lead.email
            : "Not Available",
        aiScore: lead.aiScore || 88,
        tag: lead.tag || "Verified Lead",
      }));

      setLeads(leadList);
    } catch (error) {
      console.error(error);
      setLeads([]);
    } finally {
      setIsScanning(false);
    }
  };

  const handleSearch = () => {
    if (!selectedCity || !selectedCategory || isScanning) return;
    fetchLeads(selectedCity, selectedCategory);
  };

  const handleEnrichMissingContacts = async () => {
    setIsEnrichingContacts(true);
    try {
      const updatedLeads = await Promise.all(
        leads.map(async (lead) => {
          let updatedPhone = lead.phone;
          let updatedEmail = lead.email;

          const needsPhone = !lead.phone || lead.phone === "Not Available";
          const needsEmail =
            !lead.email ||
            lead.email === "Not Available" ||
            !lead.email.includes("@");

          if (
            (needsPhone || needsEmail) &&
            lead.website &&
            lead.website !== "Not Available"
          ) {
            try {
              const proxyUrl = `https://api.allorigins.win/get?url=${encodeURIComponent(lead.website)}`;
              const res = await fetch(proxyUrl);
              const data = await res.json();
              if (data && data.contents) {
                const htmlText = data.contents;

                if (needsPhone) {
                  const phoneRegex =
                    /(\+?\d{1,3}[-.\s]?)?\(?\d{3}\)?[-.\s]?\d{3}[-.\s]?\d{4}/g;
                  const matches = htmlText.match(phoneRegex);
                  if (matches && matches.length > 0) {
                    const validPhone = matches.find(
                      (m) => m.replace(/\D/g, "").length >= 10,
                    );
                    if (validPhone) {
                      updatedPhone = validPhone.trim();
                    }
                  }
                }

                if (needsEmail) {
                  const emailRegex =
                    /[a-zA-Z0-9._%+-]+@[a-zA-Z0-9.-]+\.[a-zA-Z]{2,}/g;
                  const emailMatches = htmlText.match(emailRegex);
                  if (emailMatches && emailMatches.length > 0) {
                    const ignoredExts = [
                      ".png",
                      ".jpg",
                      ".jpeg",
                      ".gif",
                      ".svg",
                      ".webp",
                      ".css",
                      ".js",
                    ];
                    const validEmail = emailMatches.find(
                      (e) =>
                        !ignoredExts.some((ext) =>
                          e.toLowerCase().endsWith(ext),
                        ),
                    );
                    if (validEmail) {
                      updatedEmail = validEmail.trim();
                    }
                  }
                }
              }
            } catch (err) {
              console.warn(err);
            }
          }
          return { ...lead, phone: updatedPhone, email: updatedEmail };
        }),
      );
      setLeads(updatedLeads);
      alert("Contacts enriched successfully!");
    } catch (err) {
      console.error(err);
      alert("Error during contact extraction.");
    } finally {
      setIsEnrichingContacts(false);
    }
  };

  useEffect(() => {
    const loadCategories = async () => {
      try {
        const data = await fetchCategorySuggestions();
        const cats = Array.isArray(data) ? data : data?.data || [];
        if (cats.length > 0) setCategories(cats);
      } catch (error) {
        console.error(error);
      }
    };
    loadCategories();
  }, []);

  const loadWhatsAppTemplates = async () => {
    setIsLoadingWhatsAppTemplates(true);
    setWhatsappTemplateError("");
    setWhatsappTemplates([]);
    setSelectedWhatsAppTemplateName("");
    setSelectedWhatsAppTemplateLanguage("");
    setSelectedWhatsAppTemplateComponents([]);
    setWhatsappComponentValues({});
    setWhatsappSendResults([]);
    setWhatsappHistoryError("");

    try {
      const response = await fetchWhatsappTemplates();
      const templates = Array.isArray(response)
        ? response
        : response?.data || [];
      const approvedTemplates = templates.filter(
        (template) => template.status === "APPROVED",
      );

      setWhatsappTemplates(approvedTemplates);
      if (approvedTemplates.length > 0) {
        setSelectedWhatsAppTemplateName(approvedTemplates[0].name);
        setSelectedWhatsAppTemplateLanguage(approvedTemplates[0].language);
        setSelectedWhatsAppTemplateComponents(
          approvedTemplates[0].components || [],
        );
      } else {
        setWhatsappTemplateError(
          "No approved WhatsApp templates are available for this account.",
        );
      }
    } catch (error) {
      console.error("Unable to load WhatsApp templates:", error);
      if (error?.response?.status === 401) {
        setWhatsappTemplateError(
          "Login/JWT issue: please sign in again to load WhatsApp templates.",
        );
      } else {
        setWhatsappTemplateError(
          "Unable to load WhatsApp templates. Check the backend WhatsApp/Meta credentials and configuration.",
        );
      }
    } finally {
      setIsLoadingWhatsAppTemplates(false);
    }
  };

  const handleWhatsAppTemplateChange = (templateName) => {
    const template = whatsappTemplates.find(
      (item) => item.name === templateName,
    );
    setSelectedWhatsAppTemplateName(template?.name || "");
    setSelectedWhatsAppTemplateLanguage(template?.language || "");
    setSelectedWhatsAppTemplateComponents(template?.components || []);
    setWhatsappComponentValues({});
    setWhatsappSendResults([]);
    setWhatsappHistoryError("");
  };

  const refreshWhatsAppDeliveryStatus = async (sendResults) => {
    if (!sendResults.some((result) => result.status === "accepted")) return;

    setIsRefreshingWhatsAppStatus(true);
    setWhatsappHistoryError("");
    try {
      const response = await fetchWhatsappSendHistory();
      const history = Array.isArray(response)
        ? response
        : response?.data || [];
      const updatedResults = sendResults.map((result) => {
        const historyItemById = result.messageId
          ? history.find((item) => {
              const historyMessageId =
                item.messageId || item.message_id || item.wamid;
              return historyMessageId === result.messageId;
            })
          : null;
        const historyItemsByPhone = result.to
          ? history.filter((item) => {
              const historyPhone = normalizeWhatsAppPhone(
                item.phone || item.to || item.wa_id,
              );
              return historyPhone && historyPhone === result.to;
            })
          : [];
        const historyItem =
          historyItemById ||
          historyItemsByPhone.sort(
            (left, right) =>
              new Date(right.createdAt || 0).getTime() -
              new Date(left.createdAt || 0).getTime(),
          )[0];

        if (!historyItem) return result;

        const deliveryStatus =
          historyItem.deliveryStatus || historyItem.delivery_status || "";
        const deliveryErrors =
          historyItem.deliveryErrors || historyItem.delivery_errors || [];
        return {
          ...result,
          deliveryStatus,
          deliveryErrors,
        };
      });
      setWhatsappSendResults(updatedResults);
    } catch (error) {
      console.error("Unable to load WhatsApp delivery statuses:", error);
      setWhatsappHistoryError(
        error?.response?.status === 401
          ? "Login/JWT issue: please sign in again to check delivery status."
          : "Unable to load delivery status from WhatsApp history.",
      );
    } finally {
      setIsRefreshingWhatsAppStatus(false);
    }
  };

  useEffect(() => {
    if (!citySearchInput || citySearchInput.trim().length < 1) {
      setCitySuggestions([]);
      setShowSuggestions(false);
      return;
    }

    const timer = setTimeout(async () => {
      try {
        const data = await fetchCitySuggestions(citySearchInput);
        const list = Array.isArray(data) ? data : data?.data || [];
        setCitySuggestions(list);
        setShowSuggestions(list.length > 0);
      } catch (error) {
        console.error(error);
      }
    }, 250);

    return () => clearTimeout(timer);
  }, [citySearchInput]);

  useEffect(() => {
    const handleClickOutside = (e) => {
      if (suggestionRef.current && !suggestionRef.current.contains(e.target)) {
        setShowSuggestions(false);
      }
    };
    document.addEventListener("mousedown", handleClickOutside);
    return () => document.removeEventListener("mousedown", handleClickOutside);
  }, []);

  const handleSelectCity = (cityName) => {
    setSelectedCity(cityName);
    setCitySearchInput(cityName);
    setShowSuggestions(false);
  };

  const handleExcelUpload = async (e) => {
    const file = e.target.files[0];
    if (!file) return;

    if (file.name.endsWith(".xlsx") || file.name.endsWith(".xls")) {
      try {
        const XLSX = await import("xlsx");
        const reader = new FileReader();
        reader.onload = (evt) => {
          try {
            const data = new Uint8Array(evt.target.result);
            const workbook = XLSX.read(data, { type: "array" });
            const firstSheetName = workbook.SheetNames[0];
            const worksheet = workbook.Sheets[firstSheetName];
            const jsonRows = XLSX.utils.sheet_to_json(worksheet, { header: 1 });

            const parsedLeads = [];
            for (let i = 0; i < jsonRows.length; i++) {
              const row = jsonRows[i];
              if (!row || row.length === 0) continue;

              let foundEmail = "";
              let foundName = "";
              let foundPhone = "";
              let foundWebsite = "";
              let foundAddress = "";

              for (let cell of row) {
                if (!cell) continue;
                const cleanCell = String(cell).replace(/"/g, "").trim();

                const phoneCheckClean = cleanCell.replace(/[\s()-]/g, "");
                if (
                  !foundPhone &&
                  (cleanCell.startsWith("+") ||
                    /^\+?\d{10,13}$/.test(phoneCheckClean) ||
                    /^\d{10,13}$/.test(phoneCheckClean))
                ) {
                  foundPhone = cleanCell;
                } else if (cleanCell.includes("@") && cleanCell.includes(".")) {
                  foundEmail = cleanCell;
                } else if (
                  !foundWebsite &&
                  (cleanCell.startsWith("http") || cleanCell.includes("www."))
                ) {
                  foundWebsite = cleanCell;
                } else if (
                  !foundName &&
                  cleanCell.toLowerCase() !== "name" &&
                  cleanCell.toLowerCase() !== "phone" &&
                  !cleanCell.includes("@")
                ) {
                  foundName = cleanCell;
                } else if (!foundAddress && cleanCell.length > 10) {
                  foundAddress = cleanCell;
                }
              }

              if (foundPhone || foundEmail) {
                const namePart =
                  foundName ||
                  (foundEmail ? foundEmail.split("@")[0] : "Excel Contact");
                const formattedName =
                  namePart.charAt(0).toUpperCase() + namePart.slice(1);

                parsedLeads.push({
                  place_id: `excel_${i}_${Date.now()}`,
                  name: formattedName,
                  category: selectedCategory,
                  city: selectedCity,
                  address: foundAddress || "Imported from Excel File",
                  rating: 5.0,
                  reviews: 1,
                  phone: foundPhone || "Not Available",
                  website: foundWebsite || "Not Available",
                  email: foundEmail || "Not Available",
                  aiScore: 100,
                  tag: "Excel Contact",
                });
              }
            }

            if (parsedLeads.length > 0) {
              setLeads(parsedLeads);
              setIsCustomExcelLoaded(true);
              setVisibleCount(20);
              alert(
                `Successfully loaded ${parsedLeads.length} contacts from Excel file!`,
              );
            } else {
              alert(
                "No valid phone numbers or emails found in this Excel sheet.",
              );
            }
          } catch (err) {
            console.error(err);
            alert("Error parsing .xlsx file.");
          }
        };
        reader.readAsArrayBuffer(file);
        if (excelInputRef.current) excelInputRef.current.value = "";
        return;
      } catch (xlsxErr) {
        console.warn(xlsxErr);
      }
    }

    const reader = new FileReader();
    reader.onload = (evt) => {
      try {
        const text = evt.target.result;
        const lines = text.split(/\r\n|\n/);
        const parsedLeads = [];

        for (let i = 0; i < lines.length; i++) {
          const line = lines[i].trim();
          if (!line) continue;

          const cols = line.split(/,|\t|;/);
          let foundEmail = "";
          let foundName = "";
          let foundPhone = "";
          let foundWebsite = "";
          let foundAddress = "";

          for (let col of cols) {
            const cleanCol = col.replace(/"/g, "").trim();
            const phoneCheckClean = cleanCol.replace(/[\s()-]/g, "");
            if (
              !foundPhone &&
              (cleanCol.startsWith("+") ||
                /^\+?\d{10,13}$/.test(phoneCheckClean) ||
                /^\d{10,13}$/.test(phoneCheckClean))
            ) {
              foundPhone = cleanCol;
            } else if (cleanCol.includes("@") && cleanCol.includes(".")) {
              foundEmail = cleanCol;
            } else if (
              !foundWebsite &&
              (cleanCol.startsWith("http") || cleanCol.includes("www."))
            ) {
              foundWebsite = cleanCol;
            } else if (
              !foundName &&
              cleanCol &&
              cleanCol.toLowerCase() !== "name" &&
              !cleanCol.includes("@")
            ) {
              foundName = cleanCol;
            } else if (!foundAddress && cleanCol.length > 10) {
              foundAddress = cleanCol;
            }
          }

          if (foundPhone || foundEmail) {
            const namePart =
              foundName ||
              (foundEmail ? foundEmail.split("@")[0] : "Excel Contact");
            const formattedName =
              namePart.charAt(0).toUpperCase() + namePart.slice(1);

            parsedLeads.push({
              place_id: `excel_${i}_${Date.now()}`,
              name: formattedName,
              category: selectedCategory,
              city: selectedCity,
              address: foundAddress || "Imported from Excel File",
              rating: 5.0,
              reviews: 1,
              phone: foundPhone || "Not Available",
              website: foundWebsite || "Not Available",
              email: foundEmail || "Not Available",
              aiScore: 100,
              tag: "Excel Contact",
            });
          }
        }

        if (parsedLeads.length > 0) {
          setLeads(parsedLeads);
          setIsCustomExcelLoaded(true);
          setVisibleCount(20);
          alert(`Successfully loaded ${parsedLeads.length} contacts!`);
        } else {
          alert("No valid phone numbers or emails found in file.");
        }
      } catch (err) {
        console.error(err);
        alert("Error parsing file.");
      }
    };
    reader.readAsText(file);
    if (excelInputRef.current) excelInputRef.current.value = "";
  };

  const handleResetDashboard = () => {
    setIsCustomExcelLoaded(false);
    setSelectedCity("");
    setCitySearchInput("");
    setSelectedCategory("");
    setFilterHotOnly(false);
    setLeads([]);
  };

  const getAvailableTemplates = () => {
    return TEMPLATES[selectedCategory] || TEMPLATES["General"];
  };

  const handleTemplateChange = (e) => {
    const templateId = e.target.value;
    setSelectedTemplateId(templateId);
    const tmpl = getAvailableTemplates().find((t) => t.id === templateId);
    if (tmpl) {
      const targetName = isManualMode
        ? manualContacts[0]?.name || "{Business Name}"
        : activeModalLead
          ? activeModalLead.name
          : "Your Company";
      const targetRating = activeModalLead ? activeModalLead.rating : "4.8";
      const customized = tmpl.text
        .replace("{name}", targetName)
        .replace("{rating}", targetRating)
        .replace("{category}", selectedCategory);
      setPitchText(customized);
    }
  };

  const handleGenerateGeminiPitch = async (lead) => {
    const targetName = isManualMode
      ? manualContacts[0]?.name?.trim() || "Partner"
      : lead?.name || activeModalLead?.name || "Client Partner";
    const targetCategory = (
      lead?.category ||
      activeModalLead?.category ||
      selectedCategory ||
      ""
    ).trim();

    if (!targetCategory) {
      alert("Please select a business category before generating an AI pitch.");
      return;
    }

    setIsGeneratingAI(true);
    try {
      const targetRating = lead?.rating || activeModalLead?.rating || 4.8;
      const aiPitch = await generateAIPitch(
        targetName,
        targetCategory,
        targetRating,
      );
      setPitchText(aiPitch);
    } catch (err) {
      console.error(err);
      alert(
        err instanceof Error
          ? err.message
          : "Unable to generate the AI pitch. Please try again.",
      );
    } finally {
      setIsGeneratingAI(false);
    }
  };

  const handlePhotoSelect = (e) => {
    const file = e.target.files[0];
    if (file) {
      setBannerFile(file);
      setBannerPreview(URL.createObjectURL(file));
    }
  };

  const handleRemovePhoto = () => {
    setBannerFile(null);
    setBannerPreview(null);
    if (fileInputRef.current) fileInputRef.current.value = "";
  };

  const openSingleOutreachModal = (lead) => {
    setActiveModalLead(lead);
    setIsManualMode(false);
    handleRemovePhoto();
    setCustomSubject("ECURVE AI Outreach");
    setInstagramLink("");
    setCalendarLink("");
    setOutreachChannel("whatsapp");
    loadWhatsAppTemplates();
    const tmpls = getAvailableTemplates();
    const defaultTmpl = tmpls[0] || TEMPLATES["General"][0];
    setSelectedTemplateId(defaultTmpl.id);
    const customized = defaultTmpl.text
      .replace("{name}", lead.name)
      .replace("{rating}", lead.rating)
      .replace("{category}", selectedCategory);
    setPitchText(customized);
  };

  const openBulkOutreachModal = () => {
    setActiveModalLead(null);
    setIsManualMode(false);
    setShowBulkModal(true);
    handleRemovePhoto();
    setCustomSubject("ECURVE AI Outreach");
    setInstagramLink("");
    setCalendarLink("");
    setOutreachChannel("whatsapp");
    loadWhatsAppTemplates();
    const tmpls = getAvailableTemplates();
    const defaultTmpl = tmpls[0] || TEMPLATES["General"][0];
    setSelectedTemplateId(defaultTmpl.id);
    setPitchText(
      defaultTmpl.text
        .replace("{name}", "{Business Name}")
        .replace("{rating}", "4.8")
        .replace("{category}", selectedCategory),
    );
  };

  const openManualOutreachModal = () => {
    setActiveModalLead(null);
    setIsManualMode(true);
    setShowBulkModal(true);
    setManualContacts([
      { id: Date.now(), name: "", phone: "", email: "" },
      { id: Date.now() + 1, name: "", phone: "", email: "" },
    ]);
    handleRemovePhoto();
    setCustomSubject("ECURVE AI Outreach");
    setInstagramLink("");
    setCalendarLink("");
    setOutreachChannel("whatsapp");
    loadWhatsAppTemplates();
    const tmpls = getAvailableTemplates();
    const defaultTmpl = tmpls[0] || TEMPLATES["General"][0];
    setSelectedTemplateId(defaultTmpl.id);
    setPitchText(
      defaultTmpl.text
        .replace("{name}", "{Business Name}")
        .replace("{rating}", "4.8")
        .replace("{category}", selectedCategory),
    );
  };

  const handleAddContactRow = () => {
    setManualContacts((prev) => [
      ...prev,
      { id: Date.now(), name: "", phone: "", email: "" },
    ]);
  };

  const handleUpdateContactRow = (id, field, value) => {
    setManualContacts((prev) =>
      prev.map((item) => (item.id === id ? { ...item, [field]: value } : item)),
    );
  };

  const handleFormatContactPhone = (id) => {
    setManualContacts((prev) =>
      prev.map((item) =>
        item.id === id
          ? { ...item, phone: formatWhatsAppPhone(item.phone) }
          : item,
      ),
    );
  };

  const handleDeleteContactRow = (id) => {
    setManualContacts((prev) => {
      if (prev.length <= 1) {
        return [{ id: Date.now(), name: "", phone: "", email: "" }];
      }
      return prev.filter((item) => item.id !== id);
    });
  };

  const parseValidManualContacts = () => {
    return manualContacts
      .filter(
        (c) =>
          (c.phone && c.phone.trim().length > 0) ||
          (c.email && c.email.trim().length > 0),
      )
      .map((c, idx) => ({
        place_id: `manual_${c.id || idx}_${Date.now()}`,
        name: c.name.trim() || `Client Contact ${idx + 1}`,
        category: selectedCategory,
        city: selectedCity,
        address: "Direct Manual Entry",
        rating: 5.0,
        reviews: 1,
        phone: c.phone.trim() || "Not Available",
        email: c.email.trim() || "Not Available",
        website: "Not Available",
        aiScore: 100,
        tag: "Direct Input",
      }));
  };

  const sendWhatsAppOutreach = async (targets) => {
    setWhatsappSuccessMessage("");
    if (!selectedWhatsAppTemplate) {
      alert("Please select an approved WhatsApp template.");
      return { success: false };
    }
    if (!selectedWhatsAppTemplate.language) {
      alert("The selected WhatsApp template has no language code.");
      return { success: false };
    }

    let components;
    try {
      components = buildWhatsAppTemplateComponents(
        selectedWhatsAppTemplate,
        whatsappComponentValues,
        selectedWhatsAppMedia,
      );
    } catch (error) {
      alert(error.message);
      return { success: false };
    }

    const recipientTargets = targets.map((target) => ({
      to: normalizeWhatsAppPhone(target.phone),
      name: target.name || "Recipient",
    }));
    const recipients = recipientTargets
      .filter((recipient) => recipient.to);
    const results = recipientTargets
      .filter((recipient) => !recipient.to)
      .map((recipient) => ({
        ...recipient,
        status: "skipped",
        statusText:
          "Skipped: include the country code in the phone number (for example 919193909904).",
      }));

    if (recipients.length === 0) {
      setWhatsappSendResults(results);
      setWhatsappHistoryError("");
      return {
        success: false,
        acceptedCount: 0,
        totalCount: targets.length,
      };
    }

    const sendOutcomes = await Promise.all(
      recipients.map(async ({ to, name }) => {
        try {
          const response = await sendWhatsappTemplate({
            to,
            templateName: selectedWhatsAppTemplate.name,
            languageCode: selectedWhatsAppTemplate.language,
            components,
          });
          const accepted =
            response?.success === true ||
            response?.message_status === "accepted";
          const messageId =
            response?.data?.messages?.[0]?.id ||
            response?.messages?.[0]?.id ||
            "";

          return {
            to,
            name,
            messageId,
            status: accepted ? "accepted" : "unconfirmed",
            statusText: accepted
              ? "Accepted by Meta for sending"
              : "API response received, but Meta acceptance was not confirmed.",
          };
        } catch (error) {
          const statusCode = error?.response?.status;
          return {
            to,
            name,
            status: "failed",
            statusText:
              statusCode === 401
                ? "Login/JWT issue: please sign in again."
                : error?.response?.data?.message ||
                  error?.message ||
                  "WhatsApp send failed.",
          };
        }
      }),
    );

    const sendResults = [...results, ...sendOutcomes];
    setWhatsappSendResults(sendResults);
    setWhatsappHistoryError("");
    await refreshWhatsAppDeliveryStatus(sendResults);

    const acceptedCount = sendOutcomes.filter(
      (result) => result.status === "accepted",
    ).length;
    const allAccepted =
      acceptedCount === targets.length && results.length === 0;

    if (allAccepted) {
      setWhatsappSuccessMessage(
        "Message sent successfully. Accepted by Meta for sending; delivery confirmation may follow.",
      );
      setActiveModalLead(null);
      setShowBulkModal(false);
      setIsManualMode(false);
      handleRemovePhoto();
    }

    return {
      success: allAccepted,
      acceptedCount,
      totalCount: targets.length,
    };
  };

  const handleSendSingleOutreach = async () => {
    setIsSendingOutreach(true);
    try {
      if (outreachChannel === "whatsapp") {
        await sendWhatsAppOutreach(activeModalLead ? [activeModalLead] : []);
        return;
      }

      await sendBulkOutreach(
        [activeModalLead],
        outreachChannel,
        pitchText,
        customSubject,
        bannerFile,
        instagramLink,
        calendarLink,
      );

      alert(`Outreach successfully triggered for ${activeModalLead.name}!`);
      setActiveModalLead(null);
      handleRemovePhoto();
    } catch (err) {
      console.error("Unable to send outreach:", err);
      alert(
        err?.response?.data?.message ||
          err?.message ||
          "Unable to send outreach. Please try again.",
      );
    } finally {
      setIsSendingOutreach(false);
    }
  };

  const handleSendBulkOutreach = async () => {
    let targets = filteredLeads;

    if (isManualMode) {
      targets = parseValidManualContacts();
      if (targets.length === 0) {
        alert(
          "Please enter at least one Phone Number or Email Address in the table.",
        );
        return;
      }
    } else {
      if (targets.length === 0) return;
    }

    setIsSendingOutreach(true);
    try {
      if (outreachChannel === "whatsapp") {
        const result = await sendWhatsAppOutreach(targets);
        if (typeof result.totalCount === "number") {
          setBlastResult({
            channel: "whatsapp",
            totalCount: result.totalCount,
            successCount: result.acceptedCount,
            failedCount: result.totalCount - result.acceptedCount,
          });
          setActiveModalLead(null);
          setShowBulkModal(false);
          setIsManualMode(false);
          handleRemovePhoto();
        }
        return;
      }

      const response = await sendBulkOutreach(
        targets,
        outreachChannel,
        pitchText,
        customSubject,
        bannerFile,
        instagramLink,
        calendarLink,
      );

      const acceptedCount = getEmailAcceptedCount(response, targets.length);
      setBlastResult({
        channel: "email",
        totalCount: targets.length,
        successCount: acceptedCount,
        failedCount: targets.length - acceptedCount,
      });
      setShowBulkModal(false);
      setIsManualMode(false);
      handleRemovePhoto();
    } catch (error) {
      console.error("Unable to send outreach campaign:", error);
      alert(
        error?.response?.data?.message ||
          error?.message ||
          "Unable to send outreach campaign. Please try again.",
      );
    } finally {
      setIsSendingOutreach(false);
    }
  };

  const filteredLeads = filterHotOnly
    ? leads.filter((item) => (item.aiScore || 0) >= 95)
    : leads;

  const displayedLeads = filteredLeads.slice(0, visibleCount);

  const handleCopy = (text, id) => {
    navigator.clipboard.writeText(text);
    setCopiedId(id);
    setTimeout(() => setCopiedId(null), 1500);
  };

  const validManualCount = manualContacts.filter(
    (c) =>
      (c.phone && c.phone.trim().length > 0) ||
      (c.email && c.email.trim().length > 0),
  ).length;

  return (
    <div className="flex h-dvh w-full bg-[#F8FAFC] text-slate-900 overflow-hidden font-sans relative">
      {whatsappSuccessMessage && (
        <div
          role="status"
          aria-live="polite"
          className="fixed right-4 top-4 z-[70] flex max-w-md items-start gap-3 rounded-xl border border-emerald-200 bg-white p-4 text-sm text-emerald-900 shadow-xl"
        >
          <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-600" />
          <p className="flex-1 font-semibold">{whatsappSuccessMessage}</p>
          <button
            type="button"
            onClick={() => setWhatsappSuccessMessage("")}
            aria-label="Dismiss send confirmation"
            className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700"
          >
            <X className="h-4 w-4" />
          </button>
        </div>
      )}

      <div className="h-full z-35 shrink-0 hidden lg:block">
        <Sidebar />
      </div>

      {mobileSidebarOpen && (
        <div
          className="fixed inset-0 bg-slate-900/50 backdrop-blur-xs z-40 lg:hidden transition-opacity"
          onClick={() => setMobileSidebarOpen(false)}
        />
      )}

      <div
        className={`fixed inset-y-0 left-0 z-50 w-72 max-w-[85vw] bg-white shadow-2xl transform transition-transform duration-300 ease-in-out lg:hidden flex flex-col ${
          mobileSidebarOpen ? "translate-x-0" : "-translate-x-full"
        }`}
      >
        <div className="flex items-center justify-between p-4 border-b border-slate-200">
          <span className="font-extrabold text-sm text-slate-900">
            ECURVE AI Menu
          </span>
          <button
            onClick={() => setMobileSidebarOpen(false)}
            className="p-1.5 rounded-lg text-slate-400 hover:text-slate-700 hover:bg-slate-100 cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto">
          <Sidebar />
        </div>
      </div>

      <main className="flex-1 min-w-0 flex flex-col h-dvh overflow-hidden">
        <header className="px-3 sm:px-6 py-3 bg-white/95 backdrop-blur-md border-b border-slate-200/90 flex flex-col sm:flex-row sm:items-center sm:justify-between shrink-0 z-20 gap-2">
          <div className="flex items-center gap-2.5 min-w-0">
            <button
              onClick={() => setMobileSidebarOpen(true)}
              className="p-2 rounded-xl bg-slate-100 hover:bg-slate-200 text-slate-700 lg:hidden cursor-pointer transition"
            >
              <Menu className="w-5 h-5" />
            </button>
            <div>
              <div className="flex items-center gap-2 flex-wrap">
                <span className="px-2 py-0.5 rounded-md bg-cyan-50 text-cyan-700 border border-cyan-200 text-[10px] font-mono font-bold uppercase tracking-wider">
                  WhatsApp & Excel Agent
                </span>
                <h1 className="text-xs sm:text-sm font-extrabold text-slate-900 tracking-tight truncate max-w-[200px] sm:max-w-none">
                  ecurve-ai-lead-generation-agent
                </h1>
              </div>
              <p className="text-[11px] text-slate-400 font-mono mt-0.5 truncate max-w-[220px] sm:max-w-none">
                {isCustomExcelLoaded
                  ? "Source: Custom Spreadsheet Import"
                  : `Query: ${selectedCategory} in ${selectedCity}`}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-2 sm:flex sm:items-center gap-1.5 sm:gap-2.5 sm:flex-wrap sm:justify-end">
            <button
              onClick={openManualOutreachModal}
              className="px-2 sm:px-3 py-2 sm:py-1.5 bg-gradient-to-r from-blue-600 via-indigo-600 to-violet-600 hover:from-blue-500 hover:to-violet-500 text-white text-[11px] sm:text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <UserPlus className="w-3.5 h-3.5" />
              <span>Manual Entry Table</span>
            </button>

            <button
              onClick={handleEnrichMissingContacts}
              disabled={isEnrichingContacts || leads.length === 0}
              className="px-3 py-1.5 bg-gradient-to-r from-amber-600 to-orange-600 hover:from-amber-500 hover:to-orange-500 text-white text-xs font-bold rounded-xl shadow-xs hidden xl:flex items-center gap-1.5 transition cursor-pointer disabled:opacity-50"
            >
              {isEnrichingContacts ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span>Scraping...</span>
                </>
              ) : (
                <>
                  <Sparkles className="w-3.5 h-3.5" />
                  <span>Find Contacts</span>
                </>
              )}
            </button>

            <button
              onClick={() =>
                excelInputRef.current && excelInputRef.current.click()
              }
              className="px-2 sm:px-3 py-2 sm:py-1.5 bg-gradient-to-r from-violet-600 to-purple-600 hover:from-violet-500 hover:to-purple-500 text-white text-[11px] sm:text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer"
            >
              <FileSpreadsheet className="w-3.5 h-3.5" />
              <span className="hidden sm:inline">Upload Excel</span>
            </button>
            <input
              type="file"
              ref={excelInputRef}
              onChange={handleExcelUpload}
              accept=".csv, .txt, .xlsx, .xls"
              className="hidden"
            />

            <button
              onClick={handleResetDashboard}
              className="px-3 py-1.5 bg-gradient-to-r from-rose-600 via-red-600 to-pink-600 hover:from-rose-500 hover:to-pink-500 text-white text-xs font-extrabold rounded-xl shadow-md hidden md:flex items-center gap-1.5 transition cursor-pointer animate-pulse"
            >
              <RotateCcw className="w-3.5 h-3.5" />
              <span>Reset</span>
            </button>

            <button
              onClick={openBulkOutreachModal}
              disabled={filteredLeads.length === 0}
              className="px-2 sm:px-3 py-2 sm:py-1.5 bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-[11px] sm:text-xs font-bold rounded-xl shadow-xs flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-50"
            >
              <Send className="w-3.5 h-3.5" />
              <span>Blast ({filteredLeads.length})</span>
            </button>

            <button
              onClick={handleSearch}
              disabled={!selectedCity || !selectedCategory || isScanning}
              className="px-2 sm:px-3.5 py-2 sm:py-1.5 bg-gradient-to-r from-cyan-600 via-sky-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-[11px] sm:text-xs font-bold rounded-xl shadow-md flex items-center justify-center gap-1.5 transition cursor-pointer disabled:opacity-75"
            >
              {isScanning ? (
                <>
                  <Loader2 className="w-3.5 h-3.5 animate-spin" />
                  <span className="hidden sm:inline">Scanning...</span>
                </>
              ) : (
                <>
                  <Zap className="w-3.5 h-3.5 fill-white" />
                  <span>Extract</span>
                </>
              )}
            </button>
          </div>
        </header>

        <div className="flex-1 overflow-y-auto p-4 sm:p-6 space-y-5 bg-[#F8FAFC]">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs relative overflow-hidden group">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[11px] font-mono uppercase tracking-wider font-semibold">
                  Leads Extracted
                </span>
                <div className="p-1.5 bg-cyan-50 text-cyan-600 rounded-lg">
                  <Target className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">
                {leads.length}
              </p>
              <p className="text-[11px] text-emerald-600 font-semibold font-mono flex items-center gap-1 mt-1">
                <ArrowUpRight className="w-3.5 h-3.5" />
                <span>
                  {isCustomExcelLoaded
                    ? "Custom Spreadsheet"
                    : "Google Places Live"}
                </span>
              </p>
            </div>

            <div className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs relative overflow-hidden group">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[11px] font-mono uppercase tracking-wider font-semibold">
                  WhatsApp Ready Rate
                </span>
                <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                  <ShieldCheck className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">
                {leads.length > 0
                  ? Math.round(
                      (leads.filter(
                        (x) => x.phone && x.phone !== "Not Available",
                      ).length /
                        leads.length) *
                        100,
                    )
                  : 0}
                %
              </p>
              <p className="text-[11px] text-emerald-600 font-semibold font-mono flex items-center gap-1 mt-1">
                <CheckCircle2 className="w-3.5 h-3.5" />
                <span>Ready for WhatsApp Messaging</span>
              </p>
            </div>

            <div className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs relative overflow-hidden group">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[11px] font-mono uppercase tracking-wider font-semibold">
                  High Intent AI Leads
                </span>
                <div className="p-1.5 bg-amber-50 text-amber-600 rounded-lg">
                  <Flame className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-slate-900 tracking-tight">
                {leads.filter((x) => (x.aiScore || 0) >= 95).length} Hot Leads
              </p>
              <p className="text-[11px] text-amber-600 font-semibold font-mono flex items-center gap-1 mt-1">
                <span>Score &gt; 95/100 threshold</span>
              </p>
            </div>

            <div className="bg-white border border-slate-200/90 p-4 rounded-2xl shadow-xs relative overflow-hidden group">
              <div className="flex items-center justify-between text-slate-500 mb-1">
                <span className="text-[11px] font-mono uppercase tracking-wider font-semibold">
                  Outreach Channels
                </span>
                <div className="p-1.5 bg-emerald-50 text-emerald-600 rounded-lg">
                  <Phone className="w-4 h-4" />
                </div>
              </div>
              <p className="text-2xl font-black text-emerald-600 tracking-tight">
                WHATSAPP ACTIVE
              </p>
              <p className="text-[11px] text-slate-400 font-mono mt-1">
                Direct Chat Links & API
              </p>
            </div>
          </div>

          <div className="bg-white border border-slate-200/90 rounded-2xl p-4 sm:p-5 shadow-xs relative">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between pb-3 mb-4 border-b border-slate-100 gap-3">
              <div className="flex items-center gap-2">
                <div className="w-6 h-6 rounded-lg bg-cyan-50 border border-cyan-200 text-cyan-700 flex items-center justify-center shrink-0">
                  <Filter className="w-3.5 h-3.5" />
                </div>
                <div>
                  <h3 className="text-xs font-bold text-slate-900 uppercase font-mono tracking-wider">
                    Autonomous Targeting Parameters
                  </h3>
                  <p className="text-[11px] text-slate-400">
                    Select city & industry to pull fresh business records
                  </p>
                </div>
              </div>

              <div className="flex items-center gap-2 flex-wrap">
                <button
                  onClick={() => setFilterHotOnly(!filterHotOnly)}
                  className={`px-3 py-1.5 rounded-xl text-xs font-bold font-mono transition cursor-pointer flex items-center gap-1.5 border ${
                    filterHotOnly
                      ? "bg-amber-500 text-white border-amber-600 shadow-xs"
                      : "bg-slate-50 text-slate-600 border-slate-200 hover:bg-slate-100"
                  }`}
                >
                  <Flame className="w-3.5 h-3.5" />
                  <span>HOT LEADS ONLY</span>
                </button>

                <div className="flex items-center bg-slate-100 p-0.5 rounded-xl border border-slate-200">
                  <button
                    onClick={() => setViewMode("grid")}
                    className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${
                      viewMode === "grid"
                        ? "bg-white text-slate-900 shadow-2xs font-bold"
                        : "text-slate-400"
                    }`}
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                  <button
                    onClick={() => setViewMode("list")}
                    className={`p-1.5 rounded-lg text-xs transition cursor-pointer ${
                      viewMode === "list"
                        ? "bg-white text-slate-900 shadow-2xs font-bold"
                        : "text-slate-400"
                    }`}
                  >
                    <List className="w-3.5 h-3.5" />
                  </button>
                </div>
              </div>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-12 gap-4">
              <div
                className="md:col-span-6 space-y-2 relative"
                ref={suggestionRef}
              >
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <MapPin className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Target City / Geolocation</span>
                  </span>
                  <span className="text-[10px] font-mono text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded-md font-semibold">
                    Google Maps Synced
                  </span>
                </label>

                <div className="relative">
                  <Search className="absolute left-3.5 top-1/2 -translate-y-1/2 w-4 h-4 text-slate-400" />
                  <input
                    type="text"
                    value={citySearchInput}
                    onChange={(e) => {
                      setCitySearchInput(e.target.value);
                      setSelectedCity("");
                    }}
                    onFocus={() => {
                      if (citySuggestions.length > 0) setShowSuggestions(true);
                    }}
                    placeholder="Search city..."
                    className="w-full pl-10 pr-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 focus:bg-white transition"
                  />

                  {showSuggestions && citySuggestions.length > 0 && (
                    <div className="absolute top-full left-0 right-0 mt-1 bg-white border border-slate-200 rounded-2xl shadow-2xl z-50 max-h-56 overflow-y-auto divide-y divide-slate-100">
                      {citySuggestions.map((item, index) => (
                        <div
                          key={index}
                          onClick={() =>
                            handleSelectCity(
                              item.city || item.full_name || item,
                            )
                          }
                          className="px-4 py-2.5 hover:bg-cyan-50/70 transition cursor-pointer flex items-center justify-between text-xs"
                        >
                          <div className="flex items-center gap-2.5">
                            <div className="w-6 h-6 rounded-lg bg-cyan-50 text-cyan-600 flex items-center justify-center shrink-0">
                              <MapPin className="w-3.5 h-3.5" />
                            </div>
                            <div>
                              <p className="font-bold text-slate-900">
                                {item.city || item.full_name || item}
                              </p>
                              {item.full_name && (
                                <p className="text-[10px] text-slate-400 font-mono">
                                  {item.full_name}
                                </p>
                              )}
                            </div>
                          </div>
                          <span className="text-[10px] font-mono text-cyan-700 bg-cyan-50 px-2 py-0.5 rounded border border-cyan-100 font-bold">
                            Select
                          </span>
                        </div>
                      ))}
                    </div>
                  )}
                </div>

                <div className="flex flex-wrap items-center gap-1.5 pt-0.5">
                  <span className="text-[10px] font-mono text-slate-400 mr-1">
                    QUICK:
                  </span>
                  {DEFAULT_CITIES.map((c) => (
                    <button
                      key={c}
                      onClick={() => handleSelectCity(c)}
                      className={`px-3 py-1 rounded-lg text-xs font-semibold transition cursor-pointer ${
                        selectedCity.toLowerCase() === c.toLowerCase()
                          ? "bg-slate-900 text-white shadow-2xs"
                          : "bg-slate-100/90 text-slate-600 hover:bg-slate-200"
                      }`}
                    >
                      {c}
                    </button>
                  ))}
                </div>
              </div>

              <div className="md:col-span-6 space-y-2">
                <label className="text-xs font-bold text-slate-700 flex items-center justify-between">
                  <span className="flex items-center gap-1.5">
                    <Layers className="w-3.5 h-3.5 text-blue-600" />
                    <span>Business Category</span>
                  </span>
                  <span className="text-[10px] font-mono text-slate-400">
                    Auto-Classified
                  </span>
                </label>

                <div className="relative">
                  <select
                    value={selectedCategory}
                    onChange={(e) => {
                      setSelectedCategory(e.target.value);
                    }}
                    className="w-full px-4 py-2.5 bg-slate-50/80 border border-slate-200 rounded-xl text-xs font-medium text-slate-800 focus:outline-none focus:border-cyan-500 focus:ring-4 focus:ring-cyan-500/10 focus:bg-white transition cursor-pointer"
                  >
                    <option value="">Select a category</option>
                    {categories.map((cat) => (
                      <option key={cat} value={cat}>
                        {cat}
                      </option>
                    ))}
                  </select>
                </div>

                <div className="flex items-center justify-between text-[11px] text-slate-400 font-mono pt-1">
                  <span>
                    Matched:{" "}
                    <strong className="text-slate-700">
                      {filteredLeads.length} Businesses
                    </strong>
                  </span>
                  <span className="text-cyan-700 font-bold">
                    {isCustomExcelLoaded
                      ? "Custom Spreadsheet Active"
                      : "Live Extracted Records"}
                  </span>
                </div>
              </div>
            </div>

            <div className="flex justify-end pt-4">
              <button
                onClick={handleSearch}
                disabled={!selectedCity || !selectedCategory || isScanning}
                className="px-5 py-2.5 bg-gradient-to-r from-cyan-600 via-sky-600 to-blue-600 hover:from-cyan-500 hover:to-blue-500 text-white text-sm font-bold rounded-xl shadow-md flex items-center gap-2 transition cursor-pointer disabled:opacity-50 disabled:cursor-not-allowed"
              >
                {isScanning ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" />
                    <span>Searching...</span>
                  </>
                ) : (
                  <>
                    <Search className="w-4 h-4" />
                    <span>Search Leads</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="space-y-3">
            <div className="flex items-center justify-between px-1 flex-wrap gap-2">
              <h3 className="text-sm font-extrabold text-slate-900 flex items-center gap-2">
                <span>Discovered Prospects</span>
                <span className="px-2 py-0.5 rounded-full bg-cyan-100 text-cyan-800 text-xs font-mono font-bold">
                  {filteredLeads.length}
                </span>
              </h3>
              <div className="text-xs text-slate-500 font-mono">
                {isCustomExcelLoaded ? (
                  <span className="font-bold text-violet-600">
                    Source: Uploaded Spreadsheet
                  </span>
                ) : (
                  <>
                    Location:{" "}
                    <span className="font-bold text-slate-800">
                      {selectedCity}
                    </span>{" "}
                    | Category:{" "}
                    <span className="font-bold text-slate-800">
                      {selectedCategory}
                    </span>
                  </>
                )}
              </div>
            </div>

            {isScanning ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-16 text-center shadow-xs">
                <Loader2 className="w-10 h-10 text-cyan-600 animate-spin mx-auto mb-3" />
                <h4 className="text-sm font-bold text-slate-800">
                  Scraping Live Records...
                </h4>
                <p className="text-xs text-slate-400 mt-1 font-mono">
                  Connecting to API & Database
                </p>
              </div>
            ) : filteredLeads.length === 0 ? (
              <div className="bg-white border border-slate-200 rounded-2xl p-12 text-center">
                <Building2 className="w-12 h-12 text-slate-300 mx-auto mb-3" />
                <h4 className="text-sm font-bold text-slate-700">
                  No Leads Found For This Filter
                </h4>
                <p className="text-xs text-slate-400 mt-1">
                  Select another filter or upload an Excel file.
                </p>
              </div>
            ) : viewMode === "grid" ? (
              <>
                <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
                  {displayedLeads.map((b) => (
                    <div
                      key={b.place_id || b._id}
                      className="bg-white border border-slate-200/90 hover:border-cyan-500/60 rounded-2xl p-5 shadow-xs hover:shadow-lg transition-all duration-300 flex flex-col justify-between group relative overflow-hidden"
                    >
                      <div>
                        <div className="flex items-start justify-between gap-3 mb-3">
                          <div className="flex items-center gap-3">
                            <div className="w-10 h-10 rounded-xl bg-gradient-to-br from-slate-50 to-cyan-50 border border-slate-200 flex items-center justify-center text-cyan-700 font-black text-sm shadow-2xs">
                              {b.name ? b.name.charAt(0) : "B"}
                            </div>
                            <div>
                              <span className="text-[10px] font-mono font-bold text-cyan-700 uppercase tracking-wider block">
                                {b.category}
                              </span>
                              <h4 className="text-sm font-extrabold text-slate-900 group-hover:text-cyan-700 transition leading-snug">
                                {b.name}
                              </h4>
                            </div>
                          </div>

                          <div className="text-right shrink-0">
                            <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-xl bg-cyan-50 border border-cyan-200 text-cyan-800 text-xs font-black font-mono shadow-2xs">
                              <Sparkles className="w-3 h-3 text-cyan-600" />
                              <span>{b.aiScore || 88}</span>
                            </span>
                          </div>
                        </div>

                        <div className="space-y-1.5 mb-4 text-xs">
                          <div className="flex items-center gap-2">
                            <span className="flex items-center gap-1 font-bold text-amber-600 bg-amber-50 px-2 py-0.5 rounded-md border border-amber-200 text-[11px]">
                              <Star className="w-3 h-3 fill-amber-400 text-amber-400" />
                              <span>{b.rating || 4.5}</span>
                            </span>
                            <span className="text-slate-400 text-[11px] font-mono">
                              ({b.reviews || 10} reviews)
                            </span>
                            <span className="ml-auto text-[10px] font-mono font-bold px-2 py-0.5 rounded bg-emerald-50 text-emerald-700 border border-emerald-200">
                              {b.tag || "Verified Lead"}
                            </span>
                          </div>

                          <div className="flex items-start gap-1.5 text-slate-500 pt-1 text-[11px]">
                            <MapPin className="w-3.5 h-3.5 text-slate-400 shrink-0 mt-0.5" />
                            <span className="line-clamp-1">{b.address}</span>
                          </div>

                          <div className="flex items-center gap-1.5 text-slate-600 text-[11px] pt-0.5">
                            <Phone className="w-3.5 h-3.5 text-emerald-500 shrink-0" />
                            <span className="font-mono font-semibold text-slate-800">
                              {b.phone}
                            </span>
                          </div>

                          <div className="flex items-center gap-1.5 text-slate-600 text-[11px] pt-0.5">
                            <Globe className="w-3.5 h-3.5 text-indigo-500 shrink-0" />
                            <a
                              href={b.website}
                              target="_blank"
                              rel="noreferrer"
                              className="truncate text-indigo-600 hover:underline"
                            >
                              {b.website}
                            </a>
                          </div>
                        </div>

                        <div className="space-y-1.5 p-3 rounded-xl bg-slate-50/80 border border-slate-100 text-xs mb-4">
                          <div className="flex items-center justify-between pt-1">
                            <span className="flex items-center gap-1.5 text-slate-600 text-[11px] truncate max-w-[220px]">
                              <Mail className="w-3.5 h-3.5 text-blue-500 shrink-0" />
                              <span className="truncate font-semibold text-slate-900">
                                {b.email}
                              </span>
                            </span>
                            <button
                              onClick={() =>
                                handleCopy(
                                  b.email,
                                  `mail-${b.place_id || b._id}`,
                                )
                              }
                              className="text-slate-400 hover:text-cyan-700 transition cursor-pointer"
                            >
                              {copiedId === `mail-${b.place_id || b._id}` ? (
                                <Check className="w-3.5 h-3.5 text-emerald-600" />
                              ) : (
                                <Copy className="w-3.5 h-3.5" />
                              )}
                            </button>
                          </div>
                        </div>
                      </div>

                      <div className="pt-2 border-t border-slate-100 flex items-center justify-between gap-2">
                        <span className="text-xs text-slate-400 font-mono">
                          WhatsApp Ready
                        </span>

                        <button
                          onClick={() => openSingleOutreachModal(b)}
                          className="px-3.5 py-1.5 bg-emerald-600 hover:bg-emerald-700 text-white rounded-xl text-xs font-bold transition flex items-center gap-1.5 cursor-pointer shadow-xs active:scale-95"
                        >
                          <Phone className="w-3.5 h-3.5 fill-white text-white" />
                          <span>WhatsApp</span>
                        </button>
                      </div>
                    </div>
                  ))}
                </div>

                {visibleCount < filteredLeads.length && (
                  <div className="flex justify-center pt-4 pb-2">
                    <button
                      onClick={() => setVisibleCount((prev) => prev + 20)}
                      className="px-6 py-2.5 bg-white border border-slate-200 hover:border-cyan-500 text-slate-800 text-xs font-bold rounded-xl shadow-xs transition cursor-pointer flex items-center gap-2"
                    >
                      <span>
                        Load More Leads ({filteredLeads.length - visibleCount}{" "}
                        remaining)
                      </span>
                      <ChevronDown className="w-4 h-4 text-cyan-600" />
                    </button>
                  </div>
                )}
              </>
            ) : (
              <>
                <div className="bg-white border border-slate-200 rounded-2xl shadow-xs overflow-x-auto">
                  <table className="w-full text-left text-xs min-w-[700px]">
                    <thead className="bg-slate-50/80 border-b border-slate-200 text-slate-500 font-mono uppercase tracking-wider text-[10px]">
                      <tr>
                        <th className="p-3.5">Company & Industry</th>
                        <th className="p-3.5">Location</th>
                        <th className="p-3.5">Rating</th>
                        <th className="p-3.5">Phone & Website</th>
                        <th className="p-3.5">Verified Email</th>
                        <th className="p-3.5 text-center">AI Score</th>
                        <th className="p-3.5 text-right">Autonomous Action</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-slate-100 font-medium">
                      {displayedLeads.map((b) => (
                        <tr
                          key={b.place_id || b._id}
                          className="hover:bg-cyan-50/20 transition-colors"
                        >
                          <td className="p-3.5">
                            <p className="font-extrabold text-slate-900">
                              {b.name}
                            </p>
                            <span className="text-[10px] text-cyan-700 font-mono">
                              {b.category}
                            </span>
                          </td>
                          <td className="p-3.5 text-slate-600 max-w-xs truncate">
                            {b.address}
                          </td>
                          <td className="p-3.5 font-bold text-amber-600">
                            ★ {b.rating || 4.5}
                          </td>
                          <td className="p-3.5 text-slate-600 font-mono text-[11px]">
                            <div className="font-semibold text-slate-900">
                              {b.phone}
                            </div>
                            <div className="text-indigo-600 truncate max-w-[140px]">
                              {b.website}
                            </div>
                          </td>
                          <td className="p-3.5 text-blue-600 font-mono font-bold">
                            {b.email}
                          </td>
                          <td className="p-3.5 text-center font-bold font-mono text-cyan-700">
                            {b.aiScore || 88}%
                          </td>
                          <td className="p-3.5 text-right">
                            <button
                              onClick={() => openSingleOutreachModal(b)}
                              className="px-3 py-1 bg-emerald-600 hover:bg-emerald-700 text-white rounded-lg text-xs font-semibold transition cursor-pointer"
                            >
                              WhatsApp
                            </button>
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>

                {visibleCount < filteredLeads.length && (
                  <div className="flex justify-center pt-4 pb-2">
                    <button
                      onClick={() => setVisibleCount((prev) => prev + 20)}
                      className="px-6 py-2.5 bg-white border border-slate-200 hover:border-cyan-500 text-slate-800 text-xs font-bold rounded-xl shadow-xs transition cursor-pointer flex items-center gap-2"
                    >
                      <span>
                        Load More Rows ({filteredLeads.length - visibleCount}{" "}
                        remaining)
                      </span>
                      <ChevronDown className="w-4 h-4 text-cyan-600" />
                    </button>
                  </div>
                )}
              </>
            )}
          </div>
        </div>
      </main>

      {(activeModalLead || showBulkModal) && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 backdrop-blur-xs p-3 sm:p-4 animate-fade-in">
          <div className="bg-white border border-slate-200 rounded-3xl max-w-2xl w-full p-5 sm:p-6 shadow-2xl relative max-h-[92vh] overflow-y-auto">
            <button
              onClick={() => {
                setActiveModalLead(null);
                setShowBulkModal(false);
                setIsManualMode(false);
                handleRemovePhoto();
              }}
              className="absolute top-4 right-4 text-slate-400 hover:text-slate-700 cursor-pointer"
            >
              <X className="w-4 h-4" />
            </button>

            <div className="flex items-center gap-3 mb-4">
              <div className="w-10 h-10 rounded-xl bg-emerald-600 text-white flex items-center justify-center shadow-md">
                <Phone className="w-5 h-5 fill-white text-white" />
              </div>
              <div>
                <span className="text-[10px] font-mono text-emerald-600 font-bold uppercase">
                  {isManualMode
                    ? "MANUAL CONTACT TABLE OUTREACH"
                    : showBulkModal
                      ? "BULK CAMPAIGN OUTREACH"
                      : "DIRECT OUTREACH"}
                </span>
                <h3 className="text-base font-extrabold text-slate-900">
                  {isManualMode
                    ? `Blast to ${validManualCount} Manual Recipients`
                    : showBulkModal
                      ? `Broadcasting to ${filteredLeads.length} Discovered Leads`
                      : activeModalLead?.name}
                </h3>
              </div>
            </div>

            {showBulkModal && (
              <div className="flex bg-slate-100 p-1 rounded-xl mb-4 border border-slate-200">
                <button
                  type="button"
                  onClick={() => setIsManualMode(false)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    !isManualMode
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <Users className="w-3.5 h-3.5" />
                  <span>Discovered Leads ({filteredLeads.length})</span>
                </button>
                <button
                  type="button"
                  onClick={() => setIsManualMode(true)}
                  className={`flex-1 py-1.5 rounded-lg text-xs font-bold transition cursor-pointer flex items-center justify-center gap-1.5 ${
                    isManualMode
                      ? "bg-white text-slate-900 shadow-xs"
                      : "text-slate-500 hover:text-slate-800"
                  }`}
                >
                  <UserPlus className="w-3.5 h-3.5" />
                  <span>Manual Table Entry ({validManualCount})</span>
                </button>
              </div>
            )}

            <div className="space-y-4 mb-4">
              {isManualMode && (
                <div className="bg-slate-50/80 border border-slate-200 rounded-2xl p-3 sm:p-4 space-y-3">
                  <div className="flex items-center justify-between flex-wrap gap-2">
                    <div>
                      <h4 className="text-xs font-extrabold text-slate-900 uppercase font-mono tracking-wider flex items-center gap-1.5">
                        <span>Contact Blocks / Table Form</span>
                        <span className="px-2 py-0.5 rounded-full bg-emerald-100 text-emerald-800 text-[10px] font-bold">
                          {validManualCount} Ready
                        </span>
                      </h4>
                      <p className="text-[11px] text-slate-400">
                        Type phone numbers and emails block-by-block. Add or
                        remove rows easily.
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={handleAddContactRow}
                      className="px-3 py-1.5 bg-cyan-600 hover:bg-cyan-500 text-white rounded-xl text-xs font-bold flex items-center gap-1 shadow-xs transition cursor-pointer"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>Add Row</span>
                    </button>
                  </div>

                  <div className="space-y-2.5 max-h-56 overflow-y-auto pr-1">
                    {manualContacts.map((contact, index) => (
                      <div
                        key={contact.id}
                        className="bg-white border border-slate-200/90 rounded-xl p-2.5 shadow-2xs hover:border-cyan-400 transition"
                      >
                        <div className="grid grid-cols-12 gap-2 items-center">
                          <div className="col-span-1 text-center">
                            <span className="w-6 h-6 rounded-lg bg-slate-100 text-slate-600 font-mono text-[11px] font-bold flex items-center justify-center mx-auto">
                              {index + 1}
                            </span>
                          </div>

                          <div className="col-span-11 sm:col-span-3">
                            <input
                              type="text"
                              value={contact.name}
                              onChange={(e) =>
                                handleUpdateContactRow(
                                  contact.id,
                                  "name",
                                  e.target.value,
                                )
                              }
                              placeholder="Name (Optional)"
                              className="w-full px-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-medium text-slate-800 focus:outline-none focus:border-cyan-500 focus:bg-white transition"
                            />
                          </div>

                          <div className="col-span-12 sm:col-span-4">
                            <div className="relative">
                              <Phone className="w-3.5 h-3.5 text-emerald-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                              <input
                                type="text"
                                value={contact.phone}
                                onChange={(e) =>
                                  handleUpdateContactRow(
                                    contact.id,
                                    "phone",
                                    e.target.value,
                                  )
                                }
                                onBlur={() =>
                                  handleFormatContactPhone(contact.id)
                                }
                                placeholder="Phone (e.g. +91 9876543210)"
                                className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-medium text-slate-800 focus:outline-none focus:border-cyan-500 focus:bg-white transition"
                              />
                            </div>
                          </div>

                          <div className="col-span-10 sm:col-span-3">
                            <div className="relative">
                              <Mail className="w-3.5 h-3.5 text-blue-500 absolute left-2.5 top-1/2 -translate-y-1/2" />
                              <input
                                type="email"
                                value={contact.email}
                                onChange={(e) =>
                                  handleUpdateContactRow(
                                    contact.id,
                                    "email",
                                    e.target.value,
                                  )
                                }
                                placeholder="Email (optional)"
                                className="w-full pl-8 pr-2.5 py-1.5 bg-slate-50 border border-slate-200 rounded-lg text-xs font-mono font-medium text-slate-800 focus:outline-none focus:border-cyan-500 focus:bg-white transition"
                              />
                            </div>
                          </div>

                          <div className="col-span-2 sm:col-span-1 text-center">
                            <button
                              type="button"
                              onClick={() => handleDeleteContactRow(contact.id)}
                              className="p-1.5 text-slate-400 hover:text-rose-600 hover:bg-rose-50 rounded-lg transition cursor-pointer"
                              title="Delete row"
                            >
                              <Trash2 className="w-4 h-4" />
                            </button>
                          </div>
                        </div>
                      </div>
                    ))}
                  </div>

                  <div className="flex items-center justify-between pt-1 text-xs">
                    <button
                      type="button"
                      onClick={handleAddContactRow}
                      className="text-cyan-600 hover:text-cyan-700 font-bold flex items-center gap-1 cursor-pointer transition text-xs"
                    >
                      <Plus className="w-3.5 h-3.5" />
                      <span>+ Click to add another recipient block</span>
                    </button>
                    <span className="text-[11px] font-mono text-slate-500">
                      Total:{" "}
                      <strong className="text-slate-900">
                        {validManualCount}
                      </strong>{" "}
                      Targets Ready
                    </span>
                  </div>
                </div>
              )}

              <div>
                <label className="text-[11px] font-bold text-slate-700 uppercase font-mono block mb-1">
                  1. Select Outreach Channel
                </label>
                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    onClick={() => setOutreachChannel("whatsapp")}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      outreachChannel === "whatsapp"
                        ? "bg-emerald-600 text-white border-emerald-600"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <Phone className="w-3.5 h-3.5" />
                    <span>WhatsApp</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => setOutreachChannel("email")}
                    className={`py-2 px-3 rounded-xl border text-xs font-bold transition flex items-center justify-center gap-1.5 cursor-pointer ${
                      outreachChannel === "email"
                        ? "bg-blue-600 text-white border-blue-600"
                        : "bg-slate-50 text-slate-700 border-slate-200 hover:bg-slate-100"
                    }`}
                  >
                    <Mail className="w-3.5 h-3.5" />
                    <span>Email</span>
                  </button>
                </div>
              </div>

              {outreachChannel === "email" && (
                <div>
                <label className="text-[11px] font-bold text-slate-700 uppercase font-mono block mb-1">
                  2. Campaign Title / Subject
                </label>
                <input
                  type="text"
                  value={customSubject}
                  onChange={(e) => setCustomSubject(e.target.value)}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-cyan-500"
                />
                </div>
              )}

              {outreachChannel === "email" && (
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase font-mono block mb-1 flex items-center gap-1">
                    <Globe className="w-3.5 h-3.5 text-pink-600" />
                    <span>Instagram Profile Link</span>
                  </label>
                  <input
                    type="text"
                    value={instagramLink}
                    onChange={(e) => setInstagramLink(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-cyan-500"
                    placeholder="https://instagram.com/..."
                  />
                </div>
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase font-mono block mb-1 flex items-center gap-1">
                    <Clock className="w-3.5 h-3.5 text-blue-600" />
                    <span>Google Calendar Link</span>
                  </label>
                  <input
                    type="text"
                    value={calendarLink}
                    onChange={(e) => setCalendarLink(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-cyan-500"
                    placeholder="https://calendar.google.com/..."
                  />
                </div>
                </div>
              )}

              {outreachChannel === "email" && !activeModalLead && (
                <div>
                  <label className="text-[11px] font-bold text-slate-700 uppercase font-mono block mb-1">
                    Business Category (required for AI pitch)
                  </label>
                  <select
                    value={selectedCategory}
                    onChange={(e) => setSelectedCategory(e.target.value)}
                    className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-cyan-500 cursor-pointer"
                  >
                    <option value="">Select a category</option>
                    {categories.map((category) => (
                      <option key={category} value={category}>
                        {category}
                      </option>
                    ))}
                  </select>
                </div>
              )}

              {outreachChannel === "email" && (
                <div>
                <label className="text-[11px] font-bold text-slate-700 uppercase font-mono block mb-1">
                  Choose Industry Template ({selectedCategory})
                </label>
                <select
                  value={selectedTemplateId}
                  onChange={handleTemplateChange}
                  className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-cyan-500 cursor-pointer"
                >
                  {getAvailableTemplates().map((t) => (
                    <option key={t.id} value={t.id}>
                      {t.name}
                    </option>
                  ))}
                </select>
                </div>
              )}

              {outreachChannel === "whatsapp" && (
                <div className="space-y-3">
                  <div>
                    <label className="text-[11px] font-bold text-slate-700 uppercase font-mono block mb-1">
                      2. Approved WhatsApp Template
                    </label>
                    <select
                      value={selectedWhatsAppTemplateName}
                      onChange={(event) =>
                        handleWhatsAppTemplateChange(event.target.value)
                      }
                      disabled={
                        isLoadingWhatsAppTemplates ||
                        whatsappTemplates.length === 0
                      }
                      className="w-full px-3 py-2 bg-slate-50 border border-slate-200 rounded-xl text-xs font-semibold text-slate-800 focus:outline-none focus:border-cyan-500 cursor-pointer disabled:opacity-60"
                    >
                      <option value="">
                        {isLoadingWhatsAppTemplates
                          ? "Loading approved templates..."
                          : "Select an approved template"}
                      </option>
                      {whatsappTemplates.map((template) => (
                        <option
                          key={`${template.name}:${template.language}`}
                          value={template.name}
                        >
                          {template.name} ({template.language})
                        </option>
                      ))}
                    </select>
                    {whatsappTemplateError && (
                      <p className="mt-1 text-[11px] text-rose-600" role="alert">
                        {whatsappTemplateError}
                      </p>
                    )}
                  </div>

                  {selectedWhatsAppTemplate && (
                    <>
                      {selectedWhatsAppTemplate.components?.some(
                        (component) => component.type?.toUpperCase() === "BODY",
                      ) && (
                        <div className="rounded-xl border border-emerald-100 bg-emerald-50/60 p-3">
                          <p className="mb-1 text-[10px] font-bold uppercase text-emerald-800">
                            Template preview
                          </p>
                          <p className="whitespace-pre-wrap text-xs text-slate-700">
                            {selectedWhatsAppTemplate.components
                              .filter(
                                (component) =>
                                  component.type?.toUpperCase() === "BODY",
                              )
                              .map((component) => component.text)
                              .filter(Boolean)
                              .join("\n")}
                          </p>
                        </div>
                      )}

                      {whatsappTemplateTextFields.length > 0 ? (
                        <div className="space-y-2">
                          <p className="text-[10px] font-bold uppercase text-slate-600">
                            Fill template parameters
                          </p>
                          {whatsappTemplateTextFields.map((field) => (
                            <label
                              key={field.key}
                              className="block text-[11px] font-semibold text-slate-700"
                            >
                              {field.format === "text"
                                ? `${field.componentType} parameter ${field.parameterIndex + 1}`
                                : `Header ${field.format} URL`}
                              <input
                                type={
                                  field.format === "text" ? "text" : "url"
                                }
                                value={whatsappComponentValues[field.key] || ""}
                                onChange={(event) =>
                                  setWhatsappComponentValues((current) => ({
                                    ...current,
                                    [field.key]: event.target.value,
                                  }))
                                }
                                placeholder={
                                  field.format === "text"
                                    ? `Value for {{${field.parameterIndex + 1}}}`
                                    : `https://.../${field.format}`
                                }
                                className="mt-1 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-semibold text-slate-800 focus:border-cyan-500 focus:outline-none"
                              />
                            </label>
                          ))}
                        </div>
                      ) : (
                        <p className="text-[11px] text-slate-500">
                          This template does not require any parameters.
                        </p>
                      )}
                      {selectedWhatsAppTemplate.components?.some(
                        (component) =>
                          component.type?.toUpperCase() === "HEADER" &&
                          component.format?.toUpperCase() === "VIDEO",
                      ) && (
                        <p className="text-[11px] text-slate-600">
                          Add a public HTTPS video URL above. The template's
                          sample video is only a preview; it is not sent to
                          recipients automatically.
                        </p>
                      )}
                    </>
                  )}

                  <WhatsAppMediaGallery
                    onSelectMedia={setSelectedWhatsAppMedia}
                  />

                  {whatsappSendResults.length > 0 && (
                    <section
                      className="space-y-2 border-t border-slate-100 pt-3"
                      aria-live="polite"
                    >
                      <div className="flex items-center justify-between gap-2">
                        <h4 className="text-[11px] font-bold uppercase text-slate-700">
                          Send results
                        </h4>
                        <button
                          type="button"
                          onClick={() =>
                            refreshWhatsAppDeliveryStatus(whatsappSendResults)
                          }
                          disabled={isRefreshingWhatsAppStatus}
                          className="inline-flex items-center gap-1 text-[10px] font-semibold text-cyan-700 hover:text-cyan-800 disabled:opacity-50"
                        >
                          <RotateCcw
                            className={`h-3 w-3 ${
                              isRefreshingWhatsAppStatus ? "animate-spin" : ""
                            }`}
                          />
                          Refresh delivery status
                        </button>
                      </div>
                      {whatsappHistoryError && (
                        <p className="text-[11px] text-rose-600" role="alert">
                          {whatsappHistoryError}
                        </p>
                      )}
                      <ul className="space-y-2">
                        {whatsappSendResults.map((result, index) => (
                          <li
                            key={`${result.to || result.name}-${index}`}
                            className="rounded-lg border border-slate-200 bg-slate-50 p-2.5 text-[11px]"
                          >
                            <p className="font-semibold text-slate-800">
                              {result.name}: {result.to || "Invalid phone"}
                            </p>
                            <p
                              className={
                                result.status === "accepted"
                                  ? "text-emerald-700"
                                  : result.status === "failed"
                                    ? "text-rose-700"
                                    : "text-slate-600"
                              }
                            >
                              {result.statusText}
                            </p>
                            {result.deliveryStatus && (
                              <p className="mt-1 text-slate-600">
                                Delivery status: {result.deliveryStatus}
                              </p>
                            )}
                            {result.deliveryErrors &&
                              (!Array.isArray(result.deliveryErrors) ||
                                result.deliveryErrors.length > 0) &&
                              (typeof result.deliveryErrors === "string"
                                ? result.deliveryErrors
                                : JSON.stringify(result.deliveryErrors)) && (
                                <p className="mt-1 text-rose-700">
                                  Delivery errors:{" "}
                                  {typeof result.deliveryErrors === "string"
                                    ? result.deliveryErrors
                                    : JSON.stringify(result.deliveryErrors)}
                                </p>
                              )}
                          </li>
                        ))}
                      </ul>
                    </section>
                  )}
                </div>
              )}

              {outreachChannel === "email" && <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase font-mono flex items-center gap-1">
                    <ImageIcon className="w-3.5 h-3.5 text-cyan-600" />
                    <span>Upload Banner Photo (From Your PC)</span>
                  </label>
                  {bannerFile && (
                    <button
                      type="button"
                      onClick={handleRemovePhoto}
                      className="text-[10px] text-rose-600 hover:underline flex items-center gap-1 font-semibold cursor-pointer"
                    >
                      <Trash2 className="w-3 h-3" />
                      <span>Remove</span>
                    </button>
                  )}
                </div>

                {!bannerPreview ? (
                  <div
                    onClick={() =>
                      fileInputRef.current && fileInputRef.current.click()
                    }
                    className="border-2 border-dashed border-slate-200 hover:border-cyan-500 bg-slate-50 hover:bg-cyan-50/30 rounded-2xl p-4 text-center cursor-pointer transition flex flex-col items-center justify-center gap-1.5"
                  >
                    <Upload className="w-5 h-5 text-slate-400" />
                    <p className="text-xs font-semibold text-slate-700">
                      Click to select photo from your computer
                    </p>
                    <p className="text-[10px] text-slate-400 font-mono">
                      PNG, JPG, JPEG up to 5MB
                    </p>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handlePhotoSelect}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>
                ) : (
                  <div className="relative rounded-2xl overflow-hidden border border-slate-200 group">
                    <img
                      src={bannerPreview}
                      alt="Banner Preview"
                      className="w-full max-h-32 object-cover"
                    />
                    <div className="absolute inset-0 bg-black/40 opacity-0 group-hover:opacity-100 transition flex items-center justify-center gap-2">
                      <button
                        type="button"
                        onClick={() =>
                          fileInputRef.current && fileInputRef.current.click()
                        }
                        className="px-2.5 py-1 rounded-lg bg-white/90 text-slate-800 text-xs font-bold"
                      >
                        Change Photo
                      </button>
                      <button
                        type="button"
                        onClick={handleRemovePhoto}
                        className="px-2.5 py-1 rounded-lg bg-rose-600 text-white text-xs font-bold"
                      >
                        Remove
                      </button>
                    </div>
                    <input
                      type="file"
                      ref={fileInputRef}
                      onChange={handlePhotoSelect}
                      accept="image/*"
                      className="hidden"
                    />
                  </div>
                )}
              </div>}

              {outreachChannel === "email" && <div>
                <div className="flex items-center justify-between mb-1">
                  <label className="text-[11px] font-bold text-slate-700 uppercase font-mono">
                    AI Personalized Message Pitch
                  </label>
                  <button
                    type="button"
                    onClick={() => handleGenerateGeminiPitch(activeModalLead)}
                    disabled={isGeneratingAI}
                    className="text-[11px] text-cyan-600 hover:text-cyan-700 font-bold flex items-center gap-1 transition cursor-pointer disabled:opacity-50"
                  >
                    {isGeneratingAI ? (
                      <Loader2 className="w-3 h-3 animate-spin" />
                    ) : (
                      <Sparkles className="w-3 h-3" />
                    )}
                    <span>Regenerate with Gemini AI</span>
                  </button>
                </div>

                <textarea
                  rows={3}
                  value={pitchText}
                  onChange={(e) => setPitchText(e.target.value)}
                  className="w-full p-2.5 bg-slate-50 border border-slate-200 rounded-xl text-xs text-slate-800 focus:outline-none focus:border-cyan-500 font-sans leading-relaxed resize-none"
                />
              </div>}
            </div>

            <div className="flex items-center gap-2 pt-2 border-t border-slate-100">
              <button
                onClick={() => {
                  setActiveModalLead(null);
                  setShowBulkModal(false);
                  setIsManualMode(false);
                  handleRemovePhoto();
                }}
                className="w-1/3 py-2.5 rounded-xl border border-slate-200 text-xs font-semibold text-slate-600 hover:bg-slate-100 transition cursor-pointer"
              >
                Cancel
              </button>
              <button
                onClick={
                  showBulkModal
                    ? handleSendBulkOutreach
                    : handleSendSingleOutreach
                }
                disabled={
                  isSendingOutreach ||
                  (outreachChannel === "whatsapp" &&
                    (isLoadingWhatsAppTemplates || !selectedWhatsAppTemplate))
                }
                className="w-2/3 py-2.5 rounded-xl bg-gradient-to-r from-emerald-600 to-teal-600 hover:from-emerald-500 hover:to-teal-500 text-white text-xs font-bold shadow-md flex items-center justify-center gap-2 transition cursor-pointer disabled:opacity-75"
              >
                {isSendingOutreach ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Send className="w-3.5 h-3.5" />
                )}
                <span>
                  {isManualMode
                    ? `Blast to ${validManualCount} Manual Recipients`
                    : showBulkModal
                      ? `Blast to ${filteredLeads.length} Discovered Leads`
                      : "Send Direct Message"}
                </span>
              </button>
            </div>
          </div>
        </div>
      )}

      {blastResult && (
        <div
          className="fixed inset-0 z-[60] flex items-center justify-center bg-slate-900/50 p-4 backdrop-blur-xs"
          role="presentation"
        >
          <section
            role="dialog"
            aria-modal="true"
            aria-labelledby="blast-result-title"
            className="w-full max-w-sm rounded-3xl border border-slate-200 bg-white p-6 text-center shadow-2xl"
          >
            <div
              className={`mx-auto mb-4 flex h-14 w-14 items-center justify-center rounded-full ${
                blastResult.failedCount === 0
                  ? "bg-emerald-100 text-emerald-600"
                  : "bg-amber-100 text-amber-600"
              }`}
            >
              {blastResult.failedCount === 0 ? (
                <CheckCircle2 className="h-7 w-7" />
              ) : (
                <AlertCircle className="h-7 w-7" />
              )}
            </div>
            <h2
              id="blast-result-title"
              className="text-lg font-extrabold text-slate-900"
            >
              {blastResult.successCount === 0
                ? "Blast failed"
                : blastResult.failedCount === 0
                  ? "Blast successful"
                  : "Blast partially successful"}
            </h2>
            <p className="mt-2 text-sm font-semibold text-slate-700">
              {blastResult.channel === "email"
                ? "Emails accepted by SMTP"
                : "WhatsApp messages accepted by Meta"}
            </p>
            <p className="mt-1 text-3xl font-extrabold text-slate-900">
              {blastResult.successCount}
              <span className="text-base font-semibold text-slate-400">
                {" "}
                / {blastResult.totalCount}
              </span>
            </p>
            {blastResult.failedCount > 0 && (
              <p className="mt-1 text-xs text-rose-600">
                {blastResult.failedCount} not accepted
              </p>
            )}
            <p className="mt-3 text-xs leading-relaxed text-slate-500">
              {blastResult.channel === "email"
                ? "SMTP acceptance does not confirm delivery to the recipient's inbox."
                : "Meta acceptance confirms the request, but delivery confirmation may follow."}
            </p>
            <button
              type="button"
              onClick={() => setBlastResult(null)}
              className="mt-5 w-full rounded-xl bg-slate-900 px-4 py-2.5 text-sm font-bold text-white transition hover:bg-slate-700"
            >
              Done
            </button>
          </section>
        </div>
      )}
    </div>
  );
}
