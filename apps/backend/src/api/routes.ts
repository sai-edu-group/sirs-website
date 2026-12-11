import { sql } from "kysely";

import { assetUrl, parseJsonArray } from "../core/assets.js";
import { db } from "../core/database/db.js";
import { TABLES } from "../core/database/tables.js";
import {
  getPagination,
  HttpError,
  ok,
  paginationMeta,
  readJsonBody,
  readOptionalString,
  readPositiveInt,
  readString,
  sendJson,
} from "../core/http.js";
import type { RequestContext, Router } from "./router.js";

const BLOG_STATUSES = ["published", "draft", "trash"] as const;
const PAGINATED_DEFAULT_LIMIT = 12;

type BlogStatus = (typeof BLOG_STATUSES)[number];

function asBlogStatus(value: string): BlogStatus {
  return (BLOG_STATUSES as readonly string[]).includes(value)
    ? (value as BlogStatus)
    : "published";
}

function toAssetList(value: string | null | undefined): Array<string | null> {
  return parseJsonArray(value)
    .filter((item): item is string => typeof item === "string")
    .map((item) => assetUrl(item));
}

function serializeBlog(row: {
  featured_image: string | null;
  gallery_images: string | null;
}) {
  return {
    ...row,
    featured_image_url: assetUrl(row.featured_image),
    gallery: toAssetList(row.gallery_images),
  };
}

function serializeNews(row: {
  featured_image: string | null;
  banner_image: string | null;
  gallery_images: string | null;
}) {
  return {
    ...row,
    featured_image_url: assetUrl(row.featured_image),
    banner_image_url: assetUrl(row.banner_image),
    gallery: toAssetList(row.gallery_images),
  };
}

/** Frontend-compatible news item shape used by `fetchlatestBlogsRequest`. */
function toNewsItem(row: {
  id: number;
  title: string;
  excerpt: string | null;
  featured_image: string | null;
  category: string | null;
  published_at: string | null;
  created_at: string | null;
  gallery_images: string | null;
}) {
  return {
    id: row.id,
    title: row.title,
    details: row.excerpt ?? "",
    thumbnail: row.featured_image ?? "",
    banner: row.featured_image ?? "",
    photo_path: "uploads/",
    photos: parseJsonArray(row.gallery_images).filter(
      (item): item is string => typeof item === "string",
    ),
    created_on: row.published_at ?? row.created_at ?? "",
    category_name: row.category ?? "",
  };
}

async function assertDatabase(): Promise<void> {
  await sql`select 1`.execute(db);
}

// ---------------------------------------------------------------------------
// Service overview / health
// ---------------------------------------------------------------------------

async function overview({ res, url }: RequestContext): Promise<void> {
  ok(res, {
    name: "SIRS Backend",
    baseUrl: url.origin,
    database: db === undefined ? "unknown" : "configured",
    endpoints: [
      "GET  /api/health",
      "GET  /api/stats",
      "GET  /api/settings",
      "GET  /api/saioneers",
      "GET  /api/student-council?year=",
      "GET  /api/student-council-years",
      "GET  /api/partner-logos?category=",
      "GET  /api/blogs?category=&search=&limit=&offset=",
      "GET  /api/blogs/:slug",
      "GET  /api/blog-categories",
      "GET  /api/news-events?category=&search=&limit=&offset=",
      "GET  /api/news-events/:slug",
      "GET  /api/news-categories",
      "GET  /api/gallery/albums?year=",
      "GET  /api/gallery/albums/:slug",
      "GET  /api/gallery/photos?albumId=",
      "GET  /api/pages",
      "GET  /api/pages/:slug",
      "GET  /api/menus",
      "GET  /api/menus/:location",
      "GET  /api/media?limit=&offset=",
      "POST /api/admission-enquiries",
    ],
  });
}

