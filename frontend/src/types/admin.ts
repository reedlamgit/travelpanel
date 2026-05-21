export type AdminTokenResponse = {
  access_token: string;
  token_type: string;
};

export type AdminProfile = {
  id: number;
  email: string;
  is_active: boolean;
};

export type AdminDashboardStats = {
  total_items: number;
  top_region: string | null;
  avg_rating: number | null;
  quality_percent: number;
};

export type BulkUploadRowError = {
  row: number;
  message: string;
};

export type BulkUploadDelimiter = "auto" | "tab" | "comma";

export type BulkUploadResponse = {
  success_count: number;
  error_count: number;
  errors: BulkUploadRowError[];
};

export type AdminItemDraft = {
  name: string;
  category_raw: string;
  price: string;
  remark: string;
  shop_name: string;
  local_shop_name: string;
  source: string;
  ytlink: string;
  youtube_channel_name: string;
  youtube_title: string;
  youtube_publish_date: string;
  script: string;
  catchtable_url: string;
  google_map_pin_url: string;
  naver_map_pin_url: string;
  rating: string;
  location_summary: string;
  continent: string;
  country: string;
  region: string;
  district: string;
  custom_thumbnail_path: string;
  custom_thumbnail_url: string;
  clear_custom_thumbnail: boolean;
};

export type AdminItemPayload = {
  name: string;
  category_raw: string;
  price: string;
  remark: string;
  shop_name: string;
  local_shop_name: string | null;
  source: string;
  ytlink: string;
  youtube_channel_name: string | null;
  youtube_title: string | null;
  youtube_publish_date: string | null;
  script: string | null;
  catchtable_url: string | null;
  google_map_pin_url: string | null;
  naver_map_pin_url: string | null;
  rating: number | null;
  location_summary: string | null;
  continent: string | null;
  country: string | null;
  region: string | null;
  district: string | null;
  custom_thumbnail_path?: string | null;
  clear_custom_thumbnail?: boolean;
};

export type AdminItemUpdatePayload = Partial<AdminItemPayload>;

export type ThumbnailUploadResponse = {
  thumbnail_path: string;
  thumbnail_url: string;
  thumbnail_mobile_url?: string | null;
  thumbnail_desktop_url?: string | null;
};

export type YouTubeIntakeItem = {
  id: number;
  youtube_video_id: string;
  url: string;
  title: string;
  description: string | null;
  channel_name: string | null;
  publish_date: string | null;
  playlist_id: string | null;
  playlist_title: string | null;
  source_url: string;
  use_in_platform: boolean;
  created_at: string;
  updated_at: string;
};

export type YouTubeIntakePayload = {
  youtube_video_id: string;
  url: string;
  title: string;
  description: string | null;
  channel_name: string | null;
  publish_date: string | null;
  playlist_id: string | null;
  playlist_title: string | null;
  source_url?: string | null;
  use_in_platform: boolean;
};

export type YouTubeIntakeUpdatePayload = Partial<YouTubeIntakePayload>;

export type YouTubeIntakeListResponse = {
  total: number;
  page: number;
  size: number;
  items: YouTubeIntakeItem[];
};

export type YouTubeIntakeImportResponse = {
  imported_count: number;
  skipped_count: number;
  error_count: number;
  errors: Array<{ url: string; message: string }>;
  items: YouTubeIntakeItem[];
  skipped_items: YouTubeIntakeItem[];
};
