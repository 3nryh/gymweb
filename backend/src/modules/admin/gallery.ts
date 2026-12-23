import { count, desc, eq } from "drizzle-orm";
import { Hono } from "hono";
import { z } from "zod";
import { db } from "../../db/client";
import { galleryPhotos } from "../../db/schema";
import { NotFoundError } from "../../lib/errors";
import { pageMeta, parsePagination } from "../../lib/pagination";
import { validate } from "../../lib/validate";
import type { AuthEnv } from "../../middleware/auth";
import { recordAudit } from "./audit";
import { pagedQuery } from "./common";

const createSchema = z.object({
  url: z
    .string()
    .max(500000)
    .refine((val) => val.startsWith("data:") || /^https?:\/\//.test(val), "Enter a valid image URL or upload a file"),
  caption: z.string().max(200).optional().nullable(),
  alt: z.string().max(200).optional().nullable(),
  sortOrder: z.coerce.number().int().min(0).default(0),
});

export const adminGalleryRoutes = new Hono<AuthEnv>()
  /** List gallery photos (admin, paginated). */
  .get("/", validate("query", pagedQuery), async (c) => {
    const p = parsePagination(c.req.valid("query"), { pageSize: 20, maxPageSize: 100 });

    const [total] = await db.select({ value: count() }).from(galleryPhotos);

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
      .orderBy(desc(galleryPhotos.createdAt))
      .limit(p.pageSize)
      .offset(p.offset);

    return c.json({ data: rows, meta: pageMeta(total?.value ?? 0, p) });
  })
  /** Add a gallery photo. */
  .post("/", validate("json", createSchema), async (c) => {
    const actor = c.get("user");
    const body = c.req.valid("json");

    const [row] = await db
      .insert(galleryPhotos)
      .values({
        url: body.url,
        caption: body.caption ?? null,
        alt: body.alt ?? null,
        sortOrder: body.sortOrder,
      })
      .returning();

    await recordAudit(db, {
      actorId: actor.id,
      action: "gallery.add",
      entity: "gallery_photo",
      entityId: row.id,
      meta: { url: body.url },
    });

    return c.json({ data: row });
  })
  /** Remove a gallery photo. */
  .delete("/:id", async (c) => {
    const { id } = c.req.param();
    const actor = c.get("user");

    const [existing] = await db.select().from(galleryPhotos).where(eq(galleryPhotos.id, id)).limit(1);
    if (!existing) throw new NotFoundError("Photo not found");

    await db.delete(galleryPhotos).where(eq(galleryPhotos.id, id));

    await recordAudit(db, {
      actorId: actor.id,
      action: "gallery.delete",
      entity: "gallery_photo",
      entityId: id,
      meta: { url: existing.url },
    });

    return c.json({ deleted: true });
  });
