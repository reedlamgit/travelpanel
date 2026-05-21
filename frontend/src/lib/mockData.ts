import type {
  CategoryFilterOption,
  FilterMetadataResponse,
  ItemListResponse,
  ItemQueryParams,
  TravelItem,
} from "../types/api";

const MOCK_CATEGORY_DEFINITIONS: Omit<CategoryFilterOption, "count">[] = [
  { slug: "food-dining", label: "Food & Dining", label_zh_hant: "美食餐飲" },
  { slug: "snacks-souvenirs", label: "Snacks & Souvenirs", label_zh_hant: "零食伴手禮" },
  { slug: "fashion-apparel", label: "Fashion & Apparel", label_zh_hant: "服飾穿搭" },
  { slug: "accessories-bags", label: "Accessories & Bags", label_zh_hant: "配件包款" },
  { slug: "beauty-wellness", label: "Beauty & Wellness", label_zh_hant: "美妝保健" },
  { slug: "home-lifestyle", label: "Home & Lifestyle", label_zh_hant: "居家生活" },
  { slug: "attractions-experiences", label: "Attractions & Experiences", label_zh_hant: "景點體驗" },
];

const MOCK_ITEMS: TravelItem[] = [
    {
      id: 1,
      name: "醬油蟹醬 (Ganjang Gejang)",
      category_raw: "美食料理",
      category_normalized: "food-dining",
      price: "約 30,000 - 50,000 韓元",
      remark: "被譽為偷飯賊，口感細滑，適合配拳頭飯與海苔一起吃。",
      shop_name: "花蟹世界 (Kkotge Segye)",
      local_shop_name: "꽃게세계",
      source: "一隻阿圓推薦第一餐",
      ytlink: "https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=312s",
      thumbnail_url: "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      youtube_channel_name: "Travel Seoul Eats",
      youtube_publish_date: "2026-04-20",
      catchtable_url: "https://www.catchtable.net/demo-kkotge",
      google_map_pin_url: "https://maps.google.com/?q=Kkotge+Segye",
      naver_map_pin_url: "https://map.naver.com/p/demo-kkotge",
      rating: "NA",
      location_summary: "Seongsu, Seoul",
      continent: "asia",
      country: "south-korea",
      region: "seoul",
      district: "seongsu",
      is_favorited: false,
    },
    {
      id: 2,
      name: "Gentle Monster 太陽眼鏡 (Karina 聯名款)",
      category_raw: "時尚配件/遮陽",
      category_normalized: "accessories-bags",
      price: "約 280,000 - 350,000 韓元",
      remark: "帶有設計感的紫羅蘭色系，附贈質感收納小袋。",
      shop_name: "Gentle Monster (弘大旗艦店)",
      local_shop_name: "젠틀몬스터 홍대",
      source: "瑪利亞選購聯名款",
      ytlink: "https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=932s",
      thumbnail_url: "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      youtube_channel_name: "Seoul Fashion Scout",
      youtube_publish_date: "2026-03-12",
      google_map_pin_url: "https://maps.google.com/?q=Gentle+Monster+Hongdae",
      naver_map_pin_url: "https://map.naver.com/p/demo-gm-hongdae",
      rating: "4.7",
      location_summary: "Hongdae, Seoul",
      continent: "asia",
      country: "south-korea",
      region: "seoul",
      district: "hongdae",
      is_favorited: false,
    },
    {
      id: 3,
      name: "高千穗峽划船",
      category_raw: "觀光體驗",
      category_normalized: "attractions-experiences",
      price: "現場票價依季節調整",
      remark: "經典景觀體驗，適合作為半日行程核心亮點。",
      shop_name: "高千穗峽划船預約處",
      local_shop_name: "高千穂峡貸しボート",
      source: "旅遊體驗精選",
      ytlink: "https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=1200s",
      thumbnail_url: "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      youtube_channel_name: "Kyushu Escape Notes",
      youtube_publish_date: "2025-11-02",
      google_map_pin_url: "https://maps.google.com/?q=Takachiho+Boat+Rental",
      rating: "4.9",
      location_summary: "Takachiho, Miyazaki",
      continent: "asia",
      country: "japan",
      region: "kyushu",
      district: "takachiho",
      is_favorited: false,
    },
    {
      id: 4,
      name: "東京車站焦糖奶油夾心餅",
      category_raw: "伴手禮 (甜點)",
      category_normalized: "snacks-souvenirs",
      price: "約 1,080 日圓",
      remark: "酥脆薄餅夾入焦糖奶油，適合作為旅程尾聲的手信清單。",
      shop_name: "NewYork Perfect Cheese",
      local_shop_name: "ニューヨークパーフェクトチーズ",
      source: "東京站伴手禮巡禮",
      ytlink: "https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=1440s",
      thumbnail_url: "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      youtube_channel_name: "Tokyo Station Snacks",
      youtube_publish_date: "2026-01-28",
      google_map_pin_url: "https://maps.google.com/?q=NewYork+Perfect+Cheese+Tokyo",
      rating: "4.6",
      location_summary: "Marunouchi, Tokyo",
      continent: "asia",
      country: "japan",
      region: "kanto",
      district: "marunouchi",
      is_favorited: false,
    },
    {
      id: 5,
      name: "Aesop 香氛與手部護理組",
      category_raw: "室內噴霧、手部保養、衣物除味",
      category_normalized: "beauty-wellness",
      price: "約 95,000 韓元",
      remark: "香氣層次溫柔乾淨，適合當作旅途中提升生活感的補給。",
      shop_name: "Aesop Hannam",
      local_shop_name: "이솝 한남",
      source: "漢南洞生活選品",
      ytlink: "https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=1640s",
      thumbnail_url: "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      youtube_channel_name: "Seoul Lifestyle Edit",
      youtube_publish_date: "2026-02-16",
      google_map_pin_url: "https://maps.google.com/?q=Aesop+Hannam",
      naver_map_pin_url: "https://map.naver.com/p/demo-aesop-hannam",
      rating: "4.8",
      location_summary: "Hannam, Seoul",
      continent: "asia",
      country: "south-korea",
      region: "seoul",
      district: "hannam",
      is_favorited: true,
    },
    {
      id: 6,
      name: "Blue Bottle 旅行隨行杯",
      category_raw: "居家生活用品",
      category_normalized: "home-lifestyle",
      price: "約 4,800 日圓",
      remark: "極簡杯型與柔霧塗裝讓咖啡周邊也成了旅行紀念品。",
      shop_name: "Blue Bottle Shibuya Cafe",
      local_shop_name: "ブルーボトル 渋谷カフェ",
      source: "澀谷早晨散步",
      ytlink: "https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=1812s",
      thumbnail_url: "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      youtube_channel_name: "Tokyo Morning Routes",
      youtube_publish_date: "2025-12-08",
      google_map_pin_url: "https://maps.google.com/?q=Blue+Bottle+Shibuya",
      rating: "4.5",
      location_summary: "Shibuya, Tokyo",
      continent: "asia",
      country: "japan",
      region: "kanto",
      district: "shibuya",
      is_favorited: false,
    },
    {
      id: 7,
      name: "Mardi Mercredi 經典衛衣",
      category_raw: "流行服飾購物",
      category_normalized: "fashion-apparel",
      price: "約 89,000 韓元",
      remark: "配色俐落、版型寬鬆，是首爾街頭感很強的一件旅行戰利品。",
      shop_name: "Mardi Mercredi Flagship",
      local_shop_name: "마르디 메크르디 플래그십",
      source: "首爾品牌掃街",
      ytlink: "https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=1988s",
      thumbnail_url: "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      youtube_channel_name: "Seoul Brand Walk",
      youtube_publish_date: "2026-04-03",
      google_map_pin_url: "https://maps.google.com/?q=Mardi+Mercredi+Flagship",
      naver_map_pin_url: "https://map.naver.com/p/demo-mardi",
      rating: "4.4",
      location_summary: "Garosu-gil, Seoul",
      continent: "asia",
      country: "south-korea",
      region: "seoul",
      district: "garosu-gil",
      is_favorited: false,
    },
    {
      id: 8,
      name: "鎌倉海岸晨間散策",
      category_raw: "觀光景點",
      category_normalized: "attractions-experiences",
      price: "免費",
      remark: "海風、電車與老街的節奏很適合排成一個舒服的半日行程。",
      shop_name: "鎌倉高校前周邊",
      local_shop_name: "鎌倉高校前",
      source: "關東近郊一日旅行",
      ytlink: "https://www.youtube.com/watch?v=wNCOdyiJ_bE&t=2210s",
      thumbnail_url: "https://img.youtube.com/vi/wNCOdyiJ_bE/hqdefault.jpg",
      youtube_channel_name: "Kanto Day Trips",
      youtube_publish_date: "2025-10-18",
      google_map_pin_url: "https://maps.google.com/?q=Kamakura+Koko+Mae",
      rating: "4.8",
      location_summary: "Kamakura, Kanagawa",
      continent: "asia",
      country: "japan",
      region: "kanto",
      district: "kamakura",
      is_favorited: false,
    },
];

