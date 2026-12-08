// Nội dung tĩnh của Landing v2.
// Giá, thời hạn, giao thức, vị trí, nguồn IP của từng nhóm sản phẩm tính từ API thật (xem pricing.ts).
// ⚠️ Số liệu hero (50.000+, 99,8%...) và danh sách quốc gia ở mục Vị trí vẫn là SỐ MẪU.
// ⚠️ Không nhắc tới "nhà cung cấp" trong copy (site con không được lộ NCC).

export type ProductKey = 'static' | 'rotate' | 'res-ip' | 'res-gb'

/** Đường dẫn (không kèm /lang) mà nút mua của từng sản phẩm trỏ tới. */
export const BUY_PATH: Record<ProductKey, string> = {
  static: '/proxy-tinh',
  rotate: '/proxy-xoay',
  'res-ip': '/proxy-tinh',
  'res-gb': '/proxy-xoay'
}

/** Đơn vị giá hiển thị sau con số. */
export const PRICE_UNIT: Record<ProductKey, string> = {
  static: '/ IP / ngày',
  rotate: '/ proxy / ngày',
  'res-ip': '/ IP / ngày',
  'res-gb': '/ GB'
}

export const PRODUCTS: {
  key: ProductKey
  icon: 'server' | 'rotate' | 'home' | 'db'
  name: string
  badge?: { text: string; kind: 'hot' | 'new' }
  desc: string

  /** "Băng thông không giới hạn" tự thêm vào cuối nếu mọi gói trong nhóm đều unlimited. */
  checks: string[]
  uses: string
  cta: string
}[] = [
  {
    key: 'static',
    icon: 'server',
    name: 'Proxy tĩnh',
    badge: { text: 'Chủ lực', kind: 'hot' },
    desc: 'Một IP datacenter cố định, riêng cho bạn trong suốt thời hạn thuê. Hợp để nuôi tài khoản và chạy ads lâu dài vì IP không đổi giữa các phiên đăng nhập.',
    checks: ['IP cố định suốt thời hạn', 'Gia hạn giữ nguyên IP', 'Hoàn tiền khi proxy lỗi'],
    uses: 'Facebook Ads, TikTok Shop, Shopee, nuôi tài khoản',
    cta: 'Mua proxy tĩnh'
  },
  {
    key: 'rotate',
    icon: 'rotate',
    name: 'Proxy xoay',
    desc: 'Giữ nguyên port, IP tự đổi theo chu kỳ hoặc khi bạn bấm xoay. Tool không cần cấu hình lại sau mỗi lần đổi IP.',
    checks: ['Xoay tự động theo chu kỳ', 'Bấm xoay thủ công', 'Xoay qua API'],
    uses: 'tạo tài khoản, chạy nhiều luồng, thu thập dữ liệu vừa',
    cta: 'Mua proxy xoay'
  },
  {
    key: 'res-ip',
    icon: 'home',
    name: 'Residential theo IP',
    desc: 'IP dân cư / ISP thật từ nhà mạng, cố định trong thời hạn thuê. Nền tảng tin như người dùng thật, hợp khi mỗi tài khoản cần một IP dân cư riêng.',
    checks: ['IP dân cư thật từ nhà mạng', 'IP cố định suốt thời hạn', 'Gia hạn giữ nguyên IP'],
    uses: 'nuôi tài khoản giá trị cao, tài khoản quảng cáo, đăng ký tài khoản mới',
    cta: 'Mua Residential theo IP'
  },
  {
    key: 'res-gb',
    icon: 'db',
    name: 'Residential theo GB',
    badge: { text: 'Mới', kind: 'new' },
    desc: 'Trả tiền theo dung lượng mua, IP dân cư tự xoay, chọn được quốc gia. Hợp khi cần rất nhiều IP mà không muốn trả theo từng IP.',
    checks: ['Tính tiền theo GB', 'IP dân cư tự xoay', 'Chọn quốc gia khi mua', 'Không giới hạn số IP'],
    uses: 'thu thập dữ liệu, kiểm tra quảng cáo, chạy rất nhiều luồng',
    cta: 'Mua Residential theo GB'
  }
]

