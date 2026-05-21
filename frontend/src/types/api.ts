export type TravelItem = {
  id: number;
  name: string;
  category_raw: string;
  category_normalized: string;
  price: string;
  remark: string;
  shop_name: string;
  source: string;
  ytlink: string;
  thumbnail_url: string;
  thumbnail_mobile_url?: string | null;
  thumbnail_desktop_url?: string | null;
  custom_thumbnail_url?: string | null;
  has_custom_thumbnail?: boolean;
  youtube_channel_name?: string | null;
  youtube_title?: string | null;
  youtube_publish_date?: string | null;
  script?: string | null;
  catchtable_url?: string | null;
  google_map_pin_url?: string | null;
  naver_map_pin_url?: string | null;
  local_shop_name?: string | null;
  // new v2 fields
  rating?: string | null;
  location_summary?: string | null;
  continent?: string | null;
  country?: string | null;
  region?: string | null;
  district?: string | null;
  is_favorited?: boolean;
};

export type ItemListResponse = {
  total: number;
  page: number;
  size: number;
  items: TravelItem[];
};

export type CategoryFilterOption = {
  slug: string;
  label: string;
  label_zh_hant: string;
  count: number;
};

export type GeoFilterOption = {
  slug: string;
  label: string;
  count: number;
};

export type FilterMetadataResponse = {
  categories: CategoryFilterOption[];
  continents: GeoFilterOption[];
  countries: GeoFilterOption[];
  regions: GeoFilterOption[];
  districts: GeoFilterOption[];
};

export type ItemQueryParams = {
  q?: string;
  categories?: string[];
  category?: string;
  shop?: string;
  continent?: string;
  country?: string;
  region?: string;
  district?: string;
  page?: number;
  size?: number;
};
