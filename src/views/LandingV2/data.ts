// Dữ liệu tĩnh (không phải chữ) của Landing v2: key, icon, đường dẫn, logo, cờ, toạ độ.
// Mọi chữ hiển thị (vi/en) nằm ở i18n.ts. Giá, thông số sản phẩm tính từ API thật (pricing.ts).
// ⚠️ Danh sách quốc gia ở mục Vị trí vẫn là SỐ MẪU.

export type ProductKey = 'static' | 'rotate' | 'res-ip' | 'res-gb'

/** Đường dẫn (không kèm /lang) mà nút mua của từng sản phẩm trỏ tới. */
export const BUY_PATH: Record<ProductKey, string> = {
  static: '/proxy-tinh',
  rotate: '/proxy-xoay',
  'res-ip': '/proxy-tinh',
  'res-gb': '/proxy-xoay'
}

/** Thứ tự tab sản phẩm + cột bảng so sánh (cells trong i18n.ts theo đúng thứ tự này). */
export const PRODUCTS: { key: ProductKey; icon: 'server' | 'rotate' | 'home' | 'db'; badge?: 'hot' | 'new' }[] = [
  { key: 'static', icon: 'server', badge: 'hot' },
  { key: 'rotate', icon: 'rotate' },
  { key: 'res-ip', icon: 'home' },
  { key: 'res-gb', icon: 'db', badge: 'new' }
]

// Logo tải từ trang chính thức của từng phần mềm (favicon), lưu tại public/images/landing/tools
export const TOOLS: [name: string, sub: 'antidetect' | 'extension', logo: string][] = [
  ['GoLogin', 'antidetect', '/images/landing/tools/gologin.png'],
  ['GemLogin', 'antidetect', '/images/landing/tools/gemlogin.png'],
  ['Hidemyacc', 'antidetect', '/images/landing/tools/hidemyacc.png'],
  ['AdsPower', 'antidetect', '/images/landing/tools/adspower.png'],
  ['MoreLogin', 'antidetect', '/images/landing/tools/morelogin.png'],
  ['Dolphin Anty', 'antidetect', '/images/landing/tools/dolphin-anty.png'],
  ['Multilogin', 'antidetect', '/images/landing/tools/multilogin.png'],
  ['Chrome / Firefox', 'extension', '/images/landing/tools/chrome.png']
]

// Cờ vẽ bằng SVG (màu cờ quốc gia — không phải màu thương hiệu)
// lat/lon: vị trí chấm trên bản đồ (worldDots.ts)
export type CountryCode = 'vn' | 'sg' | 'us' | 'jp' | 'th' | 'gb' | 'de' | 'fr' | 'id' | 'ca'

// Tên + mô tả từng nước: i18n.ts (locations.countries[code])
export const LOCATIONS: { code: CountryCode; flag: string; lat: number; lon: number }[] = [
  {
    code: 'vn',
    lat: 16.0,
    lon: 107.5,
    flag: '<rect width="30" height="20" fill="#da251d"/><path d="M15 4l1.2 3.6h3.8l-3.1 2.2 1.2 3.7-3.1-2.3-3.1 2.3 1.2-3.7-3.1-2.2h3.8z" fill="#ff0"/>'
  },
  {
    code: 'sg',
    lat: 1.35,
    lon: 103.8,
    flag: '<rect width="30" height="20" fill="#fff"/><rect width="30" height="10" fill="#ef3340"/><circle cx="7" cy="5" r="3" fill="#fff"/><circle cx="8.2" cy="5" r="3" fill="#ef3340"/>'
  },
  {
    code: 'us',
    lat: 39.0,
    lon: -98.0,
    flag: '<rect width="30" height="20" fill="#fff"/><g fill="#b22234"><rect width="30" height="1.54"/><rect y="3.08" width="30" height="1.54"/><rect y="6.16" width="30" height="1.54"/><rect y="9.24" width="30" height="1.54"/><rect y="12.32" width="30" height="1.54"/><rect y="15.4" width="30" height="1.54"/><rect y="18.46" width="30" height="1.54"/></g><rect width="12" height="10.8" fill="#3c3b6e"/>'
  },
  {
    code: 'jp',
    lat: 36.5,
    lon: 138.5,
    flag: '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>'
  },
  {
    code: 'th',
    lat: 15.0,
    lon: 100.8,
    flag: '<rect width="30" height="20" fill="#a51931"/><rect y="3.3" width="30" height="13.4" fill="#f4f5f8"/><rect y="6.7" width="30" height="6.6" fill="#2d2a4a"/>'
  },
  {
    code: 'gb',
    lat: 52.5,
    lon: -1.5,
    flag: '<rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="3.4"/>'
  },
  {
    code: 'de',
    lat: 51.0,
    lon: 10.5,
    flag: '<rect width="30" height="20" fill="#ffce00"/><rect width="30" height="13.3" fill="#d00"/><rect width="30" height="6.7" fill="#000"/>'
  },
  {
    code: 'fr',
    lat: 46.5,
    lon: 2.5,
    flag: '<rect width="30" height="20" fill="#fff"/><rect width="10" height="20" fill="#002395"/><rect x="20" width="10" height="20" fill="#ed2939"/>'
  },
  {
    code: 'id',
    lat: -2.5,
    lon: 117.0,
    flag: '<rect width="30" height="20" fill="#fff"/><rect width="30" height="10" fill="#ce1126"/>'
  },
  {
    code: 'ca',
    lat: 56.0,
    lon: -106.0,
    flag: '<rect width="30" height="20" fill="#fff"/><rect width="7.5" height="20" fill="#d80621"/><rect x="22.5" width="7.5" height="20" fill="#d80621"/><path d="M15 5l1 3h-2zM12.5 9h5l-2.5 5z" fill="#d80621"/>'
  }
]