async function health({ res }: RequestContext): Promise<void> {
  const startedAt = Date.now();

  try {
    await assertDatabase();

    ok(res, {
      database: "connected",
      latencyMs: Date.now() - startedAt,
      timestamp: new Date().toISOString(),
    });
  } catch (error) {
    sendJson(res, 503, {
      status: false,
      statusCode: 503,
      data: {
        database: "disconnected",
        latencyMs: Date.now() - startedAt,
        error: error instanceof Error ? error.message : "Unknown error",
      },
    });
  }
}

async function stats({ res }: RequestContext): Promise<void> {
  const entries = await Promise.all(
    TABLES.map(async (table) => {
      const result = await sql<{ count: number | string }>`
        select count(*) as count from ${sql.table(table)}
      `.execute(db);

      return [table, Number(result.rows[0]?.count ?? 0)] as const;
    }),
  );

  const counts = Object.fromEntries(entries);
  const totalRows = entries.reduce((sum, [, count]) => sum + count, 0);

  ok(res, counts, { totalRows });
}

// ---------------------------------------------------------------------------
// Settings
// ---------------------------------------------------------------------------

async function settings({ res, url }: RequestContext): Promise<void> {
  const group = readOptionalString(url, "group");

  let query = db.selectFrom("sirssitemig_settings").selectAll();

  if (group) {
    query = query.where("setting_group", "=", group);
  }

  const rows = await query
    .orderBy("setting_group", "asc")
    .orderBy("setting_key", "asc")
    .execute();

  const map = Object.fromEntries(
    rows.map((row) => [row.setting_key, row.setting_value]),
  );

  ok(res, rows, { map, total: rows.length });
}

// ---------------------------------------------------------------------------
// Saioneers (global alumni)
// ---------------------------------------------------------------------------

async function listSaioneers({ res }: RequestContext): Promise<void> {
  const rows = await db
    .selectFrom("sirssitemig_saioneers")
    .selectAll()
    .where("status", "=", "active")
    .orderBy("sort_order", "asc")
    .orderBy("id", "asc")
    .execute();

  ok(
    res,
    rows.map((row) => ({
      ...row,
      photo_image_url: assetUrl(row.photo_image),
    })),
    { total: rows.length },
  );
}

/** Compatibility endpoint used by the current Astro frontend. */
async function sioneersCompat({
  res,
  url,
}: RequestContext): Promise<void> {
  const session = readString(url, "session");

  const rows = await db
    .selectFrom("sirssitemig_saioneers")
    .selectAll()
    .where("status", "=", "active")
    .orderBy("sort_order", "asc")
    .orderBy("id", "asc")
    .execute();

  sendJson(res, 200, {
    status: true,
    statusCode: 200,
    session,
    data: rows.map((row) => ({
      id: row.id,
      admissionNumber: "",
      studentName: row.name,
      universityName: row.university,
      profilePicture: row.photo_image,
      profilePictureUrl: assetUrl(row.photo_image),
      countryName: "",
    })),
  });
}

/**
 * Compatibility endpoint for `fetchSessionsRequest`. The dump has no sessions
 * table, so years come from the student council (falling back to "All").
 */
async function sessionsCompat({ res, url }: RequestContext): Promise<void> {
  const scope = readString(url, "scope");

  const activeYears = await db
    .selectFrom("sirssitemig_student_council_years")
    .select("year_name")
    .where("is_active", "=", 1)
    .orderBy("sort_order", "asc")
    .orderBy("id", "asc")
    .execute();

  let names = activeYears.map((row) => row.year_name);

  if (names.length === 0) {
    const councilYears = await db
      .selectFrom("sirssitemig_student_council")
      .select("academic_year")
      .distinct()
      .orderBy("academic_year", "desc")
      .execute();

    names = councilYears.map((row) => row.academic_year);
  }

  const sessionNames = names.length > 0 ? names : ["All"];

  sendJson(res, 200, {
    status: true,
    statusCode: 200,
    scope,
    data: sessionNames.map((name, index) => ({
      sessionId: index + 1,
      sessionName: name,
      sessionEndDate: "",
    })),
  });
}