function normalizeSearchValue(value: string | undefined): string {
  return value?.trim().toLocaleLowerCase() ?? "";
}

function matchesQuery(item: TravelItem, query: string): boolean {
  if (!query) return true;

  return [item.name, item.shop_name, item.remark, item.source].some((field) =>
    field.toLocaleLowerCase().includes(query),
  );
}

export function getMockFilters(): FilterMetadataResponse {
  const counts = new Map<string, number>();
  const countryCounts = new Map<string, number>();
  const regionCounts = new Map<string, number>();
  const districtCounts = new Map<string, number>();
  for (const item of MOCK_ITEMS) {
    counts.set(item.category_normalized, (counts.get(item.category_normalized) ?? 0) + 1);
    if (item.country) {
      countryCounts.set(item.country, (countryCounts.get(item.country) ?? 0) + 1);
    }
    if (item.region) {
      regionCounts.set(item.region, (regionCounts.get(item.region) ?? 0) + 1);
    }
    if (item.district) {
      districtCounts.set(item.district, (districtCounts.get(item.district) ?? 0) + 1);
    }
  }

  return {
    categories: MOCK_CATEGORY_DEFINITIONS.map((category) => ({
      ...category,
      count: counts.get(category.slug) ?? 0,
    })),
    continents: [],
    countries: Array.from(countryCounts.entries()).map(([slug, count]) => ({
      slug,
      label: slug.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()),
      count,
    })),
    regions: Array.from(regionCounts.entries()).map(([slug, count]) => ({
      slug,
      label: slug.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()),
      count,
    })),
    districts: Array.from(districtCounts.entries()).map(([slug, count]) => ({
      slug,
      label: slug.replace(/-/g, " ").replace(/\b\w/g, (char) => char.toUpperCase()),
      count,
    })),
  };
}

