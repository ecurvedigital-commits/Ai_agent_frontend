import { useEffect, useRef, useState } from "react";
import { Check, Loader2, Trash2, Upload } from "lucide-react";

const CLOUDINARY_UPLOAD_URL =
  "https://api.cloudinary.com/v1_1/jublnd7c/auto/upload";
const UPLOAD_PRESET = "whatsapp_videos";
const GALLERY_STORAGE_KEY = "my_whatsapp_gallery";
const ACCEPTED_EXTENSIONS = new Set(["mp4", "jpg", "jpeg", "png"]);

const getMediaType = (file) => {
  const extension = file.name.split(".").pop()?.toLowerCase();
  if (!ACCEPTED_EXTENSIONS.has(extension)) return "";
  if (extension === "mp4") return "video";
  return "image";
};

const readStoredGallery = () => {
  try {
    const saved = localStorage.getItem(GALLERY_STORAGE_KEY);
    if (!saved) return { items: [], error: "" };

    const parsed = JSON.parse(saved);
    if (!Array.isArray(parsed)) {
      return { items: [], error: "Saved media library data is invalid." };
    }

    return {
      items: parsed.filter(
        (item) =>
          item &&
          typeof item.id === "string" &&
          typeof item.url === "string" &&
          ["image", "video"].includes(item.type),
      ),
      error: "",
    };
  } catch (error) {
    console.error("Unable to read saved WhatsApp media:", error);
    return { items: [], error: "Unable to read saved media library." };
  }
};

const getUploadError = (data) =>
  data?.error?.message || data?.message || "Cloudinary upload failed.";