// ---------------------------------------------------------------------------
// Student council
// ---------------------------------------------------------------------------

async function listStudentCouncil({
  res,
  url,
}: RequestContext): Promise<void> {
  const year = readOptionalString(url, "year");

  let query = db
    .selectFrom("sirssitemig_student_council")
    .selectAll()
    .where("status", "=", "active");

  if (year) {
    query = query.where("academic_year", "=", year);
  }

  const rows = await query
    .orderBy("academic_year", "desc")
    .orderBy("sort_order", "asc")
    .orderBy("id", "asc")
    .execute();

  ok(
    res,
    rows.map((row) => ({
      ...row,
      photo_image_url: assetUrl(row.photo_image),
    })),
    { total: rows.length },
  );
}

async function listStudentCouncilYears({
  res,
}: RequestContext): Promise<void> {
  const rows = await db
    .selectFrom("sirssitemig_student_council_years")
    .selectAll()
    .orderBy("sort_order", "asc")
    .orderBy("id", "asc")
    .execute();

  ok(res, rows, { total: rows.length });
}

// ---------------------------------------------------------------------------
// Partner logos
// ---------------------------------------------------------------------------

async function listPartnerLogos({
  res,
  url,
}: RequestContext): Promise<void> {
  const category = readOptionalString(url, "category");

  let query = db
    .selectFrom("sirssitemig_partner_logos")
    .selectAll()
    .where("status", "=", "active");

  if (
    category &&
    ["affiliations", "learning", "global"].includes(category)
  ) {
    query = query.where(
      "category",
      "=",
      category as "affiliations" | "learning" | "global",
    );
  }

  const rows = await query
    .orderBy("category", "asc")
    .orderBy("sort_order", "asc")
    .orderBy("id", "asc")
    .execute();

  ok(
    res,
    rows.map((row) => ({
      ...row,
      logo_image_url: assetUrl(row.logo_image),
    })),
    { total: rows.length },
  );
}

// ---------------------------------------------------------------------------
// Blogs
// ---------------------------------------------------------------------------

function blogQuery(status: BlogStatus, category?: string, search?: string) {
  let query = db
    .selectFrom("sirssitemig_blogs")
    .where("status", "=", status);

  if (category) {
    query = query.where("category", "=", category);
  }

  if (search) {
    const pattern = `%${search}%`;
    query = query.where((eb) =>
      eb.or([
        eb("title", "like", pattern),
        eb("excerpt", "like", pattern),
      ]),
    );
  }

  return query;
}

async function listBlogs({ res, url }: RequestContext): Promise<void> {
  const pagination = getPagination(url, PAGINATED_DEFAULT_LIMIT);
  const status = asBlogStatus(readString(url, "status", "published"));
  const category = readOptionalString(url, "category");
  const search = readOptionalString(url, "search");

  const [rows, countRow] = await Promise.all([
    blogQuery(status, category, search)
      .selectAll()
      .orderBy("published_at", "desc")
      .orderBy("id", "desc")
      .limit(pagination.limit)
      .offset(pagination.offset)
      .execute(),
    blogQuery(status, category, search)
      .select((eb) => eb.fn.countAll<number>().as("count"))
      .executeTakeFirst(),
  ]);

  ok(res, rows.map(serializeBlog), {
    meta: paginationMeta(pagination, Number(countRow?.count ?? 0)),
  });
}

async function getBlogBySlug({
  res,
  params,
}: RequestContext): Promise<void> {
  const row = await db
    .selectFrom("sirssitemig_blogs")
    .selectAll()
    .where("slug", "=", params.slug)
    .where("status", "=", "published")
    .executeTakeFirst();

  if (!row) {
    throw new HttpError(404, "Blog not found");
  }

  ok(res, serializeBlog(row));
}

