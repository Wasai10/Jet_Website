import { useState, useEffect, useMemo, useRef, useCallback } from 'react';
import { useSearchParams } from 'react-router-dom';
import {
  X, ZoomIn, ChevronLeft, ChevronRight, ImageOff, Images,
  Search, ChevronDown, ChevronUp, Check, LayoutGrid, Square, ArrowLeft, ArrowRight
} from 'lucide-react';
import { motion, AnimatePresence } from 'framer-motion';
import { galleryService } from '@/api/gallery.service';
import { MINISTRY_CATEGORIES, getCategoryConfig } from '@/constants/ministryCategories';
import { buildGalleryAlbums, getCleanPhotoCaption } from '@/lib/galleryAlbums';

// ── Skeletons ─────────────────────────────────────────────────────────────────

function SkeletonAlbums() {
  return (
    <div className="grid sm:grid-cols-2 lg:grid-cols-3 gap-6">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="rounded-2xl overflow-hidden border border-foreground/5 bg-card animate-pulse"
        >
          <div className="aspect-[4/3] bg-foreground/8" />
        </div>
      ))}
    </div>
  );
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ isFiltered, onReset }) {
  return (
    <div className="flex flex-col items-center justify-center py-20 gap-5 text-center">
      <div className="w-14 h-14 rounded-2xl bg-primary/10 flex items-center justify-center">
        <ImageOff className="w-6 h-6 text-primary" />
      </div>
      <div className="space-y-1">
        <p className="text-foreground font-semibold text-base">
          {isFiltered ? 'No photos match this selection yet.' : 'No gallery moments yet.'}
        </p>
        <p className="text-muted-foreground text-sm max-w-xs">
          {isFiltered
            ? 'Try a different category or search term, or view all gallery categories.'
            : 'Beautiful moments are being captured — stay tuned.'}
        </p>
      </div>
      {isFiltered && (
        <button
          type="button"
          onClick={onReset}
          className="inline-flex items-center justify-center px-5 py-2.5 min-h-[44px] rounded-xl bg-primary text-primary-foreground text-xs font-bold hover:bg-primary/90 transition-colors shadow-md shadow-primary/20 cursor-pointer"
        >
          View all categories
        </button>
      )}
    </div>
  );
}

// ── Main Page Component ───────────────────────────────────────────────────────

