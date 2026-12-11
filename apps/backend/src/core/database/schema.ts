import type { Generated } from "kysely";

/**
 * Kysely table types generated from `sirsedu_hppsirs.sql`.
 *
 * All tables use the `sirssitemig_` prefix. Date/time columns are returned as
 * strings because the connection pool is configured with `dateStrings: true`.
 */

export interface SirssitemigAdmissionEnquiriesTable {
  id: Generated<number>;
  student_name: string;
  father_name: string;
  date_of_birth: string;
  grade: string;
  current_school: string;
  city: string;
  phone: string;
  email: string;
  hostel_facility: Generated<string>;
  message: string | null;
  lead_source: Generated<string>;
  device_type: Generated<string>;
  ip_address: string | null;
  user_agent: string | null;
  leadsquared_status: Generated<"sent" | "failed" | "pending">;
  leadsquared_response: string | null;
  created_at: Generated<string>;
}

export interface SirssitemigBlogsTable {
  id: Generated<number>;
  title: string;
  slug: string;
  content: string | null;
  excerpt: string | null;
  featured_image: string | null;
  gallery_images: string | null;
  category: Generated<string | null>;
  target_class: Generated<string | null>;
  tags: string | null;
  author: Generated<string>;
  status: Generated<"published" | "draft" | "trash">;
  views_count: Generated<number>;
  published_at: string | null;
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
  canonical_url: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  created_at: Generated<string | null>;
  updated_at: Generated<string | null>;
}

export interface SirssitemigBlogCategoriesTable {
  id: Generated<number>;
  name: string;
  slug: string;
  created_at: Generated<string | null>;
}

export interface SirssitemigGalleryAlbumsTable {
  id: Generated<number>;
  title: string;
  slug: string;
  year: Generated<string>;
  event_date: string | null;
  cover_image: string | null;
  description: string | null;
  sort_order: Generated<number>;
  status: Generated<"published" | "draft">;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface SirssitemigGalleryPhotosTable {
  id: Generated<number>;
  album_id: number;
  image_path: string;
  thumbnail_path: string | null;
  title: string | null;
  caption: string | null;
  sort_order: Generated<number>;
  created_at: Generated<string>;
}

export interface SirssitemigMediaTable {
  id: Generated<number>;
  filename: string;
  original_name: string;
  file_path: string;
  file_url: string;
  mime_type: string;
  file_size: Generated<number>;
  alt_text: string | null;
  title: string | null;
  created_at: Generated<string>;
}

export interface SirssitemigMenusTable {
  id: Generated<number>;
  name: string;
  location_key: string;
  description: string | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface SirssitemigMenuItemsTable {
  id: Generated<number>;
  menu_id: number;
  parent_id: Generated<number>;
  title: string;
  url: Generated<string>;
  page_id: number | null;
  target: Generated<string>;
  css_classes: string | null;
  sort_order: Generated<number>;
  created_at: Generated<string>;
}

export interface SirssitemigNewsCategoriesTable {
  id: Generated<number>;
  name: string;
  slug: string;
  created_at: Generated<string>;
}

export interface SirssitemigNewsEventsTable {
  id: Generated<number>;
  title: string;
  slug: string;
  content: string | null;
  excerpt: string | null;
  featured_image: string | null;
  banner_image: string | null;
  gallery_images: string | null;
  category: Generated<string | null>;
  author: Generated<string | null>;
  status: Generated<"published" | "draft" | "trash">;
  views_count: Generated<number>;
  event_date: string | null;
  published_at: string | null;
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
  canonical_url: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface SirssitemigPagesTable {
  id: Generated<number>;
  title: string;
  slug: string;
  content: string | null;
  content_heading: string | null;
  accordions_json: string | null;
  excerpt: string | null;
  featured_image: string | null;
  photo_caption_1: string | null;
  photo_caption_2: string | null;
  banner_image: string | null;
  template: Generated<string>;
  parent_id: number | null;
  menu_order: Generated<number>;
  status: Generated<"published" | "draft" | "trash">;
  meta_title: string | null;
  meta_description: string | null;
  meta_keywords: string | null;
  canonical_url: string | null;
  robots_meta: Generated<string>;
  schema_json: string | null;
  og_title: string | null;
  og_description: string | null;
  og_image: string | null;
  header_scripts: string | null;
  body_scripts: string | null;
  footer_scripts: string | null;
  published_at: string | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
  website_url: string | null;
  virtual_tour_url: string | null;
}

export interface SirssitemigPartnerLogosTable {
  id: Generated<number>;
  title: string;
  category: Generated<"affiliations" | "learning" | "global">;
  logo_image: string;
  website_url: string | null;
  sort_order: Generated<number>;
  status: Generated<"active" | "inactive">;
  created_at: Generated<string | null>;
  updated_at: Generated<string | null>;
}

export interface SirssitemigSaioneersTable {
  id: Generated<number>;
  name: string;
  university: Generated<string>;
  photo_image: string;
  sort_order: Generated<number>;
  status: Generated<"active" | "inactive">;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface SirssitemigSettingsTable {
  id: Generated<number>;
  setting_key: string;
  setting_value: string | null;
  setting_group: Generated<string>;
  updated_at: Generated<string>;
}

export interface SirssitemigStudentCouncilTable {
  id: Generated<number>;
  academic_year: string;
  name: string;
  role: Generated<string>;
  photo_image: Generated<string>;
  sort_order: Generated<number>;
  status: Generated<"active" | "inactive">;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface SirssitemigStudentCouncilYearsTable {
  id: Generated<number>;
  year_name: string;
  is_active: Generated<number>;
  sort_order: Generated<number>;
  created_at: Generated<string>;
}

export interface SirssitemigTemplatesTable {
  id: Generated<number>;
  slug: string;
  name: string;
  file_name: string;
  description: string | null;
  is_active: Generated<number>;
  created_at: Generated<string>;
}

export interface SirssitemigUsersTable {
  id: Generated<number>;
  username: string;
  email: string;
  password_hash: string;
  display_name: Generated<string>;
  role: Generated<string>;
  status: Generated<"active" | "inactive">;
  last_login: string | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface Database {
  sirssitemig_admission_enquiries: SirssitemigAdmissionEnquiriesTable;
  sirssitemig_blogs: SirssitemigBlogsTable;
  sirssitemig_blog_categories: SirssitemigBlogCategoriesTable;
  sirssitemig_gallery_albums: SirssitemigGalleryAlbumsTable;
  sirssitemig_gallery_photos: SirssitemigGalleryPhotosTable;
  sirssitemig_media: SirssitemigMediaTable;
  sirssitemig_menus: SirssitemigMenusTable;
  sirssitemig_menu_items: SirssitemigMenuItemsTable;
  sirssitemig_news_categories: SirssitemigNewsCategoriesTable;
  sirssitemig_news_events: SirssitemigNewsEventsTable;
  sirssitemig_pages: SirssitemigPagesTable;
  sirssitemig_partner_logos: SirssitemigPartnerLogosTable;
  sirssitemig_saioneers: SirssitemigSaioneersTable;
  sirssitemig_settings: SirssitemigSettingsTable;
  sirssitemig_student_council: SirssitemigStudentCouncilTable;
  sirssitemig_student_council_years: SirssitemigStudentCouncilYearsTable;
  sirssitemig_templates: SirssitemigTemplatesTable;
  sirssitemig_users: SirssitemigUsersTable;
}