async function listBlogCategories({
  res,
}: RequestContext): Promise<void> {
  const rows = await db
    .selectFrom("sirssitemig_blog_categories")
    .selectAll()
    .orderBy("name", "asc")
    .execute();

  ok(res, rows, { total: rows.length });
}

async function latestBlogsCompat({
  res,
}: RequestContext): Promise<void> {
  const rows = await db
    .selectFrom("sirssitemig_blogs")
    .selectAll()
    .where("status", "=", "published")
    .orderBy("published_at", "desc")
    .orderBy("id", "desc")
    .limit(6)
    .execute();

  sendJson(res, 200, {
    status: true,
    statusCode: 200,
    data: rows.map(toNewsItem),
  });
}

async function blogsByYearCompat({
  res,
  url,
}: RequestContext): Promise<void> {
  const year = readPositiveInt(url, "year");
  const page = readPositiveInt(url, "page") ?? 1;
  const limit = readPositiveInt(url, "limit") ?? 10;
  const offset = (page - 1) * limit;

  let query = db
    .selectFrom("sirssitemig_blogs")
    .where("status", "=", "published");

  if (year) {
    query = query.where(
      sql<number>`year(${sql.ref("published_at")})`,
      "=",
      year,
    );
  }

  const [rows, countRow] = await Promise.all([
    query
      .selectAll()
      .orderBy("published_at", "desc")
      .limit(limit)
      .offset(offset)
      .execute(),
    query
      .select((eb) => eb.fn.countAll<number>().as("count"))
      .executeTakeFirst(),
  ]);

  sendJson(res, 200, {
    status: true,
    statusCode: 200,
    data: {
      blogs: rows.map(toNewsItem),
      total_count: Number(countRow?.count ?? 0),
    },
  });
}

async function blogByIdCompat({
  res,
  url,
}: RequestContext): Promise<void> {
  const id = readPositiveInt(url, "id");

  if (!id) {
    throw new HttpError(400, "Query parameter 'id' is required");
  }

  const row = await db
    .selectFrom("sirssitemig_blogs")
    .selectAll()
    .where("id", "=", id)
    .executeTakeFirst();

  if (!row) {
    throw new HttpError(404, "Blog not found");
  }

  sendJson(res, 200, {
    status: true,
    statusCode: 200,
    data: toNewsItem(row),
  });
}

// ---------------------------------------------------------------------------
// News and events
// ---------------------------------------------------------------------------

function newsQuery(status: BlogStatus, category?: string, search?: string) {
  let query = db
    .selectFrom("sirssitemig_news_events")
    .where("status", "=", status);

  if (category) {
    query = query.where("category", "=", category);
  }

  if (search) {
    const pattern = `%${search}%`;
    query = query.where((eb) =>
      eb.or([
        eb("title", "like", pattern),
        eb("excerpt", "like", pattern),
      ]),
    );
  }

  return query;
}

async function listNewsEvents({
  res,
  url,
}: RequestContext): Promise<void> {
  const pagination = getPagination(url, PAGINATED_DEFAULT_LIMIT);
  const status = asBlogStatus(readString(url, "status", "published"));
  const category = readOptionalString(url, "category");
  const search = readOptionalString(url, "search");

  const [rows, countRow] = await Promise.all([
    newsQuery(status, category, search)
      .selectAll()
      .orderBy("published_at", "desc")
      .orderBy("event_date", "desc")
      .orderBy("id", "desc")
      .limit(pagination.limit)
      .offset(pagination.offset)
      .execute(),
    newsQuery(status, category, search)
      .select((eb) => eb.fn.countAll<number>().as("count"))
      .executeTakeFirst(),
  ]);

  ok(res, rows.map(serializeNews), {
    meta: paginationMeta(pagination, Number(countRow?.count ?? 0)),
  });
}

