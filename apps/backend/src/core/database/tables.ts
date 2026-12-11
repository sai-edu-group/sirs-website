import type { Database } from "./schema.js";

/**
 * Every table in `sirsedu_hppsirs.sql`, in a stable order.
 */
export const TABLES = [
  "sirssitemig_admission_enquiries",
  "sirssitemig_blogs",
  "sirssitemig_blog_categories",
  "sirssitemig_gallery_albums",
  "sirssitemig_gallery_photos",
  "sirssitemig_media",
  "sirssitemig_menus",
  "sirssitemig_menu_items",
  "sirssitemig_news_categories",
  "sirssitemig_news_events",
  "sirssitemig_pages",
  "sirssitemig_partner_logos",
  "sirssitemig_saioneers",
  "sirssitemig_settings",
  "sirssitemig_student_council",
  "sirssitemig_student_council_years",
  "sirssitemig_templates",
  "sirssitemig_users",
] as const satisfies readonly (keyof Database)[];

export type TableName = (typeof TABLES)[number];
