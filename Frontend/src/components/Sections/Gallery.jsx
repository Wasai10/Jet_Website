import { useState, useEffect, useMemo, useRef } from 'react'
import { Link } from 'react-router-dom'
import {
  X, ZoomIn, ChevronLeft, ChevronRight, Images, ImageOff,
  ArrowRight, ChevronDown, ChevronUp, Check
} from 'lucide-react'
import { motion, AnimatePresence } from 'framer-motion'
import { galleryService } from '@/api/gallery.service'
import { MINISTRY_CATEGORIES, getCategoryConfig } from '@/constants/ministryCategories'
import { buildGalleryAlbums, groupAlbumsByMainCategory, getCleanPhotoCaption } from '@/lib/galleryAlbums'

const PREVIEW_LIMIT = 4

// ── Skeleton ──────────────────────────────────────────────────────────────────

function SkeletonGrid() {
  return (
    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-5">
      {[0, 1, 2].map((i) => (
        <div
          key={i}
          className="rounded-xl sm:rounded-2xl aspect-[4/3] bg-foreground/8 animate-pulse border border-foreground/5"
        />
      ))}
    </div>
  )
}

// ── Empty state ───────────────────────────────────────────────────────────────

function EmptyState({ isFiltered, onReset }) {
  return (
    <motion.div
      initial={{ opacity: 0, y: 20 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.4 }}
      className="flex flex-col items-center justify-center py-16 sm:py-20 gap-4 sm:gap-5 text-center px-4"
    >
      <div className="relative flex items-center justify-center">
        {[56, 88, 120].map((size, i) => (
          <motion.div
            key={size}
            className="absolute rounded-full border border-primary"
            style={{ width: size, height: size, opacity: 0 }}
            animate={{ opacity: [0, 0.14, 0], scale: [0.88, 1.04, 1.04] }}
            transition={{ duration: 2.6, repeat: Infinity, delay: i * 0.55, ease: 'easeOut' }}
          />
        ))}
        <div className="w-14 h-14 sm:w-16 sm:h-16 rounded-2xl bg-primary/10 border border-primary/20 flex items-center justify-center relative z-10">
          <ImageOff className="w-6 h-6 sm:w-7 sm:h-7 text-primary" />
        </div>
      </div>
      <div className="space-y-1.5">
        <p className="text-foreground font-bold text-base sm:text-lg">
          {isFiltered ? 'No photos match this selection yet' : 'No photos yet'}
        </p>
        <p className="text-muted-foreground text-xs sm:text-sm max-w-xs leading-relaxed">
          {isFiltered
            ? 'Try a different category, or view all gallery categories.'
            : 'Beautiful moments are being captured — check back soon.'}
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
    </motion.div>
  )
}

// ── Main section ──────────────────────────────────────────────────────────────