async function getNewsEventBySlug({
  res,
  params,
}: RequestContext): Promise<void> {
  const row = await db
    .selectFrom("sirssitemig_news_events")
    .selectAll()
    .where("slug", "=", params.slug)
    .where("status", "=", "published")
    .executeTakeFirst();

  if (!row) {
    throw new HttpError(404, "News item not found");
  }

  ok(res, serializeNews(row));
}

async function listNewsCategories({
  res,
}: RequestContext): Promise<void> {
  const rows = await db
    .selectFrom("sirssitemig_news_categories")
    .selectAll()
    .orderBy("name", "asc")
    .execute();

  ok(res, rows, { total: rows.length });
}

// ---------------------------------------------------------------------------
// Gallery
// ---------------------------------------------------------------------------

const serializeAlbum = (row: {
  cover_image: string | null;
}) => ({
  ...row,
  cover_image_url: assetUrl(row.cover_image),
});

async function listGalleryAlbums({
  res,
  url,
}: RequestContext): Promise<void> {
  const year = readOptionalString(url, "year");

  let query = db
    .selectFrom("sirssitemig_gallery_albums")
    .selectAll()
    .where("status", "=", "published");

  if (year) {
    query = query.where("year", "=", year);
  }

  const rows = await query
    .orderBy("event_date", "desc")
    .orderBy("sort_order", "asc")
    .orderBy("id", "desc")
    .execute();

  ok(res, rows.map(serializeAlbum), { total: rows.length });
}

async function getGalleryAlbumBySlug({
  res,
  params,
}: RequestContext): Promise<void> {
  const album = await db
    .selectFrom("sirssitemig_gallery_albums")
    .selectAll()
    .where("slug", "=", params.slug)
    .where("status", "=", "published")
    .executeTakeFirst();

  if (!album) {
    throw new HttpError(404, "Album not found");
  }

  const photos = await db
    .selectFrom("sirssitemig_gallery_photos")
    .selectAll()
    .where("album_id", "=", album.id)
    .orderBy("sort_order", "asc")
    .orderBy("id", "asc")
    .execute();

  ok(res, {
    ...serializeAlbum(album),
    photos: photos.map((photo) => ({
      ...photo,
      image_url: assetUrl(photo.image_path),
      thumbnail_url: assetUrl(photo.thumbnail_path),
    })),
  });
}

async function listGalleryPhotos({
  res,
  url,
}: RequestContext): Promise<void> {
  const pagination = getPagination(url, 100, 500);
  const albumId =
    readPositiveInt(url, "albumId") ?? readPositiveInt(url, "album_id");

  let query = db.selectFrom("sirssitemig_gallery_photos").selectAll();

  if (albumId) {
    query = query.where("album_id", "=", albumId);
  }

  const [rows, countRow] = await Promise.all([
    query
      .selectAll()
      .orderBy("album_id", "asc")
      .orderBy("sort_order", "asc")
      .orderBy("id", "asc")
      .limit(pagination.limit)
      .offset(pagination.offset)
      .execute(),
    query
      .select((eb) => eb.fn.countAll<number>().as("count"))
      .executeTakeFirst(),
  ]);

  ok(
    res,
    rows.map((row) => ({
      ...row,
      image_url: assetUrl(row.image_path),
      thumbnail_url: assetUrl(row.thumbnail_path),
    })),
    { meta: paginationMeta(pagination, Number(countRow?.count ?? 0)) },
  );
}

/** Compatibility endpoint used by `fetchAlbumsByYearRequest`. */
async function albumsByYearCompat({
  res,
  url,
}: RequestContext): Promise<void> {
  const year = readOptionalString(url, "year");

  let query = db
    .selectFrom("sirssitemig_gallery_albums")
    .selectAll()
    .where("status", "=", "published");

  if (year) {
    query = query.where("year", "=", year);
  }

  const rows = await query
    .orderBy("event_date", "desc")
    .orderBy("sort_order", "asc")
    .orderBy("id", "desc")
    .execute();

  sendJson(res, 200, {
    status: true,
    statusCode: 200,
    data: rows.map((row) => ({
      id: row.id,
      title: row.title,
      thumbnail: row.cover_image ?? "",
      photo_path: "",
      cover_image_url: assetUrl(row.cover_image),
    })),
  });
}