export default function Gallery() {
  const [searchParams, setSearchParams] = useSearchParams();
  const [photos, setPhotos] = useState([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  // Two-level category state (mirrors Events page, synced with URL params)
  const [selectedMain, setSelectedMain] = useState(() => searchParams.get('category') || null);
  const [selectedSub, setSelectedSub] = useState(() => searchParams.get('subcategory') || null);
  const [openMenu, setOpenMenu] = useState(null);
  const [searchQuery, setSearchQuery] = useState('');
  const [lightboxIndex, setLightboxIndex] = useState(null);
  const [mobileColumns, setMobileColumns] = useState(2);

  const menusRef = useRef(null);
  const triggerRefs = useRef({});
  const touchStartX = useRef(null);
  const touchEndX = useRef(null);

  // Sync if URL query params change (e.g., clicking a category card from Homepage Gallery)
  useEffect(() => {
    const paramCat = searchParams.get('category') || null;
    const paramSub = searchParams.get('subcategory') || null;
    setSelectedMain(paramCat);
    setSelectedSub(paramSub);
  }, [searchParams]);

  const updateSelection = (mainLabel, subLabel) => {
    setSelectedMain(mainLabel);
    setSelectedSub(subLabel);
    setOpenMenu(null);
    setLightboxIndex(null);

    const next = new URLSearchParams();
    if (mainLabel) next.set('category', mainLabel);
    if (subLabel) next.set('subcategory', subLabel);
    setSearchParams(next, { replace: true });
  };

  const load = useCallback(async () => {
    setLoading(true);
    setError('');
    try {
      const data = await galleryService.getAll();
      setPhotos(data);
    } catch (e) {
      setError(e?.message ?? 'Failed to load gallery.');
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  // Close open dropdown on outside click or Escape key
  useEffect(() => {
    if (!openMenu) return;

    const handlePointerDown = (e) => {
      if (menusRef.current && !menusRef.current.contains(e.target)) {
        setOpenMenu(null);
      }
    };

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        const closingMenu = openMenu;
        setOpenMenu(null);
        triggerRefs.current[closingMenu]?.focus();
      }
    };

    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [openMenu]);

  const handleToggleMenu = (mainLabel) => {
    setOpenMenu((prev) => (prev === mainLabel ? null : mainLabel));
  };

  const handleSelectCategory = (mainLabel, subLabel) => {
    updateSelection(mainLabel, subLabel);
  };

  const handleResetAll = () => {
    setSearchQuery('');
    updateSelection(null, null);
  };

  // Filtered photos for current selection
  const filtered = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return photos.filter((photo) => {
      if (selectedMain) {
        const pCat = (photo.category || '').trim().toLowerCase();
        if (pCat !== selectedMain.toLowerCase()) return false;
        if (selectedSub) {
          const pSub = (photo.subcategory || '').trim().toLowerCase();
          if (pSub !== selectedSub.toLowerCase()) return false;
        }
      }

      if (q) {
        const hit =
          (photo.alt || '').toLowerCase().includes(q) ||
          (photo.category || '').toLowerCase().includes(q) ||
          (photo.subcategory || '').toLowerCase().includes(q);
        if (!hit) return false;
      }

      return true;
    });
  }, [photos, selectedMain, selectedSub, searchQuery]);

  // Album mode: show ONE cover photo per category until user selects a subcategory (or searches)
  const isAlbumView = !selectedSub && !searchQuery.trim();
  const albums = useMemo(() => buildGalleryAlbums(filtered), [filtered]);

  // Lightbox handlers
  const openLightbox = (index) => setLightboxIndex(index);
  const closeLightbox = () => setLightboxIndex(null);
  const prevImage = () =>
    setLightboxIndex((i) => (i - 1 + filtered.length) % filtered.length);
  const nextImage = () =>
    setLightboxIndex((i) => (i + 1) % filtered.length);

  // Touch swipe support for mobile lightbox
  const handleTouchStart = (e) => {
    touchStartX.current = e.changedTouches[0].clientX;
  };

  const handleTouchEnd = (e) => {
    touchEndX.current = e.changedTouches[0].clientX;
    if (touchStartX.current === null || touchEndX.current === null) return;
    const diff = touchStartX.current - touchEndX.current;
    if (diff > 45) {
      nextImage();
    } else if (diff < -45) {
      prevImage();
    }
    touchStartX.current = null;
    touchEndX.current = null;
  };

  useEffect(() => {
    const handleKey = (e) => {
      if (lightboxIndex === null) return;
      if (e.key === 'ArrowLeft') prevImage();
      if (e.key === 'ArrowRight') nextImage();
      if (e.key === 'Escape') closeLightbox();
    };
    window.addEventListener('keydown', handleKey);
    return () => window.removeEventListener('keydown', handleKey);
  }, [lightboxIndex, filtered.length]);

  const activeCategoryConfig = getCategoryConfig(selectedMain);
  const isFiltered = selectedMain !== null || !!searchQuery.trim();

  const breadcrumbParts = [];
  if (selectedMain) {
    breadcrumbParts.push(selectedMain);
    breadcrumbParts.push(selectedSub ?? activeCategoryConfig?.allLabel ?? 'All');
  } else {
    breadcrumbParts.push('All categories');
  }
  if (searchQuery.trim()) {
    breadcrumbParts.push(`"${searchQuery.trim()}"`);
  }

  return (
    <div className="min-h-screen bg-background text-foreground overflow-x-clip">
      {/* Header Banner (Mirrors Events Page Centered Header) */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 pt-16 pb-8">
        <motion.div
          initial={{ opacity: 0, y: 16 }}
          animate={{ opacity: 1, y: 0 }}
          className="max-w-2xl mx-auto text-center"
        >
          <span className="text-primary font-bold text-xs uppercase tracking-widest mb-2 block">
            Moments &amp; Memories
          </span>
          <h1 className="text-4xl md:text-5xl font-black tracking-tight leading-tight mb-3">
            Our Gallery
          </h1>
          <p className="text-muted-foreground text-base">
            Explore moments of faith, fellowship, outreach and transformation through the activities and experiences of JET International Ministries.
          </p>
        </motion.div>
      </div>

      {/* Two-Button Category Dropdowns & Search Bar (Mirrors Events Sticky Bar) */}
      <div className="sticky top-[56px] z-20 bg-background/90 backdrop-blur-md border-y border-border">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 py-3.5 space-y-3">
          {/* Controls Row */}
          <div className="flex flex-col md:flex-row md:items-center gap-3">
            {/* Two Separate Category Buttons */}
            <div
              ref={menusRef}
              className="grid grid-cols-2 md:flex md:items-center gap-2.5 sm:gap-3"
            >
              {MINISTRY_CATEGORIES.map((cat, idx) => {
                const isOpen = openMenu === cat.label;
                const ownsSelection = selectedMain === cat.label;
                const buttonLabel =
                  ownsSelection && selectedSub
                    ? `${cat.label} · ${selectedSub}`
                    : cat.label;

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
                          ? 'bg-primary text-primary-foreground border-primary shadow-md shadow-primary/20'
                          : isOpen
                            ? 'bg-card text-foreground border-primary ring-2 ring-primary/20'
                            : 'bg-card border-border text-foreground hover:bg-muted/60'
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
                          idx === 0 ? 'left-0' : 'right-0 md:left-0 md:right-auto'
                        }`}
                      >
                        <button
                          type="button"
                          role="option"
                          aria-selected={ownsSelection && selectedSub === null}
                          onClick={() => handleSelectCategory(cat.label, null)}
                          className={`w-full min-h-[44px] px-4 py-2.5 text-sm text-left flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                            ownsSelection && selectedSub === null
                              ? 'bg-primary text-primary-foreground font-semibold'
                              : 'text-foreground hover:bg-muted/60'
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
                                  ? 'bg-primary text-primary-foreground font-semibold'
                                  : 'text-foreground hover:bg-muted/60'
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

            {/* Search Input & Mobile Column Toggle */}
            <div className="w-full md:w-auto md:ml-auto flex items-center gap-2">
              <div className="relative flex-1 md:w-64">
                <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none" />
                <input
                  type="text"
                  value={searchQuery}
                  onChange={(e) => setSearchQuery(e.target.value)}
                  placeholder="Search categories…"
                  className="w-full min-h-[44px] bg-card border border-border rounded-xl pl-9 pr-8 py-2 text-xs sm:text-sm text-foreground placeholder:text-muted-foreground/50 outline-none focus:border-primary/60 focus:ring-1 focus:ring-primary/40 transition-all"
                />
                {searchQuery && (
                  <button
                    type="button"
                    onClick={() => setSearchQuery('')}
                    className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-foreground p-1 rounded-full cursor-pointer"
                    title="Clear search"
                    aria-label="Clear search"
                  >
                    <X className="w-3.5 h-3.5" />
                  </button>
                )}
              </div>

              {!isAlbumView && (
                <div className="flex sm:hidden items-center bg-card border border-border rounded-xl p-1 shrink-0 min-h-[44px]">
                  <button
                    type="button"
                    onClick={() => setMobileColumns(1)}
                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                      mobileColumns === 1
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                    title="Single Column View"
                    aria-label="Single column view"
                  >
                    <Square className="w-3.5 h-3.5" />
                  </button>
                  <button
                    type="button"
                    onClick={() => setMobileColumns(2)}
                    className={`p-2 rounded-lg transition-colors cursor-pointer ${
                      mobileColumns === 2
                        ? 'bg-primary text-primary-foreground shadow-xs'
                        : 'text-muted-foreground hover:text-foreground'
                    }`}
                    title="Two Column View"
                    aria-label="Two column view"
                  >
                    <LayoutGrid className="w-3.5 h-3.5" />
                  </button>
                </div>
              )}
            </div>
          </div>

          {/* Active Selection Summary Line */}
          <div className="flex items-center justify-between text-xs text-muted-foreground pt-0.5">
            <p className="truncate">
              <span className="font-semibold text-foreground/80">Showing:</span>{' '}
              <span>{breadcrumbParts.join(' > ')}</span>
            </p>
            {!loading && (
              <span className="text-[11px] text-muted-foreground/80 shrink-0 ml-2">
                {isAlbumView
                  ? `${albums.length} ${albums.length === 1 ? 'category' : 'categories'}`
                  : `${filtered.length} ${filtered.length === 1 ? 'photo' : 'photos'}`}
              </span>
            )}
          </div>
        </div>
      </div>

      {/* Gallery Content */}
      <div className="max-w-7xl mx-auto px-4 sm:px-6 py-12">
        {error && (
          <div className="rounded-2xl border border-destructive/20 bg-destructive/10 p-4 text-destructive text-sm mb-6 flex justify-between items-center">
            <span>{error}</span>
            <button onClick={load} className="underline text-xs cursor-pointer">
              Retry
            </button>
          </div>
        )}

        {loading ? (
          <SkeletonAlbums />
        ) : filtered.length === 0 ? (
          <EmptyState isFiltered={isFiltered} onReset={handleResetAll} />
        ) : isAlbumView ? (
          /* ── Category Cover View: One Photo Per Category ── */
          <AnimatePresence mode="wait">
            <motion.div
              key={`albums-${selectedMain ?? 'all'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6"
            >
              {albums.map((album) => (
                <button
                  key={album.key}
                  type="button"
                  onClick={() =>
                    handleSelectCategory(
                      album.mainCategory,
                      album.subcategory ?? album.displayName
                    )
                  }
                  className="group relative rounded-2xl overflow-hidden text-left border border-border hover:border-primary/50 bg-card shadow-md hover:shadow-2xl hover:shadow-primary/15 transition-all duration-300 cursor-pointer active:scale-[0.99] focus:outline-none focus-visible:ring-2 focus-visible:ring-primary"
                >
                  <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                    <img
                      src={album.coverPhoto.url}
                      alt={album.displayName}
                      className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                      loading="lazy"
                    />
                    <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/15" />

                    {/* Top Pills */}
                    <div className="absolute top-3 left-3 right-3 flex items-center justify-between gap-2">
                      <span className="text-[10px] uppercase tracking-wider font-extrabold px-2.5 py-1 rounded-full bg-primary/90 text-white shadow-sm">
                        {album.mainCategory}
                      </span>
                      <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-black/65 text-white backdrop-blur-xs border border-white/15">
                        <Images className="w-3 h-3 text-primary" />
                        {album.count} {album.count === 1 ? 'photo' : 'photos'}
                      </span>
                    </div>

                    {/* Bottom Category Name + Action Cue */}
                    <div className="absolute bottom-0 left-0 right-0 p-5 flex items-end justify-between gap-3">
                      <div className="min-w-0">
                        <h3 className="text-lg sm:text-xl font-black text-white leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                          {album.displayName}
                        </h3>
                        <p className="text-white/75 text-xs font-semibold mt-1 inline-flex items-center gap-1">
                          <span>View gallery</span>
                          <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                        </p>
                      </div>
                    </div>
                  </div>
                </button>
              ))}
            </motion.div>
          </AnimatePresence>
        ) : (
          /* ── Category Photos View: All Photos Under Selected Category ── */
          <div className="space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={handleResetAll}
                className="inline-flex items-center gap-2 min-h-[40px] px-4 py-2 rounded-xl bg-card border border-border text-xs font-bold text-foreground hover:border-primary/50 hover:text-primary transition-colors cursor-pointer"
              >
                <ArrowLeft className="w-3.5 h-3.5" />
                <span>Back to all categories</span>
              </button>

              {selectedSub && (
                <div className="text-right">
                  <h2 className="text-lg sm:text-xl font-black text-foreground leading-tight">
                    {selectedSub}
                  </h2>
                  <p className="text-xs text-muted-foreground">
                    {filtered.length} {filtered.length === 1 ? 'photo' : 'photos'}
                  </p>
                </div>
              )}
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${selectedMain ?? 'all'}-${selectedSub ?? 'all'}-${searchQuery}-${mobileColumns}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className={`${
                  mobileColumns === 1 ? 'columns-1' : 'columns-2'
                } sm:columns-2 lg:columns-3 gap-3 space-y-3 sm:gap-4 sm:space-y-4 lg:gap-5 lg:space-y-5`}
              >
                {filtered.map((photo, index) => {
                  const cleanCaption = getCleanPhotoCaption(photo);
                  return (
                    <div
                      key={photo.id}
                      className="break-inside-avoid relative rounded-xl sm:rounded-2xl overflow-hidden group cursor-pointer border border-foreground/10 hover:border-primary/40 transition-all duration-300 shadow-sm sm:shadow-md hover:shadow-2xl hover:shadow-primary/10 bg-card active:scale-[0.98] touch-manipulation"
                      onClick={() => openLightbox(index)}
                    >
                      {/* Natural aspect ratio so no photo is ever stretched or distorted */}
                      <img
                        src={photo.url}
                        alt={cleanCaption || photo.subcategory || photo.category}
                        className="w-full h-auto block transition-transform duration-500 group-hover:scale-103"
                        loading="lazy"
                      />

                      {/* Clean Category Hover Overlay (never exposes PC filenames) */}
                      <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/15 to-transparent opacity-0 group-hover:opacity-100 transition-opacity duration-300 flex flex-col justify-end p-3 sm:p-5 pointer-events-none">
                        <div className="translate-y-2 group-hover:translate-y-0 transition-transform duration-300">
                          <div className="flex flex-wrap items-center gap-1">
                            <span className="text-[8px] sm:text-[9px] uppercase tracking-wider font-extrabold px-1.5 py-0.5 rounded bg-primary text-white">
                              {photo.category}
                            </span>
                            {photo.subcategory && (
                              <span className="text-[8px] sm:text-[9px] uppercase tracking-wider font-bold px-1.5 py-0.5 rounded bg-white/25 text-white backdrop-blur-xs">
                                {photo.subcategory}
                              </span>
                            )}
                          </div>
                          {cleanCaption && (
                            <p className="text-white/90 text-[11px] sm:text-xs mt-1.5 line-clamp-2">
                              {cleanCaption}
                            </p>
                          )}
                        </div>
                      </div>

                      {/* Top-Left Category Pill */}
                      <div className="absolute top-2 left-2 sm:top-3 sm:left-3 flex items-center gap-1 z-10 pointer-events-none">
                        <span className="text-[8px] sm:text-[9px] uppercase tracking-wider font-bold px-2 py-0.5 sm:px-2.5 sm:py-1 rounded-full bg-black/65 text-white backdrop-blur-xs border border-white/20">
                          {photo.subcategory || photo.category}
                        </span>
                      </div>

                      {/* Zoom indicator on desktop */}
                      <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/50 backdrop-blur-xs border border-white/20 hidden sm:flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 scale-75 group-hover:scale-100">
                        <ZoomIn className="w-3.5 h-3.5 text-white" />
                      </div>
                    </div>
                  );
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        )}
      </div>

      {/* Lightbox Modal with Mobile Touch Swipe */}
      <AnimatePresence>
        {lightboxIndex !== null && filtered[lightboxIndex] && (
          <motion.div
            initial={{ opacity: 0 }}
            animate={{ opacity: 1 }}
            exit={{ opacity: 0 }}
            transition={{ duration: 0.2 }}
            className="fixed inset-0 z-50 bg-black/95 backdrop-blur-md flex items-center justify-center p-2 sm:p-4 touch-none select-none"
            onClick={closeLightbox}
            onTouchStart={handleTouchStart}
            onTouchEnd={handleTouchEnd}
          >
            <button
              className="absolute top-3 right-3 sm:top-5 sm:right-5 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 hover:bg-white/20 border border-white/15 flex items-center justify-center text-white transition-all cursor-pointer z-30 touch-manipulation"
              onClick={closeLightbox}
              aria-label="Close photo preview"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              className="absolute left-2 sm:left-4 md:left-8 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/10 hover:bg-primary/40 border border-white/15 flex items-center justify-center text-white transition-all cursor-pointer z-30 touch-manipulation"
              onClick={(e) => {
                e.stopPropagation();
                prevImage();
              }}
              aria-label="Previous photo"
            >
              <ChevronLeft className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>

            <motion.div
              key={lightboxIndex}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="relative max-w-4xl w-full mx-1 sm:mx-6 md:mx-16 rounded-xl sm:rounded-2xl overflow-hidden border border-white/15 shadow-2xl bg-black"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={filtered[lightboxIndex]?.url}
                alt={filtered[lightboxIndex]?.subcategory || filtered[lightboxIndex]?.category}
                className="w-full max-h-[68vh] sm:max-h-[80vh] object-contain bg-black"
              />

              <div className="bg-gradient-to-t from-black via-black/95 to-transparent px-4 py-3 sm:px-6 sm:py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-1.5 sm:gap-2 border-t border-white/10">
                <div className="min-w-0">
                  <div className="flex items-center gap-1.5 mb-0.5 sm:mb-1">
                    <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-primary font-bold px-1.5 py-0.5 rounded bg-primary/20">
                      {filtered[lightboxIndex]?.category}
                    </span>
                    {filtered[lightboxIndex]?.subcategory && (
                      <span className="text-[9px] sm:text-[10px] uppercase tracking-wider text-white/80 font-semibold px-1.5 py-0.5 rounded bg-white/10">
                        {filtered[lightboxIndex]?.subcategory}
                      </span>
                    )}
                  </div>
                  <h4 className="text-white font-bold text-sm sm:text-base leading-snug truncate">
                    {filtered[lightboxIndex]?.subcategory || filtered[lightboxIndex]?.category}
                  </h4>
                  {getCleanPhotoCaption(filtered[lightboxIndex]) && (
                    <p className="text-white/60 text-[11px] sm:text-xs mt-0.5 line-clamp-1">
                      {getCleanPhotoCaption(filtered[lightboxIndex])}
                    </p>
                  )}
                </div>

                <div className="flex items-center justify-between sm:justify-end gap-3 text-white/40 text-[11px] sm:text-xs font-semibold shrink-0">
                  <span className="sm:hidden text-white/30 text-[10px]">Swipe left/right</span>
                  <span>
                    {lightboxIndex + 1} of {filtered.length}
                  </span>
                </div>
              </div>
            </motion.div>

            <button
              className="absolute right-2 sm:right-4 md:right-8 w-10 h-10 sm:w-12 sm:h-12 rounded-full bg-white/10 hover:bg-primary/40 border border-white/15 flex items-center justify-center text-white transition-all cursor-pointer z-30 touch-manipulation"
              onClick={(e) => {
                e.stopPropagation();
                nextImage();
              }}
              aria-label="Next photo"
            >
              <ChevronRight className="w-5 h-5 sm:w-6 sm:h-6" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
