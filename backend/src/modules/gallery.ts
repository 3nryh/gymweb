import { asc, desc } from "drizzle-orm";
import { Hono } from "hono";
import { db } from "../db/client";
import { galleryPhotos } from "../db/schema";

/** Public gallery photo list (no auth). Ordered by sort_order then newest first. */
export const galleryRoutes = new Hono().get("/", async (c) => {
  const rows = await db
    .select({
      id: galleryPhotos.id,
      url: galleryPhotos.url,
      caption: galleryPhotos.caption,
      alt: galleryPhotos.alt,
      sortOrder: galleryPhotos.sortOrder,
      createdAt: galleryPhotos.createdAt,
    })
    .from(galleryPhotos)
    .orderBy(asc(galleryPhotos.sortOrder), desc(galleryPhotos.createdAt));

  return c.json({ data: rows });
});