/** Compatibility endpoint used by `fetchAlbumPhotosRequest`. */
async function albumPhotosCompat({
  res,
  url,
}: RequestContext): Promise<void> {
  const albumId =
    readPositiveInt(url, "album_id") ?? readPositiveInt(url, "albumId");

  if (!albumId) {
    throw new HttpError(400, "Query parameter 'album_id' is required");
  }

  const album = await db
    .selectFrom("sirssitemig_gallery_albums")
    .selectAll()
    .where("id", "=", albumId)
    .executeTakeFirst();

  if (!album) {
    throw new HttpError(404, "Album not found");
  }

  const photos = await db
    .selectFrom("sirssitemig_gallery_photos")
    .selectAll()
    .where("album_id", "=", albumId)
    .orderBy("sort_order", "asc")
    .orderBy("id", "asc")
    .execute();

  const paths = photos.map((photo) => photo.image_path);

  sendJson(res, 200, {
    status: true,
    statusCode: 200,
    data: {
      ...serializeAlbum(album),
      gallery_photo: paths.join(","),
      images: paths,
      photos: photos.map((photo) => ({
        ...photo,
        image_url: assetUrl(photo.image_path),
      })),
    },
  });
}

// ---------------------------------------------------------------------------
// Pages
// ---------------------------------------------------------------------------

async function listPages({ res, url }: RequestContext): Promise<void> {
  const status = readString(url, "status", "published");

  const rows = await db
    .selectFrom("sirssitemig_pages")
    .select([
      "id",
      "title",
      "slug",
      "excerpt",
      "featured_image",
      "banner_image",
      "template",
      "parent_id",
      "menu_order",
      "status",
      "published_at",
      "updated_at",
    ])
    .where("status", "=", status as "published" | "draft" | "trash")
    .orderBy("menu_order", "asc")
    .orderBy("title", "asc")
    .execute();

  ok(
    res,
    rows.map((row) => ({
      ...row,
      featured_image_url: assetUrl(row.featured_image),
      banner_image_url: assetUrl(row.banner_image),
    })),
    { total: rows.length },
  );
}

async function getPageBySlug({
  res,
  params,
}: RequestContext): Promise<void> {
  const row = await db
    .selectFrom("sirssitemig_pages")
    .selectAll()
    .where("slug", "=", params.slug)
    .executeTakeFirst();

  if (!row) {
    throw new HttpError(404, "Page not found");
  }

  ok(res, {
    ...row,
    featured_image_url: assetUrl(row.featured_image),
    banner_image_url: assetUrl(row.banner_image),
    og_image_url: assetUrl(row.og_image),
    accordions: parseJsonArray(row.accordions_json),
  });
}

// ---------------------------------------------------------------------------
// Menus
// ---------------------------------------------------------------------------

type MenuItemRow = {
  id: number;
  menu_id: number;
  parent_id: number;
  title: string;
  url: string;
  page_id: number | null;
  target: string;
  css_classes: string | null;
  sort_order: number;
  created_at: string;
};

function buildMenuTree(
  items: MenuItemRow[],
): Array<MenuItemRow & { children: unknown[] }> {
  const byId = new Map<number, MenuItemRow & { children: unknown[] }>();

  for (const item of items) {
    byId.set(item.id, { ...item, children: [] });
  }

  const roots: Array<MenuItemRow & { children: unknown[] }> = [];

  for (const item of byId.values()) {
    if (item.parent_id && byId.has(item.parent_id)) {
      byId.get(item.parent_id)?.children.push(item);
    } else {
      roots.push(item);
    }
  }

  return roots;
}

async function loadMenus(): Promise<
  Array<{ menu: Record<string, unknown>; items: MenuItemRow[] }>
