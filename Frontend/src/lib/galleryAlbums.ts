import type { Photo } from "@/api/gallery.service";
import { MINISTRY_CATEGORIES } from "@/constants/ministryCategories";

export interface GalleryAlbum {
  key: string;
  mainCategory: string;
  subcategory: string | null;
  displayName: string;
  coverPhoto: Photo;
  count: number;
  photos: Photo[];
}

/**
 * Groups photos into one album per category/subcategory in canonical MINISTRY_CATEGORIES order,
 * preserving any legacy/custom categories without hiding or removing any photo.
 * Picks the featured photo as cover if one is starred, otherwise the newest photo.
 */
export function buildGalleryAlbums(photos: Photo[]): GalleryAlbum[] {
  const buckets = new Map<string, { mainCategory: string; subcategory: string | null; photos: Photo[] }>();

  for (const photo of photos) {
    const main = (photo.category || "General").trim();
    const sub = photo.subcategory ? photo.subcategory.trim() : null;
    const normKey = `${main.toLowerCase()}::${(sub || "").toLowerCase()}`;

    const existing = buckets.get(normKey);
    if (existing) {
      existing.photos.push(photo);
    } else {
      buckets.set(normKey, {
        mainCategory: main,
        subcategory: sub || null,
        photos: [photo],
      });
    }
  }

  const orderedAlbums: GalleryAlbum[] = [];
  const consumed = new Set<string>();

  // 1. Canonical MINISTRY_CATEGORIES order first
  for (const cat of MINISTRY_CATEGORIES) {
    for (const sub of cat.subcategories) {
      const normKey = `${cat.label.toLowerCase()}::${sub.toLowerCase()}`;
      const bucket = buckets.get(normKey);
      if (bucket && bucket.photos.length > 0) {
        consumed.add(normKey);
        const coverPhoto = bucket.photos.find((p) => p.featured) || bucket.photos[0];
        orderedAlbums.push({
          key: normKey,
          mainCategory: cat.label,
          subcategory: sub,
          displayName: sub,
          coverPhoto,
          count: bucket.photos.length,
          photos: bucket.photos,
        });
      }
    }

    // Photos assigned to a canonical main category without a subcategory
    const mainOnlyKey = `${cat.label.toLowerCase()}::`;
    const mainOnlyBucket = buckets.get(mainOnlyKey);
    if (mainOnlyBucket && mainOnlyBucket.photos.length > 0) {
      consumed.add(mainOnlyKey);
      const coverPhoto = mainOnlyBucket.photos.find((p) => p.featured) || mainOnlyBucket.photos[0];
      orderedAlbums.push({
        key: mainOnlyKey,
        mainCategory: cat.label,
        subcategory: null,
        displayName: cat.label,
        coverPhoto,
        count: mainOnlyBucket.photos.length,
        photos: mainOnlyBucket.photos,
      });
    }
  }

  // 2. Any remaining/legacy categories so no existing photos are ever hidden
  for (const [normKey, bucket] of buckets.entries()) {
    if (consumed.has(normKey) || bucket.photos.length === 0) continue;
    const coverPhoto = bucket.photos.find((p) => p.featured) || bucket.photos[0];
    orderedAlbums.push({
      key: normKey,
      mainCategory: bucket.mainCategory,
      subcategory: bucket.subcategory,
      displayName: bucket.subcategory || bucket.mainCategory,
      coverPhoto,
      count: bucket.photos.length,
      photos: bucket.photos,
    });
  }

  return orderedAlbums;
}

/**
 * Returns a clean caption only when alt text is meaningful (not a duplicate of the category name
 * and not a raw PC/camera filename).
 */
export function getCleanPhotoCaption(photo?: Photo | null): string | null {
  if (!photo?.alt) return null;
  const alt = photo.alt.trim();
  if (!alt) return null;
  const lowerAlt = alt.toLowerCase();
  const lowerCat = (photo.category || "").trim().toLowerCase();
  const lowerSub = (photo.subcategory || "").trim().toLowerCase();
  if (lowerAlt === lowerCat || lowerAlt === lowerSub) return null;
  // Ignore raw camera/PC filenames if accidentally typed into alt
  if (/^(img|dsc|pxl|wa|picha|photo|image|screenshot|20\d{6})[\s_-]*\d+/i.test(alt)) {
    return null;
  }
  return alt;
}
