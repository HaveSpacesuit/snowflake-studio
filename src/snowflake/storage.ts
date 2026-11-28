// localStorage persistence for both the saved collection and the in-progress
// "active" Studio snowflake. Every read is defensive: corrupt or missing data
// resolves to sensible empty values rather than throwing (except a never-
// written collection, which is seeded with starter snowflakes).

import {
  ACTIVE_STUDIO_STORAGE_KEY,
  COLLECTION_MAX_ITEMS,
  COLLECTION_STORAGE_KEY,
  STORAGE_SCHEMA_VERSION
} from "../constants.ts";
import { cloneGeom, normalizeGeom } from "../geometry/polygon.ts";
import { buildDefaultCollectionItems } from "./defaultCollection.ts";
import { normalizeSnowflakeOptions } from "./options.ts";
import { computeSnowflakeSignature, getBasePaperSignature } from "./signature.ts";

// ---------------------------------------------------------------------------
// Geometry restoration helpers
// ---------------------------------------------------------------------------

export function normalizeStoredGeom(value) {
  if (!Array.isArray(value)) return null;
  const normalized = normalizeGeom(value);
  return normalized.length > 0 ? normalized : null;
}

export function normalizeStoredGeomStack(value) {
  if (!Array.isArray(value)) return [];
  const out = [];
  for (const entry of value) {
    const normalized = normalizeStoredGeom(entry);
    if (normalized) out.push(normalized);
  }
  return out;
}

// ---------------------------------------------------------------------------
// Collection (saved snowflakes)
// ---------------------------------------------------------------------------

function normalizeCollectionItem(item) {
  if (!item || typeof item.id !== "string") return null;
  const previewSvg =
    typeof item.previewSvg === "string" ? item.previewSvg : typeof item.svg === "string" ? item.svg : "";
  if (!previewSvg) return null;
  const { svg, ...storedItem } = item;
  return {
    ...storedItem,
    previewSvg
  };
}

/**
 * Read the saved collection. A visitor whose collection has never been
 * written (first visit) is seeded with the starter snowflakes; once the key
 * exists, even as an empty list, they are never re-added.
 */
export function loadCollectionItems() {
  try {
    const raw = window.localStorage.getItem(COLLECTION_STORAGE_KEY);
    if (raw === null) return seedDefaultCollection();
    if (!raw) return [];
    const parsed = JSON.parse(raw);
    if (!Array.isArray(parsed)) return [];
    return parsed.map(normalizeCollectionItem).filter(Boolean);
  } catch (_) {
    return [];
  }
}

function seedDefaultCollection() {
  const items = buildDefaultCollectionItems();
  saveCollectionItems(items);
  return items;
}

export function saveCollectionItems(items) {
  try {
    window.localStorage.setItem(COLLECTION_STORAGE_KEY, JSON.stringify(items));
    return true;
  } catch (_) {
    return false;
  }
}

/** Prepend a new snowflake to the collection, capped at COLLECTION_MAX_ITEMS. */
export function saveSnowflakeToCollection({ previewSvg, paperGeom, options }) {
  if (!previewSvg) return false;
  const items = loadCollectionItems();
  const next = [
    {
      id: String(Date.now()),
      schemaVersion: STORAGE_SCHEMA_VERSION,
      previewSvg,
      createdAt: Date.now(),
      paperGeom: cloneGeom(paperGeom),
      options: normalizeSnowflakeOptions(options)
    }
  ]
    .concat(items)
    .slice(0, COLLECTION_MAX_ITEMS);
  return saveCollectionItems(next);
}

// ---------------------------------------------------------------------------
// Active Studio snowflake (work in progress)
// ---------------------------------------------------------------------------

export function loadActiveStudioState() {
  try {
    const raw = window.localStorage.getItem(ACTIVE_STUDIO_STORAGE_KEY);
    if (!raw) return null;
    const parsed = JSON.parse(raw);
    return parsed && typeof parsed === "object" ? parsed : null;
  } catch (_) {
    return null;
  }
}

export function removeActiveStudioState() {
  try {
    window.localStorage.removeItem(ACTIVE_STUDIO_STORAGE_KEY);
  } catch (_) {
    // ignore
  }
}

/**
 * Persist the active Studio state, or clear it when the snowflake matches the
 * pristine default (nothing worth restoring).
 */
export function persistActiveStudioState(payload, signature) {
  try {
    if (signature === getBasePaperSignature()) {
      removeActiveStudioState();
      return;
    }
    window.localStorage.setItem(
      ACTIVE_STUDIO_STORAGE_KEY,
      JSON.stringify({ schemaVersion: STORAGE_SCHEMA_VERSION, ...payload })
    );
  } catch (_) {
    // Ignore storage failures (private mode, quota, etc.).
  }
}

/** True if the stored Studio snowflake differs from the pristine default. */
export function isNonEmptyStudioStatePresent() {
  const parsed = loadActiveStudioState();
  if (!parsed) return false;
  const paperGeom = normalizeStoredGeom(parsed.paperGeom);
  if (!paperGeom) return false;
  const signature = computeSnowflakeSignature(paperGeom, normalizeSnowflakeOptions(parsed.options));
  return signature !== getBasePaperSignature();
}

/** Store a snowflake as the active Studio design (used by the collection's Edit). */
export function saveAsActiveStudioSnowflake(paperGeom, options) {
  try {
    const normalized = normalizeGeom(paperGeom);
    if (normalized.length === 0) return false;
    const normalizedOptions = normalizeSnowflakeOptions(options);
    const signature = computeSnowflakeSignature(normalized, normalizedOptions);
    window.localStorage.setItem(
      ACTIVE_STUDIO_STORAGE_KEY,
      JSON.stringify({
        schemaVersion: STORAGE_SCHEMA_VERSION,
        paperGeom: normalized,
        undoStack: [],
        redoStack: [],
        lastCollectionSavedSignature: signature,
        options: normalizedOptions
      })
    );
    return true;
  } catch (_) {
    return false;
  }
}

export function getActiveStudioPreviewSvg() {
  const parsed = loadActiveStudioState();
  return parsed && typeof parsed.previewSvg === "string" ? parsed.previewSvg : "";
}