> {
  const menus = await db
    .selectFrom("sirssitemig_menus")
    .selectAll()
    .orderBy("id", "asc")
    .execute();

  const items = (await db
    .selectFrom("sirssitemig_menu_items")
    .selectAll()
    .orderBy("menu_id", "asc")
    .orderBy("parent_id", "asc")
    .orderBy("sort_order", "asc")
    .orderBy("id", "asc")
    .execute()) as MenuItemRow[];

  return menus.map((menu) => ({
    menu,
    items: items.filter((item) => item.menu_id === menu.id),
  }));
}

async function listMenus({ res }: RequestContext): Promise<void> {
  const menus = await loadMenus();

  ok(
    res,
    menus.map(({ menu, items }) => ({
      ...menu,
      items,
      tree: buildMenuTree(items),
    })),
    { total: menus.length },
  );
}

async function getMenuByLocation({
  res,
  params,
}: RequestContext): Promise<void> {
  const menus = await loadMenus();
  const found = menus.find(
    ({ menu }) => String(menu.location_key) === params.location,
  );

  if (!found) {
    throw new HttpError(404, "Menu not found");
  }

  ok(res, {
    ...found.menu,
    items: found.items,
    tree: buildMenuTree(found.items),
  });
}

// ---------------------------------------------------------------------------
// Media
// ---------------------------------------------------------------------------

async function listMedia({ res, url }: RequestContext): Promise<void> {
  const pagination = getPagination(url, 50, 200);

  const [rows, countRow] = await Promise.all([
    db
      .selectFrom("sirssitemig_media")
      .selectAll()
      .orderBy("created_at", "desc")
      .orderBy("id", "desc")
      .limit(pagination.limit)
      .offset(pagination.offset)
      .execute(),
    db
      .selectFrom("sirssitemig_media")
      .select((eb) => eb.fn.countAll<number>().as("count"))
      .executeTakeFirst(),
  ]);

  ok(
    res,
    rows.map((row) => ({
      ...row,
      file_url_resolved: assetUrl(row.file_url),
    })),
    { meta: paginationMeta(pagination, Number(countRow?.count ?? 0)) },
  );
}

// ---------------------------------------------------------------------------
// Enquiries
// ---------------------------------------------------------------------------

function asString(value: unknown, fallback = ""): string {
  return typeof value === "string" ? value.trim() : fallback;
}

async function createAdmissionEnquiry({
  req,
  res,
}: RequestContext): Promise<void> {
  const body = await readJsonBody(req);

  const studentName = asString(body.student_name ?? body.studentName ?? body.name);
  const phone = asString(body.phone ?? body.phoneNumber);

  if (!studentName) {
    throw new HttpError(400, "student_name is required");
  }

  if (!phone) {
    throw new HttpError(400, "phone is required");
  }

  const result = await db
    .insertInto("sirssitemig_admission_enquiries")
    .values({
      student_name: studentName,
      father_name: asString(body.father_name ?? body.fatherName),
      date_of_birth: asString(body.date_of_birth ?? body.dateOfBirth),
      grade: asString(body.grade, "Not specified"),
      current_school: asString(body.current_school ?? body.currentSchool),
      city: asString(body.city),
      phone,
      email: asString(body.email),
      hostel_facility:
        asString(body.hostel_facility ?? body.hostel) || "No",
      message: asString(body.message) || null,
      lead_source: asString(body.lead_source, "SIRS Website Enquiry"),
      device_type: asString(body.device_type, "Desktop"),
      ip_address: req.socket.remoteAddress ?? null,
      user_agent: asString(req.headers["user-agent"]) || null,
    })
    .executeTakeFirst();

  sendJson(res, 201, {
    status: true,
    statusCode: 201,
    message: "Enquiry submitted successfully",
    data: { id: Number(result.insertId ?? 0) },
  });
}

