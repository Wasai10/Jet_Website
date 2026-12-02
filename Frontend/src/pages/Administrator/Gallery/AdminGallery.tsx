import { useEffect, useMemo, useRef, useState } from "react";
import { motion } from "framer-motion";
import {
  Search,
  RefreshCw,
  Upload,
  ChevronDown,
  ChevronUp,
  Check,
  RotateCcw,
} from "lucide-react";
import {
  galleryService,
  MAIN_CATEGORIES,
  type Photo,
  type UpdatePhotoPayload,
} from "@/api/gallery.service";
import {
  MINISTRY_CATEGORIES,
  getCategoryConfig,
  type MainCategory,
} from "@/constants/ministryCategories";
import jetSwal from "@/lib/swal";
import PhotoGrid from "./components/PhotoGrid";
import PhotoModal, { type UploadItem } from "./components/PhotoModal";

type ModalTarget = Photo | "new" | null;

export default function AdminGallery() {
  const [photos, setPhotos] = useState<Photo[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");
  const [search, setSearch] = useState("");
  const [selectedMain, setSelectedMain] = useState<MainCategory | null>(null);
  const [selectedSub, setSelectedSub] = useState<string | null>(null);
  const [openMenu, setOpenMenu] = useState<MainCategory | null>(null);
  const [modalTarget, setModalTarget] = useState<ModalTarget>(null);

  const menusRef = useRef<HTMLDivElement>(null);
  const triggerRefs = useRef<Record<string, HTMLButtonElement | null>>({});

  const fetchPhotos = async () => {
    setLoading(true);
    setError("");
    try {
      setPhotos(await galleryService.getAll());
    } catch (err) {
      setError(err instanceof Error ? err.message : "Failed to load gallery.");
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchPhotos();
  }, []);

  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (e: MouseEvent) => {
      if (menusRef.current && !menusRef.current.contains(e.target as Node)) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        const closing = openMenu;
        setOpenMenu(null);
        triggerRefs.current[closing]?.focus();
      }
    };

    document.addEventListener("mousedown", handlePointerDown);
    document.addEventListener("keydown", handleKeyDown);
    return () => {
      document.removeEventListener("mousedown", handlePointerDown);
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [openMenu]);

  const handleToggleMenu = (mainLabel: MainCategory) => {
    setOpenMenu((prev) => (prev === mainLabel ? null : mainLabel));
  };

  const handleSelectCategory = (mainLabel: MainCategory, subLabel: string | null) => {
    setSelectedMain(mainLabel);
    setSelectedSub(subLabel);
    setOpenMenu(null);
  };

  const handleResetFilters = () => {
    setSelectedMain(null);
    setSelectedSub(null);
    setSearch("");
    setOpenMenu(null);
  };

  const handleUpload = async (items: UploadItem[]) => {
    for (const { file, metadata } of items) {
      await galleryService.upload(file, metadata);
    }
    setModalTarget(null);
    await fetchPhotos();
    jetSwal.fire({
      icon: "success",
      title: items.length > 1 ? `${items.length} Photos Uploaded!` : "Photo Uploaded!",
      text:
        items.length > 1
          ? `${items.length} images have been added to the gallery.`
          : "The image has been added to the gallery.",
      timer: 2200,
      showConfirmButton: false,
    });
  };

  const handleUpdate = async (id: string, payload: UpdatePhotoPayload) => {
    await galleryService.update(id, payload);
    setModalTarget(null);
    await fetchPhotos();
    jetSwal.fire({
      icon: "success",
      title: "Photo Updated!",
      timer: 2200,
      showConfirmButton: false,
    });
  };

  const handleDelete = async (photo: Photo) => {
    const result = await jetSwal.fire({
      title: "Delete Photo?",
      html: `Are you sure you want to remove <strong>${photo.title}</strong>?<br/><span style="font-size:0.8125rem;opacity:0.45;display:block;margin-top:4px">This permanently removes it from Cloudinary too.</span>`,
      icon: "warning",
      showCancelButton: true,
      confirmButtonText: "Delete",
      cancelButtonText: "Cancel",
      customClass: {
        popup: "jet-swal-popup",
        title: "jet-swal-title",
        htmlContainer: "jet-swal-content",
        confirmButton: "jet-swal-confirm jet-swal-danger",
        cancelButton: "jet-swal-cancel",
      },
    });

    if (!result.isConfirmed) return;

    jetSwal.fire({
      title: "Deleting photo…",
      allowOutsideClick: false,
      showConfirmButton: false,
      customClass: { popup: "jet-swal-popup", title: "jet-swal-title" },
      didOpen: () => jetSwal.showLoading(),
    });

    try {
      await galleryService.remove(photo.id);
      setPhotos((prev) => prev.filter((p) => p.id !== photo.id));
      jetSwal.fire({
        icon: "success",
        title: "Deleted!",
        text: `"${photo.title}" has been removed.`,
        timer: 2200,
        showConfirmButton: false,
      });
    } catch (err) {
      jetSwal.fire({
        icon: "error",
        title: "Failed to Delete",
        text: err instanceof Error ? err.message : "Something went wrong.",
      });
    }
  };

  const filtered = useMemo(() => {
    const q = search.trim().toLowerCase();
    return photos.filter((p) => {
      if (selectedMain) {
        if ((p.category || "").trim().toLowerCase() !== selectedMain.toLowerCase()) return false;
        if (
          selectedSub &&
          (p.subcategory || "").trim().toLowerCase() !== selectedSub.toLowerCase()
        ) {
          return false;
        }
      }

      if (q) {
        const hit =
          p.title.toLowerCase().includes(q) ||
          p.alt.toLowerCase().includes(q) ||
          p.category.toLowerCase().includes(q) ||
          (p.subcategory ? p.subcategory.toLowerCase().includes(q) : false);
        if (!hit) return false;
      }

      return true;
    });
  }, [photos, selectedMain, selectedSub, search]);

  const activeCategoryConfig = getCategoryConfig(selectedMain);
  const hasActiveFilter = selectedMain !== null || !!search.trim();

  const breadcrumbParts: string[] = [];
  if (selectedMain && activeCategoryConfig) {
    breadcrumbParts.push(selectedMain);
    breadcrumbParts.push(selectedSub ?? activeCategoryConfig.allLabel);
  } else {
    breadcrumbParts.push("All photos");
  }

  const editPhoto = modalTarget === "new" || modalTarget === null ? null : modalTarget;

  return (
    <div className="space-y-5">
      {/* Toolbar */}
      <motion.div
        initial={{ opacity: 0, y: 12 }}
        animate={{ opacity: 1, y: 0 }}
        className="flex flex-col sm:flex-row sm:items-center justify-between gap-4"
      >
        <div>
          <h2 className="text-xl font-bold text-foreground">Gallery</h2>
          <p className="text-muted-foreground text-sm mt-0.5">
            {photos.length} {photos.length === 1 ? "photo" : "photos"}
          </p>
        </div>

        <div className="flex items-center gap-3 flex-wrap">
          {/* Search */}
          <div className="flex items-center gap-2 bg-card border border-border rounded-xl px-3 py-2.5 w-full sm:w-56">
            <Search className="w-4 h-4 text-muted-foreground/60 shrink-0" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search photos…"
              className="bg-transparent text-sm text-foreground placeholder-muted-foreground/40 outline-none w-full"
            />
          </div>

          {/* Refresh */}
          <button
            type="button"
            onClick={fetchPhotos}
            title="Refresh"
            className="w-10 h-10 rounded-xl bg-card border border-border flex items-center justify-center text-muted-foreground hover:text-foreground hover:bg-muted/50 transition-all cursor-pointer"
          >
            <RefreshCw className={`w-4 h-4 ${loading ? "animate-spin" : ""}`} />
          </button>

          {/* Upload */}
          <button
            type="button"
            onClick={() => setModalTarget("new")}
            className="flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#0096FF] hover:bg-[#0080ee] text-white text-sm font-semibold transition-all shadow-[0_0_16px_rgba(0,150,255,0.25)] cursor-pointer"
          >
            <Upload className="w-4 h-4" />
            <span>Upload Photo</span>
          </button>
        </div>
      </motion.div>

      {/* Two-Button Category Dropdowns (Mirrors Events & Public Gallery) */}
      <div className="bg-card border border-border rounded-2xl p-3.5 space-y-3">
        <div
          ref={menusRef}
          className="grid grid-cols-2 md:flex md:items-center gap-2.5 sm:gap-3"
        >
          {MINISTRY_CATEGORIES.map((cat, idx) => {
            const isOpen = openMenu === cat.label;
            const ownsSelection = selectedMain === cat.label;
            const buttonLabel =
              ownsSelection && selectedSub ? `${cat.label} · ${selectedSub}` : cat.label;

            return (
              <div key={cat.id} className="relative min-w-0">
                <button
                  ref={(el) => {
                    triggerRefs.current[cat.label] = el;
                  }}
                  type="button"
                  onClick={() => handleToggleMenu(cat.label)}
                  aria-expanded={isOpen}
                  aria-haspopup="listbox"
                  className={`w-full md:w-auto min-h-[44px] px-3.5 sm:px-5 py-2.5 rounded-xl text-xs sm:text-sm font-bold tracking-wide flex items-center justify-between md:justify-center gap-2 border transition-colors cursor-pointer ${
                    ownsSelection
                      ? "bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20"
                      : isOpen
                        ? "bg-background text-foreground border-primary ring-2 ring-primary/20"
                        : "bg-background/60 border-border text-foreground hover:bg-muted/60"
                  }`}
                >
                  <span className="truncate">{buttonLabel}</span>
                  {isOpen ? (
                    <ChevronUp className="w-4 h-4 shrink-0" aria-hidden="true" />
                  ) : (
                    <ChevronDown className="w-4 h-4 shrink-0" aria-hidden="true" />
                  )}
                </button>

                {isOpen && (
                  <div
                    role="listbox"
                    aria-label={`${cat.label} subcategories`}
                    className={`absolute top-full mt-2 z-50 min-w-full w-[min(272px,calc(100vw-2rem))] md:w-[272px] max-h-[60vh] overflow-y-auto rounded-xl bg-card border border-border shadow-2xl py-1.5 animate-in fade-in duration-150 ${
                      idx === 0 ? "left-0" : "right-0 md:left-0 md:right-auto"
                    }`}
                  >
                    <button
                      type="button"
                      role="option"
                      aria-selected={ownsSelection && selectedSub === null}
                      onClick={() => handleSelectCategory(cat.label, null)}
                      className={`w-full min-h-[44px] px-4 py-2.5 text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                        ownsSelection && selectedSub === null
                          ? "bg-primary text-primary-foreground font-semibold"
                          : "text-foreground hover:bg-muted/60"
                      }`}
                    >
                      <span>{cat.allLabel}</span>
                      {ownsSelection && selectedSub === null && (
                        <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                      )}
                    </button>

                    <div className="my-1 border-b border-border/60" role="separator" />

                    {cat.subcategories.map((sub) => {
                      const isSelected = ownsSelection && selectedSub === sub;
                      return (
                        <button
                          key={sub}
                          type="button"
                          role="option"
                          aria-selected={isSelected}
                          onClick={() => handleSelectCategory(cat.label, sub)}
                          className={`w-full min-h-[44px] px-4 py-2.5 text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            isSelected
                              ? "bg-primary text-primary-foreground font-semibold"
                              : "text-foreground hover:bg-muted/60"
                          }`}
                        >
                          <span className="truncate">{sub}</span>
                          {isSelected && (
                            <Check className="w-4 h-4 shrink-0" aria-hidden="true" />
                          )}
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            );
          })}
        </div>

        {/* Active Selection Summary Line */}
        <div className="flex items-center justify-between gap-3 text-xs text-muted-foreground pt-0.5">
          <div className="flex items-center gap-3 min-w-0">
            <p className="truncate">
              <span className="font-semibold text-foreground/80">Showing:</span>{" "}
              <span>{breadcrumbParts.join(" > ")}</span>
            </p>
            {hasActiveFilter && (
              <button
                type="button"
                onClick={handleResetFilters}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-primary hover:underline shrink-0 cursor-pointer"
              >
                <RotateCcw className="w-3 h-3" />
                <span>Reset</span>
              </button>
            )}
          </div>
          {!loading && (
            <span className="text-[11px] text-muted-foreground/80 shrink-0">
              {filtered.length} {filtered.length === 1 ? "photo" : "photos"}
            </span>
          )}
        </div>
      </div>

      {error && (
        <div className="rounded-2xl border border-destructive/20 bg-destructive/10 px-4 py-3 text-destructive text-sm flex items-center justify-between gap-3">
          <span>{error}</span>
          <button
            type="button"
            onClick={fetchPhotos}
            className="text-xs font-semibold underline cursor-pointer shrink-0"
          >
            Retry
          </button>
        </div>
      )}

      {/* Grid card */}
      <motion.div
        initial={{ opacity: 0, y: 16 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ delay: 0.1 }}
        className="bg-card backdrop-blur-xl border border-border rounded-2xl overflow-hidden min-h-[200px]"
      >
        {loading ? (
          <div className="flex flex-col items-center justify-center py-24 gap-4">
            <div className="relative w-12 h-12">
              <div className="absolute inset-0 border-2 border-[#0096FF]/15 rounded-full" />
              <div className="absolute inset-0 border-2 border-transparent border-t-[#0096FF] rounded-full animate-spin" />
            </div>
            <p className="text-muted-foreground/60 text-sm">Loading gallery…</p>
          </div>
        ) : (
          <PhotoGrid
            photos={filtered}
            onEdit={(p) => setModalTarget(p)}
            onDelete={handleDelete}
          />
        )}

        {!loading && filtered.length > 0 && (
          <div className="px-4 py-3 border-t border-border">
            <p className="text-muted-foreground/60 text-xs">
              Showing {filtered.length} of {photos.length} photos
            </p>
          </div>
        )}
      </motion.div>

      {/* Upload / Edit modal */}
      <PhotoModal
        open={modalTarget !== null}
        photo={editPhoto}
        categories={MAIN_CATEGORIES}
        defaultCategory={selectedMain ?? undefined}
        defaultSubcategory={selectedSub ?? undefined}
        onClose={() => setModalTarget(null)}
        onUpload={handleUpload}
        onUpdate={handleUpdate}
      />
    </div>
  );
}