export function getMockItems(params: ItemQueryParams): ItemListResponse {
  const query = normalizeSearchValue(params.q);
  const shop = normalizeSearchValue(params.shop);
  const categories = (params.categories ?? [])
    .map((value) => value.trim())
    .filter(Boolean);
  const category = params.category?.trim();
  const normalizedCategories =
    categories.length > 0 ? categories : category ? [category] : [];
  const country = params.country?.trim();
  const region = params.region?.trim();
  const district = params.district?.trim();
  const page = params.page ?? 1;
  const size = params.size ?? 12;

  const filteredItems = MOCK_ITEMS.filter((item) => {
    if (
      normalizedCategories.length > 0 &&
      !normalizedCategories.includes(item.category_normalized)
    ) {
      return false;
    }

    if (!matchesQuery(item, query)) {
      return false;
    }

    if (shop && !item.shop_name.toLocaleLowerCase().includes(shop)) {
      return false;
    }

    if (country && item.country !== country) {
      return false;
    }

    if (region && item.region !== region) {
      return false;
    }

    if (district && item.district !== district) {
      return false;
    }

    return true;
  });

  const offset = (page - 1) * size;

  return {
    total: filteredItems.length,
    page,
    size,
    items: filteredItems.slice(offset, offset + size),
  };
}

export function getMockItem(itemId: number): TravelItem | null {
  return MOCK_ITEMS.find((item) => item.id === itemId) ?? null;
}
