// Nội dung tĩnh của Landing v2.
// ⚠️ Giá / số liệu dưới đây là SỐ MẪU — cần thay bằng dữ liệu thật (API giá) trước khi đưa page này thành trang chủ.
// ⚠️ Không nhắc tới "nhà cung cấp" trong copy (site con không được lộ NCC).

export type ProductKey = 'static' | 'rotate' | 'res-ip' | 'res-gb'

/** Đường dẫn (không kèm /lang) mà nút mua của từng sản phẩm trỏ tới. */
export const BUY_PATH: Record<ProductKey, string> = {
  static: '/proxy-tinh',
  rotate: '/proxy-xoay',
  'res-ip': '/proxy-xoay',
  'res-gb': '/proxy-xoay'
}

export const PRODUCTS: {
  key: ProductKey
  icon: 'server' | 'rotate' | 'home' | 'db'
  name: string
  badge?: { text: string; kind: 'hot' | 'new' }
  from: string
  types: string[]
  desc: string
  checks: string[]
  uses: string
  price: string
  unit: string
  specs: [string, string][]
  cta: string
}[] = [
  {
    key: 'static',
    icon: 'server',
    name: 'Proxy tĩnh',
    badge: { text: 'Chủ lực', kind: 'hot' },
    from: 'từ 3.000đ / IP / ngày',
    types: ['IPv4', 'IPv6', 'Datacenter', 'Residential'],
    desc: 'Một IP cố định, riêng cho bạn trong suốt thời hạn thuê. Hợp để nuôi tài khoản và chạy ads lâu dài vì IP không đổi giữa các phiên đăng nhập.',
    checks: ['IP riêng, không chia sẻ', 'Băng thông không giới hạn', 'Gia hạn giữ nguyên IP', 'Hoàn tiền khi proxy lỗi'],
    uses: 'Facebook Ads, TikTok Shop, Shopee, nuôi tài khoản',
    price: '3.000đ',
    unit: '/ IP / ngày',
    specs: [
      ['Giao thức', 'HTTP · SOCKS5'],
      ['Xác thực', 'user:pass'],
      ['Thời hạn', '1 · 7 · 30 ngày'],
      ['Vị trí', 'VN + 30 quốc gia']
    ],
    cta: 'Mua proxy tĩnh'
  },
  {
    key: 'rotate',
    icon: 'rotate',
    name: 'Proxy xoay',
    from: 'từ 35.000đ / ngày',
    types: ['IPv4', 'Datacenter'],
    desc: 'Giữ nguyên port, IP tự đổi theo chu kỳ bạn đặt hoặc khi bạn bấm xoay. Tool không cần cấu hình lại sau mỗi lần đổi IP.',
    checks: ['Xoay theo lịch 5–30 phút', 'Bấm xoay thủ công', 'Xoay qua API', 'Băng thông không giới hạn'],
    uses: 'tạo tài khoản, chạy nhiều luồng, thu thập dữ liệu vừa',
    price: '35.000đ',
    unit: '/ ngày',
    specs: [
      ['Giao thức', 'HTTP · SOCKS5'],
      ['Chu kỳ xoay', '5 · 10 · 30 phút'],
      ['Thời hạn', '1 · 7 · 30 ngày'],
      ['Vị trí', 'Việt Nam']
    ],
    cta: 'Mua proxy xoay'
  },
  {
    key: 'res-ip',
    icon: 'home',
    name: 'Residential theo IP',
    badge: { text: 'Mới', kind: 'new' },
    from: 'từ 450đ / IP',
    types: ['Residential', 'Tính theo IP'],
    desc: 'IP dân cư thật từ nhà mạng, mua theo số lượng IP. Mỗi IP là một kết nối riêng, hợp khi cần mỗi tài khoản một IP dân cư.',
    checks: ['IP dân cư thật', 'Băng thông không giới hạn', 'Chọn quốc gia', 'Giá giảm theo số lượng'],
    uses: 'nuôi tài khoản số lượng lớn, đăng ký tài khoản mới',
    price: '450đ',
    unit: '/ IP',
    specs: [
      ['Giao thức', 'HTTP · SOCKS5'],
      ['Gói', '100 – 5.000 IP'],
      ['Băng thông', 'Không giới hạn'],
      ['Vị trí', 'Theo quốc gia']
    ],
    cta: 'Mua Residential theo IP'
  },
  {
    key: 'res-gb',
    icon: 'db',
    name: 'Residential theo GB',
    badge: { text: 'Mới', kind: 'new' },
    from: 'từ 13.000đ / GB',
    types: ['Residential', 'Tính theo GB'],
    desc: 'Trả tiền theo dung lượng đã dùng, số IP không giới hạn. Mỗi request có thể ra một IP mới, hoặc giữ IP trong một phiên bằng sticky session.',
    checks: ['Xoay IP mỗi request', 'Sticky session', 'Không giới hạn số IP', 'Chọn quốc gia'],
    uses: 'thu thập dữ liệu, kiểm tra quảng cáo, chạy rất nhiều luồng',
    price: '13.000đ',
    unit: '/ GB',
    specs: [
      ['Giao thức', 'HTTP · SOCKS5'],
      ['Gói', '5 – 500 GB'],
      ['Hạn dùng', '30 ngày'],
      ['Vị trí', 'Theo quốc gia']
    ],
    cta: 'Mua Residential theo GB'
  }
]

type Cell = string | { t: string; y?: boolean; n?: boolean }