type Cell = string | { t: string; y?: boolean; n?: boolean }

/** Bảng so sánh. Dòng `auto` lấy từ dữ liệu thật: nguồn IP, băng thông, giá. */
export const COMPARE: { label: string; cells?: Cell[]; auto?: 'source' | 'bandwidth' | 'price' }[] = [
  { label: 'Tính tiền theo', cells: ['IP × số ngày', 'Proxy × số ngày', 'IP × số ngày', 'Dung lượng (GB)'] },
  { label: 'Đổi IP', cells: ['Không, IP cố định', 'Theo chu kỳ hoặc thủ công', 'Không, IP cố định', 'Tự xoay'] },
  { label: 'Nguồn IP', auto: 'source' },
  { label: 'Băng thông', auto: 'bandwidth' },
  {
    label: 'Gia hạn giữ IP',
    cells: [{ t: 'Có', y: true }, { t: 'Không áp dụng', n: true }, { t: 'Có', y: true }, { t: 'Không áp dụng', n: true }]
  },
  { label: 'Độ tin cậy với nền tảng', cells: ['Tốt', 'Trung bình', 'Rất tốt', 'Rất tốt'] },
  {
    label: 'Dùng tốt nhất cho',
    cells: ['Nuôi tài khoản, ads', 'Tạo tài khoản, đa luồng', 'Tài khoản giá trị cao', 'Scraping, cần cực nhiều IP']
  },
  { label: 'Giá từ', auto: 'price' }
]

export const USE_CASES = [
  'Facebook Ads',
  'TikTok Shop',
  'Shopee & Lazada',
  'Nuôi tài khoản',
  'Google Ads',
  'Thu thập dữ liệu',
  'Kiểm tra SEO',
  'Trình duyệt antidetect'
]

// Logo tải từ trang chính thức của từng phần mềm (favicon), lưu tại public/images/landing/tools
export const TOOLS: [name: string, sub: string, logo: string][] = [
  ['GoLogin', 'Antidetect', '/images/landing/tools/gologin.png'],
  ['GemLogin', 'Antidetect', '/images/landing/tools/gemlogin.png'],
  ['Hidemyacc', 'Antidetect', '/images/landing/tools/hidemyacc.png'],
  ['AdsPower', 'Antidetect', '/images/landing/tools/adspower.png'],
  ['MoreLogin', 'Antidetect', '/images/landing/tools/morelogin.png'],
  ['Dolphin Anty', 'Antidetect', '/images/landing/tools/dolphin-anty.png'],
  ['Multilogin', 'Antidetect', '/images/landing/tools/multilogin.png'],
  ['Chrome / Firefox', 'Tiện ích proxy', '/images/landing/tools/chrome.png']
]