/** Legacy `/contacts` endpoint used by the current frontend forms. */
async function contactEnquiryCompat({
  req,
  res,
}: RequestContext): Promise<void> {
  const body = await readJsonBody(req);

  const studentName = asString(body.name ?? body.student_name ?? body.studentName);
  const phone = asString(body.phoneNumber ?? body.phone);

  if (!studentName || !phone) {
    throw new HttpError(400, "Name and phone number are required");
  }

  const result = await db
    .insertInto("sirssitemig_admission_enquiries")
    .values({
      student_name: studentName,
      father_name: asString(body.father_name ?? body.fatherName),
      date_of_birth: asString(body.date_of_birth ?? body.dateOfBirth),
      grade: asString(body.grade, "Not specified"),
      current_school: asString(body.current_school ?? body.currentSchool),
      city: asString(body.city),
      phone,
      email: asString(body.email),
      hostel_facility:
        asString(body.hostel_facility ?? body.hostel) || "No",
      message: asString(body.message ?? body.subject) || null,
      lead_source: asString(body.lead_source, "SIRS Website Enquiry"),
      device_type: asString(body.device_type, "Desktop"),
      ip_address: req.socket.remoteAddress ?? null,
      user_agent: asString(req.headers["user-agent"]) || null,
    })
    .executeTakeFirst();

  sendJson(res, 200, {
    status: true,
    statusCode: 200,
    message: "Enquiry submitted successfully",
    data: { id: Number(result.insertId ?? 0) },
  });
}

async function newsletterSubscribe({
  req,
  res,
}: RequestContext): Promise<void> {
  const body = await readJsonBody(req);
  const email = asString(body.email);

  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new HttpError(400, "A valid email is required");
  }

  // There is no newsletter table in this database dump. Acknowledge the
  // request so the frontend form keeps working.
  sendJson(res, 200, {
    status: true,
    statusCode: 200,
    message: "Subscribed successfully",
    data: { email },
  });
}

// ---------------------------------------------------------------------------
// Registration
// ---------------------------------------------------------------------------

export function registerRoutes(router: Router): void {
  router.get("/", overview);
  router.get("/sirs/health", health);
  router.get("/api/health", health);
  router.get("/api/stats", stats);

  router.get("/api/settings", settings);

  router.get("/api/saioneers", listSaioneers);
  router.get("/api/sioneers", sioneersCompat);
  router.get("/sioneers/get-sioneers", sioneersCompat);
  router.get("/sessions", sessionsCompat);

  router.get("/api/student-council", listStudentCouncil);
  router.get("/api/student-council-years", listStudentCouncilYears);

  router.get("/api/partner-logos", listPartnerLogos);

  router.get("/api/blog-categories", listBlogCategories);
  router.get("/api/blogs", listBlogs);
  router.get("/api/blogs/:slug", getBlogBySlug);
  router.get("/blogs/get-latest", latestBlogsCompat);
  router.get("/blogs/by-year", blogsByYearCompat);
  router.get("/blogs/by-id", blogByIdCompat);

  router.get("/api/news-categories", listNewsCategories);
  router.get("/api/news-events", listNewsEvents);
  router.get("/api/news-events/:slug", getNewsEventBySlug);

  router.get("/api/gallery/albums", listGalleryAlbums);
  router.get("/api/gallery/albums/:slug", getGalleryAlbumBySlug);
  router.get("/api/gallery/photos", listGalleryPhotos);
  router.get("/albums/get-albums", albumsByYearCompat);
  router.get("/albums/album-photos", albumPhotosCompat);

  router.get("/api/pages", listPages);
  router.get("/api/pages/:slug", getPageBySlug);

  router.get("/api/menus", listMenus);
  router.get("/api/menus/:location", getMenuByLocation);

  router.get("/api/media", listMedia);

  router.post("/api/admission-enquiries", createAdmissionEnquiry);
  router.post("/contacts", contactEnquiryCompat);
  router.post("/newsletter/subscribe", newsletterSubscribe);
}