export const COMPARE: { label: string; cells: Cell[]; price?: boolean }[] = [
  { label: 'Tính tiền theo', cells: ['IP × số ngày', 'Proxy × số ngày', 'Số lượng IP', 'Dung lượng (GB)'] },
  { label: 'Đổi IP', cells: ['Không, IP cố định', 'Theo chu kỳ hoặc thủ công', 'Mỗi IP một kết nối', 'Mỗi request'] },
  { label: 'Nguồn IP', cells: ['Datacenter · Residential', 'Datacenter', 'Dân cư thật', 'Dân cư thật'] },
  {
    label: 'Băng thông',
    cells: [{ t: 'Không giới hạn', y: true }, { t: 'Không giới hạn', y: true }, { t: 'Không giới hạn', y: true }, 'Theo gói GB']
  },
  {
    label: 'Gia hạn giữ IP',
    cells: [{ t: 'Có', y: true }, { t: 'Không áp dụng', n: true }, { t: 'Không áp dụng', n: true }, { t: 'Không áp dụng', n: true }]
  },
  { label: 'Độ tin cậy với nền tảng', cells: ['Tốt', 'Trung bình', 'Rất tốt', 'Rất tốt'] },
  {
    label: 'Dùng tốt nhất cho',
    cells: ['Nuôi tài khoản, ads', 'Tạo tài khoản, đa luồng', 'Nhiều tài khoản, mỗi cái một IP', 'Scraping, cần cực nhiều IP']
  },
  { label: 'Giá từ', cells: ['3.000đ / IP / ngày', '35.000đ / ngày', '450đ / IP', '13.000đ / GB'], price: true }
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

export const TOOLS: [string, string][] = [
  ['GoLogin', 'Antidetect'],
  ['GenLogin', 'Antidetect'],
  ['Hidemyacc', 'Antidetect'],
  ['AdsPower', 'Antidetect'],
  ['MoreLogin', 'Antidetect'],
  ['Dolphin Anty', 'Antidetect'],
  ['Multilogin', 'Antidetect'],
  ['Chrome / Firefox', 'Tiện ích proxy']
]

// Cờ vẽ bằng SVG (màu cờ quốc gia — không phải màu thương hiệu)
export const LOCATIONS: { name: string; sub: string; flag: string }[] = [
  {
    name: 'Việt Nam',
    sub: 'Viettel · VNPT · FPT',
    flag: '<rect width="30" height="20" fill="#da251d"/><path d="M15 4l1.2 3.6h3.8l-3.1 2.2 1.2 3.7-3.1-2.3-3.1 2.3 1.2-3.7-3.1-2.2h3.8z" fill="#ff0"/>'
  },
  {
    name: 'Singapore',
    sub: 'Datacenter',
    flag: '<rect width="30" height="20" fill="#fff"/><rect width="30" height="10" fill="#ef3340"/><circle cx="7" cy="5" r="3" fill="#fff"/><circle cx="8.2" cy="5" r="3" fill="#ef3340"/>'
  },
  {
    name: 'Hoa Kỳ',
    sub: 'Datacenter · Residential',
    flag: '<rect width="30" height="20" fill="#fff"/><g fill="#b22234"><rect width="30" height="1.54"/><rect y="3.08" width="30" height="1.54"/><rect y="6.16" width="30" height="1.54"/><rect y="9.24" width="30" height="1.54"/><rect y="12.32" width="30" height="1.54"/><rect y="15.4" width="30" height="1.54"/><rect y="18.46" width="30" height="1.54"/></g><rect width="12" height="10.8" fill="#3c3b6e"/>'
  },
  { name: 'Nhật Bản', sub: 'Datacenter', flag: '<rect width="30" height="20" fill="#fff"/><circle cx="15" cy="10" r="6" fill="#bc002d"/>' },
  {
    name: 'Thái Lan',
    sub: 'Residential',
    flag: '<rect width="30" height="20" fill="#a51931"/><rect y="3.3" width="30" height="13.4" fill="#f4f5f8"/><rect y="6.7" width="30" height="6.6" fill="#2d2a4a"/>'
  },
  {
    name: 'Anh',
    sub: 'Datacenter',
    flag: '<rect width="30" height="20" fill="#012169"/><path d="M0 0l30 20M30 0L0 20" stroke="#fff" stroke-width="4"/><path d="M0 0l30 20M30 0L0 20" stroke="#c8102e" stroke-width="1.6"/><path d="M15 0v20M0 10h30" stroke="#fff" stroke-width="6"/><path d="M15 0v20M0 10h30" stroke="#c8102e" stroke-width="3.4"/>'
  },
  {
    name: 'Đức',
    sub: 'Datacenter',
    flag: '<rect width="30" height="20" fill="#ffce00"/><rect width="30" height="13.3" fill="#d00"/><rect width="30" height="6.7" fill="#000"/>'
  },
  {
    name: 'Pháp',
    sub: 'Datacenter',
    flag: '<rect width="30" height="20" fill="#fff"/><rect width="10" height="20" fill="#002395"/><rect x="20" width="10" height="20" fill="#ed2939"/>'
  },
  { name: 'Indonesia', sub: 'Residential', flag: '<rect width="30" height="20" fill="#fff"/><rect width="30" height="10" fill="#ce1126"/>' },
  {
    name: 'Canada',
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
  ['Gia hạn có bị đổi IP không?', 'Không, nếu gia hạn trước khi proxy hết hạn. IP, port và thông tin đăng nhập giữ nguyên.']
]