export default function WhatsAppMediaGallery({ onSelectMedia }) {
  const [storedGallery] = useState(readStoredGallery);
  const [mediaList, setMediaList] = useState(storedGallery.items);
  const [selectedMedia, setSelectedMedia] = useState(
    storedGallery.items[0] || null,
  );
  const [isUploading, setIsUploading] = useState(false);
  const [errorMessage, setErrorMessage] = useState(storedGallery.error);
  const fileInputRef = useRef(null);

  useEffect(() => {
    onSelectMedia?.(selectedMedia);
  }, [onSelectMedia, selectedMedia]);

  const persistGallery = (items) => {
    try {
      localStorage.setItem(GALLERY_STORAGE_KEY, JSON.stringify(items));
      setErrorMessage("");
      return true;
    } catch (error) {
      console.error("Unable to save WhatsApp media library:", error);
      setErrorMessage(
        "Media uploaded, but could not be saved in this browser's local storage.",
      );
      return false;
    }
  };

  const handleUpload = async (event) => {
    const file = event.target.files?.[0];
    event.target.value = "";
    if (!file) return;

    const mediaType = getMediaType(file);
    if (!mediaType) {
      setErrorMessage("Choose an MP4 video or a JPG/PNG image.");
      return;
    }

    setIsUploading(true);
    setErrorMessage("");
    const formData = new FormData();
    formData.append("file", file);
    formData.append("upload_preset", UPLOAD_PRESET);

    try {
      const response = await fetch(CLOUDINARY_UPLOAD_URL, {
        method: "POST",
        body: formData,
      });
      const data = await response.json();

      if (!response.ok || !data.secure_url) {
        throw new Error(getUploadError(data));
      }

      const item = {
        id:
          data.asset_id ||
          (data.public_id
            ? `${data.public_id}-${data.version || "latest"}`
            : data.secure_url),
        url: data.secure_url,
        type: mediaType,
        name: file.name,
      };
      const updatedList = [item, ...mediaList];
      setMediaList(updatedList);
      setSelectedMedia(item);
      persistGallery(updatedList);
    } catch (error) {
      console.error("Cloudinary upload failed:", error);
      setErrorMessage(error.message || "Cloudinary upload failed.");
    } finally {
      setIsUploading(false);
    }
  };

  const handleSelect = (item) => {
    setSelectedMedia(item);
  };

  const handleDelete = (item, event) => {
    event.stopPropagation();
    const updatedList = mediaList.filter((media) => media.id !== item.id);
    setMediaList(updatedList);
    persistGallery(updatedList);

    if (selectedMedia?.id === item.id) {
      setSelectedMedia(updatedList[0] || null);
    }
  };

  return (
    <section className="space-y-3 rounded-xl border border-slate-200 bg-white p-3">
      <div>
        <h4 className="text-[11px] font-bold uppercase text-slate-700">
          WhatsApp Media Library
        </h4>
        <p className="mt-1 text-[11px] text-slate-500">
          Upload MP4, JPG, or PNG files to Cloudinary. Media is saved in this
          browser and is attached only when your template has a matching image
          or video header.
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        <input
          ref={fileInputRef}
          type="file"
          accept=".mp4,.jpg,.jpeg,.png,video/mp4,image/jpeg,image/png"
          onChange={handleUpload}
          className="hidden"
          disabled={isUploading}
        />
        <button
          type="button"
          onClick={() => fileInputRef.current?.click()}
          disabled={isUploading}
          className="inline-flex items-center gap-2 rounded-lg bg-emerald-600 px-3 py-2 text-xs font-bold text-white transition hover:bg-emerald-700 disabled:opacity-60"
        >
          {isUploading ? (
            <Loader2 className="h-4 w-4 animate-spin" />
          ) : (
            <Upload className="h-4 w-4" />
          )}
          {isUploading ? "Uploading to Cloudinary..." : "Upload media"}
        </button>
        {selectedMedia && (
          <span className="text-[11px] text-emerald-700">
            Selected: {selectedMedia.name}
          </span>
        )}
      </div>

      {errorMessage && (
        <p className="text-[11px] text-rose-600" role="alert">
          {errorMessage}
        </p>
      )}

      {mediaList.length > 0 ? (
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {mediaList.map((item) => {
            const isSelected = selectedMedia?.id === item.id;
            return (
              <article
                key={item.id}
                className={`relative min-w-0 overflow-hidden rounded-xl border-2 transition ${
                  isSelected
                    ? "border-emerald-500 bg-emerald-50 ring-2 ring-emerald-100"
                    : "border-slate-200 bg-white hover:border-slate-300"
                }`}
              >
                <button
                  type="button"
                  onClick={() => handleSelect(item)}
                  aria-pressed={isSelected}
                  className="block w-full text-left"
                >
                  <div className="flex h-24 items-center justify-center bg-slate-900">
                    {item.type === "video" ? (
                      <video
                        src={item.url}
                        className="h-full w-full object-cover"
                        muted
                        preload="metadata"
                        aria-label={item.name}
                      />
                    ) : (
                      <img
                        src={item.url}
                        alt={item.name}
                        className="h-full w-full object-cover"
                        loading="lazy"
                      />
                    )}
                  </div>
                  <div className="flex items-center justify-between gap-1 p-2 pr-9">
                    <div className="min-w-0">
                      <span
                        className={`rounded px-1.5 py-0.5 text-[9px] font-extrabold text-white ${
                          item.type === "video"
                            ? "bg-rose-500"
                            : "bg-emerald-600"
                        }`}
                      >
                        {item.type.toUpperCase()}
                      </span>
                      <p className="mt-1 truncate text-[10px] font-medium text-slate-700">
                        {item.name}
                      </p>
                    </div>
                    {isSelected && (
                      <span className="absolute left-2 top-2 flex h-5 w-5 items-center justify-center rounded-full bg-emerald-500 text-white">
                        <Check className="h-3 w-3" />
                      </span>
                    )}
                  </div>
                </button>
                <button
                  type="button"
                  aria-label={`Delete ${item.name}`}
                  onClick={(event) => handleDelete(item, event)}
                  className="absolute right-2 top-2 flex h-6 w-6 items-center justify-center rounded-full bg-slate-700 text-white hover:bg-rose-600"
                >
                  <Trash2 className="h-3 w-3" />
                </button>
              </article>
            );
          })}
        </div>
      ) : (
        <p className="rounded-lg bg-slate-50 p-3 text-center text-[11px] text-slate-500">
          No media uploaded yet.
        </p>
      )}
    </section>
  );
}