export default function Gallery() {
  const [photos, setPhotos] = useState([])
  const [loading, setLoading] = useState(true)
  const [selectedMain, setSelectedMain] = useState(null)
  const [selectedSub, setSelectedSub] = useState(null)
  const [openMenu, setOpenMenu] = useState(null)
  const [lightboxIndex, setLightboxIndex] = useState(null)

  const menusRef = useRef(null)
  const triggerRefs = useRef({})
  const touchStartX = useRef(null)
  const touchEndX = useRef(null)

  useEffect(() => {
    galleryService
      .getAll()
      .then((data) => setPhotos(data))
      .catch(() => setPhotos([]))
      .finally(() => setLoading(false))
  }, [])

  // Close open dropdown on outside click or Escape key
  useEffect(() => {
    if (!openMenu) return

    const handlePointerDown = (e) => {
      if (menusRef.current && !menusRef.current.contains(e.target)) {
        setOpenMenu(null)
      }
    }

    const handleKeyDown = (e) => {
      if (e.key === 'Escape') {
        const closingMenu = openMenu
        setOpenMenu(null)
        triggerRefs.current[closingMenu]?.focus()
      }
    }

    document.addEventListener('mousedown', handlePointerDown)
    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('mousedown', handlePointerDown)
      document.removeEventListener('keydown', handleKeyDown)
    }
  }, [openMenu])

  const handleToggleMenu = (mainLabel) => {
    setOpenMenu((prev) => (prev === mainLabel ? null : mainLabel))
  }

  const handleSelectCategory = (mainLabel, subLabel) => {
    setSelectedMain(mainLabel)
    setSelectedSub(subLabel)
    setOpenMenu(null)
  }

  const handleResetAll = () => {
    setSelectedMain(null)
    setSelectedSub(null)
    setOpenMenu(null)
  }

  const filtered = useMemo(() => {
    return photos.filter((p) => {
      if (!selectedMain) return true
      const pCat = (p.category || '').trim().toLowerCase()
      if (pCat !== selectedMain.toLowerCase()) return false
      if (selectedSub) {
        const pSub = (p.subcategory || '').trim().toLowerCase()
        if (pSub !== selectedSub.toLowerCase()) return false
      }
      return true
    })
  }, [photos, selectedMain, selectedSub])

  const isAlbumView = !selectedSub
  const albums = useMemo(() => buildGalleryAlbums(filtered), [filtered])
  const albumGroups = useMemo(() => groupAlbumsByMainCategory(albums), [albums])
  const previewPhotos = filtered.slice(0, PREVIEW_LIMIT)

  const activeCategoryConfig = getCategoryConfig(selectedMain)
  const breadcrumbParts = []
  if (selectedMain && activeCategoryConfig) {
    breadcrumbParts.push(selectedMain)
    breadcrumbParts.push(selectedSub ?? activeCategoryConfig.allLabel)
  } else {
    breadcrumbParts.push('All categories')
  }

  const openLightbox = (index) => setLightboxIndex(index)
  const closeLightbox = () => setLightboxIndex(null)
  const prevImage = () => setLightboxIndex((i) => (i - 1 + previewPhotos.length) % previewPhotos.length)
  const nextImage = () => setLightboxIndex((i) => (i + 1) % previewPhotos.length)

  // Touch swipe for mobile lightbox
  const handleTouchStart = (e) => {
    touchStartX.current = e.changedTouches[0].clientX
  }

  const handleTouchEnd = (e) => {
    touchEndX.current = e.changedTouches[0].clientX
    if (touchStartX.current === null || touchEndX.current === null) return
    const diff = touchStartX.current - touchEndX.current
    if (diff > 45) {
      nextImage()
    } else if (diff < -45) {
      prevImage()
    }
    touchStartX.current = null
    touchEndX.current = null
  }

  useEffect(() => {
    const handleKey = (e) => {
      if (lightboxIndex === null) return
      if (e.key === 'ArrowLeft') prevImage()
      if (e.key === 'ArrowRight') nextImage()
      if (e.key === 'Escape') closeLightbox()
    }
    window.addEventListener('keydown', handleKey)
    return () => window.removeEventListener('keydown', handleKey)
  }, [lightboxIndex, previewPhotos.length])

  return (
    <section id="gallery" className="relative w-full py-12 sm:py-20 md:py-28 bg-background text-foreground overflow-x-clip">
      {/* Background glow blobs */}
      <div className="absolute top-0 right-1/3 w-64 sm:w-80 h-64 sm:h-80 bg-[radial-gradient(circle,rgba(0,150,255,0.05),transparent_60%)] pointer-events-none" />
      <div className="absolute bottom-0 left-1/4 w-64 sm:w-80 h-64 sm:h-80 bg-[radial-gradient(circle,rgba(135,206,235,0.04),transparent_60%)] pointer-events-none" />

      {/* Dot grid texture */}
      <div
        className="absolute inset-0 opacity-[0.03] pointer-events-none"
        style={{
          backgroundImage: 'radial-gradient(rgba(100,100,100,0.3) 1px, transparent 1px)',
          backgroundSize: '28px 28px',
        }}
      />

      <div className="relative max-w-7xl mx-auto px-4 sm:px-6 md:px-8">

        {/* ── Section header ── */}
        <div className="flex flex-col md:flex-row md:items-end md:justify-between gap-3 sm:gap-4 mb-6 sm:mb-8">
          <div>
            <span className="text-primary dark:text-secondary text-[11px] sm:text-xs font-semibold uppercase tracking-widest mb-2 sm:mb-3 block">
              Moments &amp; Memories
            </span>
            <h2 className="text-2xl sm:text-3xl md:text-4xl font-bold text-foreground tracking-tight leading-tight">
              Our Gallery
            </h2>
            <p className="text-muted-foreground text-xs sm:text-sm mt-1 sm:mt-2 max-w-xl">
              Explore moments of faith, fellowship, outreach and transformation through the activities and experiences of JET International Ministries.
            </p>
          </div>

          <div className="flex items-center space-x-1.5 sm:space-x-2 bg-foreground/5 border border-foreground/10 rounded-full px-3 sm:px-4 py-1.5 sm:py-2 self-start md:self-auto shrink-0 shadow-xs">
            <Images className="w-3.5 h-3.5 sm:w-4 sm:h-4 text-secondary" />
            <span className="text-[11px] sm:text-xs text-muted-foreground font-medium">
              {loading
                ? '—'
                : isAlbumView
                  ? `${albums.length} ${albums.length === 1 ? 'category' : 'categories'}`
                  : `${filtered.length} ${filtered.length === 1 ? 'photo' : 'photos'}`}
            </span>
          </div>
        </div>

        {/* ── Two-Button Category Dropdowns (Matches Events & Full Gallery Page) ── */}
        <div className="space-y-3 mb-6 sm:mb-8">
          <div
            ref={menusRef}
            className="grid grid-cols-2 md:flex md:items-center gap-2.5 sm:gap-3"
          >
            {MINISTRY_CATEGORIES.map((cat, idx) => {
              const isOpen = openMenu === cat.label
              const ownsSelection = selectedMain === cat.label
              const buttonLabel =
                ownsSelection && selectedSub
                  ? `${cat.label} · ${selectedSub}`
                  : cat.label

              return (
                <div key={cat.id} className="relative min-w-0">
                  <button
                    ref={(el) => {
                      triggerRefs.current[cat.label] = el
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
                        const isSelected = ownsSelection && selectedSub === sub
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
                        )
                      })}
                    </div>
                  )}
                </div>
              )
            })}
          </div>

          <div className="flex items-center justify-between text-xs text-muted-foreground">
            <p className="truncate">
              <span className="font-semibold text-foreground/80">Showing:</span>{' '}
              <span>{breadcrumbParts.join(' > ')}</span>
            </p>
            {selectedMain && (
              <button
                type="button"
                onClick={handleResetAll}
                className="text-[11px] font-semibold text-primary hover:underline shrink-0 ml-2 cursor-pointer"
              >
                Reset
              </button>
            )}
          </div>
        </div>

        {/* ── Loading ── */}
        {loading && <SkeletonGrid />}

        {/* ── Empty ── */}
        {!loading && filtered.length === 0 && (
          <EmptyState isFiltered={selectedMain !== null} onReset={handleResetAll} />
        )}

        {/* ── Category Cover Cards Separated by Main Category (One photo per subcategory -> clicks to /gallery) ── */}
        {!loading && filtered.length > 0 && isAlbumView && (
          <AnimatePresence mode="wait">
            <motion.div
              key={`home-albums-${selectedMain ?? 'all'}`}
              initial={{ opacity: 0, y: 8 }}
              animate={{ opacity: 1, y: 0 }}
              exit={{ opacity: 0, y: -8 }}
              transition={{ duration: 0.25 }}
              className="space-y-10"
            >
              {albumGroups.map((group) => (
                <div key={group.mainCategory} className="space-y-4">
                  <div className="flex items-center justify-between gap-4 border-b border-border pb-2.5">
                    <div className="flex items-center gap-2.5">
                      <span className="w-1.5 h-5 rounded-full bg-primary shrink-0" />
                      <h3 className="text-base sm:text-lg font-black tracking-wide uppercase text-foreground">
                        {group.mainCategory}
                      </h3>
                    </div>
                    <span className="text-xs text-muted-foreground font-semibold shrink-0">
                      {group.albums.length} {group.albums.length === 1 ? 'category' : 'categories'}
                    </span>
                  </div>

                  <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4 sm:gap-6">
                    {group.albums.map((album) => {
                      const params = new URLSearchParams()
                      params.set('category', album.mainCategory)
                      if (album.subcategory) params.set('subcategory', album.subcategory)
                      return (
                        <Link
                          key={album.key}
                          to={`/gallery?${params.toString()}`}
                          className="group relative rounded-2xl overflow-hidden border border-border hover:border-primary/50 bg-card shadow-md hover:shadow-2xl hover:shadow-primary/15 transition-all duration-300 block"
                        >
                          <div className="relative aspect-[4/3] w-full overflow-hidden bg-slate-900">
                            <img
                              src={album.coverPhoto.url}
                              alt={album.displayName}
                              className="w-full h-full object-cover transition-transform duration-700 group-hover:scale-105"
                              loading="lazy"
                            />
                            <div className="absolute inset-0 bg-gradient-to-t from-black/90 via-black/30 to-black/15" />

                            <div className="absolute top-3 right-3">
                              <span className="inline-flex items-center gap-1 text-[10px] font-bold px-2.5 py-1 rounded-full bg-black/65 text-white backdrop-blur-xs border border-white/15">
                                <Images className="w-3 h-3 text-primary" />
                                {album.count} {album.count === 1 ? 'photo' : 'photos'}
                              </span>
                            </div>

                            <div className="absolute bottom-0 left-0 right-0 p-4 sm:p-5">
                              <h4 className="text-base sm:text-lg font-black text-white leading-snug line-clamp-2 group-hover:text-primary transition-colors">
                                {album.displayName}
                              </h4>
                              <p className="text-white/75 text-xs font-semibold mt-1 inline-flex items-center gap-1">
                                <span>View photos</span>
                                <ArrowRight className="w-3.5 h-3.5 transition-transform duration-300 group-hover:translate-x-1" />
                              </p>
                            </div>
                          </div>
                        </Link>
                      )
                    })}
                  </div>
                </div>
              ))}
            </motion.div>
          </AnimatePresence>
        )}

        {/* ── Specific Subcategory Preview Grid (Title once at top, completely clean photos) ── */}
        {!loading && previewPhotos.length > 0 && !isAlbumView && (
          <div className="space-y-4">
            <div className="flex items-center justify-between gap-3 border-b border-border pb-2.5">
              <div>
                {selectedMain && (
                  <p className="text-[10px] font-bold uppercase tracking-widest text-primary">
                    {selectedMain}
                  </p>
                )}
                <h3 className="text-lg sm:text-xl font-black text-foreground leading-tight">
                  {selectedSub}
                </h3>
              </div>
              <button
                type="button"
                onClick={handleResetAll}
                className="text-xs font-semibold text-primary hover:underline cursor-pointer"
              >
                All categories
              </button>
            </div>

            <AnimatePresence mode="wait">
              <motion.div
                key={`${selectedMain ?? 'all'}-${selectedSub ?? 'all'}`}
                initial={{ opacity: 0, y: 8 }}
                animate={{ opacity: 1, y: 0 }}
                exit={{ opacity: 0, y: -8 }}
                transition={{ duration: 0.25 }}
                className="columns-2 sm:columns-2 lg:columns-3 gap-2.5 space-y-2.5 sm:gap-4 sm:space-y-4"
              >
                {previewPhotos.map((photo, index) => {
                  const cleanCaption = getCleanPhotoCaption(photo)
                  return (
                    <div
                      key={photo.id}
                      className="break-inside-avoid relative rounded-xl sm:rounded-2xl overflow-hidden group cursor-pointer border border-foreground/10 hover:border-foreground/20 transition-all duration-300 shadow-sm sm:shadow-lg hover:shadow-[0_12px_40px_rgba(0,0,0,0.18)] bg-card active:scale-[0.98] touch-manipulation"
                      onClick={() => openLightbox(index)}
                    >
                      <img
                        src={photo.url}
                        alt={cleanCaption || photo.subcategory || photo.category}
                        className="w-full h-auto block transition-transform duration-500 group-hover:scale-103"
                        loading="lazy"
                      />

                      <div className="absolute top-2.5 right-2.5 sm:top-3 sm:right-3 w-7 h-7 sm:w-8 sm:h-8 rounded-full bg-black/40 backdrop-blur-xs border border-white/10 hidden sm:flex items-center justify-center opacity-0 group-hover:opacity-100 transition-all duration-300 scale-75 group-hover:scale-100 pointer-events-none">
                        <ZoomIn className="w-3.5 h-3.5 text-white" />
                      </div>
                    </div>
                  )
                })}
              </motion.div>
            </AnimatePresence>
          </div>
        )}

        {/* ── View all link ── */}
        <div className="mt-8 sm:mt-12 text-center">
          <Link
            to="/gallery"
            className="inline-flex items-center space-x-2 px-6 sm:px-8 py-3 sm:py-3.5 rounded-full bg-primary hover:bg-primary/90 text-white font-bold text-xs uppercase tracking-widest shadow-md hover:shadow-[0_0_24px_rgba(0,150,255,0.4)] transition-all duration-300 group cursor-pointer active:scale-95 touch-manipulation"
          >
            <span>Explore full gallery ({photos.length})</span>
            <ArrowRight className="w-4 h-4 transition-transform duration-300 group-hover:translate-x-1" />
          </Link>
        </div>
      </div>

      {/* ── Lightbox with Mobile Swipe ── */}
      <AnimatePresence>
        {lightboxIndex !== null && previewPhotos[lightboxIndex] && (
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
              className="absolute top-3 right-3 sm:top-5 sm:right-5 w-10 h-10 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white hover:bg-white/20 transition-all duration-200 z-30 cursor-pointer touch-manipulation"
              onClick={closeLightbox}
              aria-label="Close"
            >
              <X className="w-5 h-5" />
            </button>

            <button
              className="absolute left-2 sm:left-4 md:left-8 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white hover:bg-primary/30 transition-all duration-200 z-30 cursor-pointer touch-manipulation"
              onClick={(e) => { e.stopPropagation(); prevImage() }}
              aria-label="Previous"
            >
              <ChevronLeft className="w-5 h-5" />
            </button>

            <motion.div
              key={lightboxIndex}
              initial={{ opacity: 0, scale: 0.96 }}
              animate={{ opacity: 1, scale: 1 }}
              exit={{ opacity: 0, scale: 0.96 }}
              transition={{ duration: 0.2 }}
              className="relative max-w-4xl w-full mx-1 sm:mx-8 md:mx-16 rounded-xl sm:rounded-2xl overflow-hidden border border-white/10 shadow-2xl bg-black"
              onClick={(e) => e.stopPropagation()}
            >
              <img
                src={previewPhotos[lightboxIndex]?.url}
                alt={previewPhotos[lightboxIndex]?.subcategory || previewPhotos[lightboxIndex]?.category}
                className="w-full max-h-[66vh] sm:max-h-[80vh] object-contain bg-black"
              />
              <div className="bg-gradient-to-t from-black via-black/90 to-transparent px-4 py-3 sm:px-6 sm:py-4 border-t border-white/10">
                <span className="text-[9px] sm:text-[10px] uppercase tracking-widest text-primary font-bold">
                  {previewPhotos[lightboxIndex]?.category}
                </span>
                <h4 className="text-white font-bold text-sm sm:text-base mt-0.5 leading-snug truncate">
                  {previewPhotos[lightboxIndex]?.subcategory || previewPhotos[lightboxIndex]?.category}
                </h4>
              </div>
            </motion.div>

            <button
              className="absolute right-2 sm:right-4 md:right-8 w-10 h-10 sm:w-11 sm:h-11 rounded-full bg-white/10 border border-white/10 flex items-center justify-center text-white hover:bg-primary/30 transition-all duration-200 z-30 cursor-pointer touch-manipulation"
              onClick={(e) => { e.stopPropagation(); nextImage() }}
              aria-label="Next"
            >
              <ChevronRight className="w-5 h-5" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </section>
  )
}