// Cờ vẽ bằng SVG (màu cờ quốc gia — không phải màu thương hiệu)
// lat/lon: vị trí chấm trên bản đồ (worldDots.ts)
export const LOCATIONS: { name: string; sub: string; flag: string; lat: number; lon: number }[] = [
  {
    name: 'Việt Nam',
    lat: 16.0,
    lon: 107.5,
    sub: 'Viettel · VNPT · FPT',
    flag: '<rect width="30" height="20" fill="#da251d"/><path d="M15 4l1.2 3.6h3.8l-3.1 2.2 1.2 3.7-3.1-2.3-3.1 2.3 1.2-3.7-3.1-2.2h3.8z" fill="#ff0"/>'
  },
  {
    name: 'Singapore',
    lat: 1.35,
    lon: 103.8,
    sub: 'Datacenter',
    flag: '<rect width="30" height="20" fill="#fff"/><rect width="30" height="10" fill="#ef3340"/><circle cx="7" cy="5" r="3" fill="#fff"/><circle cx="8.2" cy="5" r="3" fill="#ef3340"/>'
  },
  {
    name: 'Hoa Kỳ',
    lat: 39.0,
    lon: -98.0,
    sub: 'Datacenter · Residential',
    flag: '<rect width="30" height="20" fill="#fff"/><g fill="#b22234"><rect width="30" height="1.54"/><rect y="3.08" width="30" height="1.54"/><rect y="6.16" width="30" height="1.54"/><rect y="9.24" width="30" height="1.54"/><rect y="12.32" width="30" height="1.54"/><rect y="15.4" width="30" height="1.54"/><rect y="18.46" width="30" height="1.54"/></g><rect width="12" height="10.8" fill="#3c3b6e"/>'
  },
  {
    name: 'Nhật Bản',
    lat: 36.5,
    lon: 138.5,
    sub: 'Datacenter',
    flag: '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>'
  },
  {
    name: 'Thái Lan',
    lat: 15.0,
    lon: 100.8,
    sub: 'Residential',
    flag: '<rect width="30" height="20" fill="#a51931"/><rect y="3.3" width="30" height="13.4" fill="#f4f5f8"/><rect y="6.7" width="30" height="6.6" fill="#2d2a4a"/>'
  },
  {
    name: 'Anh',
    lat: 52.5,
    lon: -1.5,
    sub: 'Datacenter',
    flag: '<rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="3.4"/>'
  },
  {
    name: 'Đức',
    lat: 51.0,
    lon: 10.5,
    sub: 'Datacenter',
    flag: '<rect width="30" height="20" fill="#ffce00"/><rect width="30" height="13.3" fill="#d00"/><rect width="30" height="6.7" fill="#000"/>'
  },
  {
    name: 'Pháp',
    lat: 46.5,
    lon: 2.5,
    sub: 'Datacenter',
    flag: '<rect width="30" height="20" fill="#fff"/><rect width="10" height="20" fill="#002395"/><rect x="20" width="10" height="20" fill="#ed2939"/>'
  },
  {
    name: 'Indonesia',
    lat: -2.5,
    lon: 117.0,
    sub: 'Residential',
    flag: '<rect width="30" height="20" fill="#fff"/><rect width="30" height="10" fill="#ce1126"/>'
  },
  {
    name: 'Canada',
    lat: 56.0,
    lon: -106.0,
    sub: 'Datacenter',
    flag: '<rect width="30" height="20" fill="#fff"/><rect width="7.5" height="20" fill="#d80621"/><rect x="22.5" width="7.5" height="20" fill="#d80621"/><path d="M15 5l1 3h-2zM12.5 9h5l-2.5 5z" fill="#d80621"/>'
  }
]

export const FAQ: [string, string][] = [
  [
    'Proxy tĩnh và proxy xoay khác nhau thế nào?',
    'Proxy tĩnh giữ một IP cố định trong suốt thời hạn thuê, hợp để nuôi tài khoản. Proxy xoay tự đổi IP theo chu kỳ, hợp cho scraping và chạy nhiều luồng.'
  ],
  [
    'Residential nên chọn tính theo IP hay theo GB?',
    'Chọn theo IP khi bạn cần một số lượng IP cố định, ví dụ mỗi tài khoản một IP, và dùng nhiều dung lượng. Chọn theo GB khi bạn cần rất nhiều IP khác nhau nhưng mỗi lần dùng ít dữ liệu, như thu thập dữ liệu hoặc kiểm tra quảng cáo.'
  ],
  ['Hỗ trợ giao thức nào?', 'Hỗ trợ HTTP và SOCKS5, xác thực bằng user:pass.'],
  [
    'Thanh toán bằng cách nào?',
    'Chuyển khoản ngân hàng (cộng tiền tự động theo nội dung chuyển khoản), nạp USDT qua Binance, hoặc dùng mã voucher.'
  ],
  ['Proxy lỗi thì có được hoàn tiền không?', 'Có. Đơn mua hoặc gia hạn thất bại sẽ tự động hoàn về số dư tài khoản.'],
  [
    'Gia hạn có bị đổi IP không?',
    'Không, nếu gia hạn trước khi proxy hết hạn. IP, port và thông tin đăng nhập giữ nguyên.'
  ]
]
