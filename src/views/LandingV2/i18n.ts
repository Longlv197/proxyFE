// Từ điển Landing v2 (vi + en). Chọn theo `lang` của URL ngay từ server (page.tsx truyền xuống),
// nên trang /en render tiếng Anh từ đầu — không nháy tiếng Việt như react-i18next (đổi ngôn ngữ sau mount).
// Ngôn ngữ khác (cn, ko, ja) dùng bản tiếng Anh.
// ⚠️ Không nhắc tới "nhà cung cấp" trong copy (site con không được lộ NCC).

import type { CountryCode, ProductKey } from './data'

export type LandingLang = 'vi' | 'en'

export const toLandingLang = (lang?: string): LandingLang => (lang === 'vi' ? 'vi' : 'en')

type Cell = string | { t: string; y?: boolean; n?: boolean }

type ProductCopy = {
  name: string
  summary: string
  badge?: string
  desc: string
  checks: string[]
  uses: string
  cta: string
}

const vi = {
  meta: {
    title: 'Mua proxy tĩnh, proxy xoay & Residential giá rẻ',
    description:
      'Proxy tĩnh, proxy xoay IPv4, IPv6 và Residential tại Việt Nam và nhiều quốc gia. Nạp tiền tự động, nhận proxy ngay, gia hạn giữ nguyên IP.'
  },
  nav: {
    static: 'Proxy tĩnh',
    residential: 'Residential',
    how: 'Cách mua',
    pricing: 'Bảng giá',
    locations: 'Vị trí',
    api: 'API',
    reseller: 'Đại lý',
    faq: 'Hỏi đáp',
    login: 'Đăng nhập',
    start: 'Bắt đầu',
    dashboard: 'Vào trang quản lý',
    openMenu: 'Mở menu',
    closeMenu: 'Đóng menu',
    mobileMenu: 'Menu di động',
    home: (name: string) => `${name} trang chủ`,
    switchLang: 'Switch to English'
  },
  skipToContent: 'Chuyển đến nội dung chính',
  hero: {
    protocols: 'IPv4 / IPv6 · HTTP / SOCKS5',
    h1: 'Proxy tĩnh, proxy xoay',
    h1Em: 'và Residential',
    sub: 'Chọn IPv4, IPv6 hoặc Residential tại Việt Nam và nhiều quốc gia. Nhận proxy sau khi thanh toán và quản lý đơn hàng trên dashboard.',
    see: 'Xem gói proxy',
    check: 'Kiểm tra proxy',

    // Số liệu mẫu — admin thay bằng số thật ở Cài đặt site → Landing Page → Landing mới → Hero
    stats: [
      ['5.000+', 'khách hàng đang dùng'],
      ['1,2 triệu+', 'proxy đã cấp phát'],
      ['99,9%', 'thời gian hoạt động'],
      ['24/7', 'hỗ trợ qua ticket']
    ] as [string, string][],
    statsLabel: 'Số liệu nổi bật',
    demo: {
      title: 'Trải nghiệm proxy minh họa',
      sampleIp: 'IP minh họa',
      retained: 'IP giữ nguyên',
      rotated: 'IP đã đổi',
      reconnect: 'Kết nối lại',
      rotate: 'Thử xoay IP',
      viewPlan: 'Xem gói này'
    }
  },
  products: {
    kicker: 'Sản phẩm',
    h2: 'So sánh và chọn gói proxy',
    p: 'Chọn proxy theo cách bạn dùng IP và cách tính tiền. Xem bảng so sánh để đối chiếu các gói.',
    tablist: 'Loại proxy',
    items: {
      static: {
        name: 'Proxy tĩnh',
        summary: 'Giữ nguyên IP',
        badge: 'Chủ lực',
        desc: 'Một IP datacenter cố định, riêng cho bạn trong suốt thời hạn thuê. Hợp để nuôi tài khoản và chạy ads lâu dài vì IP không đổi giữa các phiên đăng nhập.',
        checks: ['IP cố định suốt thời hạn', 'Gia hạn giữ nguyên IP', 'Hoàn tiền khi proxy lỗi'],
        uses: 'Facebook Ads, TikTok Shop, Shopee, nuôi tài khoản',
        cta: 'Mua proxy tĩnh'
      },
      rotate: {
        name: 'Proxy xoay',
        summary: 'Đổi IP theo lịch hoặc thủ công',
        desc: 'Giữ nguyên port, IP tự đổi theo chu kỳ hoặc khi bạn bấm xoay. Tool không cần cấu hình lại sau mỗi lần đổi IP.',
        checks: ['Xoay tự động theo chu kỳ', 'Bấm xoay thủ công', 'Xoay qua API'],
        uses: 'tạo tài khoản, chạy nhiều luồng, thu thập dữ liệu vừa',
        cta: 'Mua proxy xoay'
      },
      'res-ip': {
        name: 'Residential theo IP',
        summary: 'IP dân cư cố định',
        desc: 'IP dân cư / ISP thật từ nhà mạng, cố định trong thời hạn thuê. Nền tảng tin như người dùng thật, hợp khi mỗi tài khoản cần một IP dân cư riêng.',
        checks: ['IP dân cư thật từ nhà mạng', 'IP cố định suốt thời hạn', 'Gia hạn giữ nguyên IP'],
        uses: 'nuôi tài khoản giá trị cao, tài khoản quảng cáo, đăng ký tài khoản mới',
        cta: 'Mua Residential theo IP'
      },
      'res-gb': {
        name: 'Residential theo GB',
        summary: 'IP dân cư tự xoay, tính theo dung lượng',
        badge: 'Mới',
        desc: 'Trả tiền theo dung lượng mua, IP dân cư tự xoay, chọn được quốc gia. Hợp khi cần rất nhiều IP mà không muốn trả theo từng IP.',
        checks: ['Tính tiền theo GB', 'IP dân cư tự xoay', 'Chọn quốc gia khi mua', 'Không giới hạn số IP'],
        uses: 'thu thập dữ liệu, kiểm tra quảng cáo, chạy rất nhiều luồng',
        cta: 'Mua Residential theo GB'
      }
    } as Record<ProductKey, ProductCopy>,
    unit: {
      static: '/ IP / ngày',
      rotate: '/ proxy / ngày',
      'res-ip': '/ IP / ngày',
      'res-gb': '/ GB'
    } as Record<ProductKey, string>,
    unlimitedCheck: 'Băng thông không giới hạn',
    usesLabel: 'Phù hợp:',
    fromLabel: 'Chỉ từ',
    from: (price: string, unit: string) => `từ ${price} ${unit}`,
    loading: 'Đang tải giá…',
    noPrice: 'Xem giá trong trang mua',
    spec: { protocol: 'Giao thức', auth: 'Xác thực', term: 'Thời hạn', validity: 'Hạn dùng', location: 'Vị trí' },
    cmpTitle: 'So sánh nhanh',
    cmpSub: 'Cột được tô là loại phù hợp với phần lớn khách hàng.',
    cmpCriteria: 'Tiêu chí',
    cmpFirstPlan: 'Gói thứ nhất',
    cmpSecondPlan: 'Gói thứ hai',
    recommended: 'Khuyên dùng',
    bwGb: 'Theo GB đã mua',
    bwUnlimited: 'Không giới hạn',
    bwVaries: 'Tuỳ gói',

    // cells theo thứ tự PRODUCTS: static, rotate, res-ip, res-gb. `auto` = lấy từ dữ liệu thật.
    compare: [
      {
        label: 'Tính tiền theo',
        compact: true,
        cells: ['IP × số ngày', 'Proxy × số ngày', 'IP × số ngày', 'Dung lượng (GB)']
      },
      {
        label: 'Đổi IP',
        compact: true,
        cells: ['Không, IP cố định', 'Theo chu kỳ hoặc thủ công', 'Không, IP cố định', 'Tự xoay']
      },
      { label: 'Nguồn IP', auto: 'source' },
      { label: 'Băng thông', auto: 'bandwidth' },
      {
        label: 'Gia hạn giữ IP',
        cells: [
          { t: 'Có', y: true },
          { t: 'Không áp dụng', n: true },
          { t: 'Có', y: true },
          { t: 'Không áp dụng', n: true }
        ]
      },
      { label: 'Độ tin cậy với nền tảng', cells: ['Tốt', 'Trung bình', 'Rất tốt', 'Rất tốt'] },
      {
        label: 'Dùng tốt nhất cho',
        cells: ['Nuôi tài khoản, ads', 'Tạo tài khoản, đa luồng', 'Tài khoản giá trị cao', 'Scraping, cần cực nhiều IP']
      },
      { label: 'Giá từ', auto: 'price' }
    ] as { label: string; compact?: boolean; cells?: Cell[]; auto?: 'source' | 'bandwidth' | 'price' }[]
  },
  pricing: {
    flexibleDays: 'Tự chọn số ngày',
    days: (list: string) => `${list} ngày`,
    byPackage: 'Theo gói',
    vietnam: 'Việt Nam',
    oneCountry: '1 quốc gia',
    vnPlus: (n: number) => `VN + ${n} quốc gia`,
    countries: (n: number) => `${n} quốc gia`
  },
  prices: {
    kicker: 'Bảng giá',
    h2: 'Giá theo thời hạn thuê',
    p: 'Giá lẻ thấp nhất cho 1 proxy, cập nhật theo bảng giá hiện tại. Thuê dài ngày rẻ hơn.',
    product: 'Loại proxy',
    days: (d: number) => (d === 1 ? '1 ngày' : `${d} ngày`),
    perDay: (price: string) => `≈ ${price} / ngày`,
    perGb: (price: string) => `từ ${price} / GB`,
    best: 'Tiết kiệm nhất',
    off: (n: number) => `−${n}%`,
    offHint: 'So với giá thuê 1 ngày của cùng gói',
    buy: 'Mua',
    note: 'Giá cho 1 proxy. % giảm so với thuê từng ngày của cùng gói. Mua số lượng lớn có giá sỉ trong trang mua.',
    empty: 'Đang cập nhật'
  },
  reviews: {
    kicker: 'Khách hàng nói gì',
    h2: 'Được tin dùng bởi người làm MMO và marketer',
    list: [] as [string, string][]
  },
  promo: { text: '', link: '', href: '' },
  features: {
    kicker: 'Tính năng',
    h2: 'Quản lý proxy không cần nhắn admin',
    p: 'Mọi việc từ mua, xoay, gia hạn đến hoàn tiền đều tự động.',
    tablist: 'Tính năng',
    tabs: {
      dash: { title: 'Dashboard quản lý', sub: 'Xem trạng thái và hạn của từng proxy' },
      api: { title: 'API mua & xoay', sub: 'Tích hợp vào tool bằng API key' },
      rotate: { title: 'Xoay IP tự động', sub: 'Đặt chu kỳ, hệ thống tự đổi IP' },
      renew: { title: 'Gia hạn & hoàn tiền', sub: 'Gia hạn hàng loạt, hoàn tiền tự động' }
    },
    dash: {
      h3: 'Toàn bộ proxy trong một bảng',
      p: 'Lọc theo loại, vị trí, trạng thái. Copy hàng loạt theo định dạng ip:port:user:pass, xem lịch sử đơn và giao dịch.',
      minis: ['Lọc & tìm kiếm', 'Copy hàng loạt', 'Lịch sử đơn', 'Ticket hỗ trợ']
    },
    api: {
      h3: 'Mua và xoay proxy bằng API',
      p: 'Tạo API key trong dashboard rồi gọi từ tool của bạn. Phù hợp với tool tự viết và hệ thống chạy số lượng lớn.',
      docs: 'Xem tài liệu API',
      cRotate: '# Ví dụ: xoay IP cho một proxy',
      cResult: '# Kết quả'
    },
    rotate: {
      h3: 'Đặt chu kỳ một lần, IP tự đổi',
      p: 'Chọn chu kỳ xoay cho từng đơn. Hệ thống quét liên tục và đổi IP đúng hạn, port và tài khoản giữ nguyên nên tool không cần cấu hình lại.',
      minis: [
        ['5 phút', 'Chạy nhiều luồng'],
        ['10 phút', 'Scraping'],
        ['30 phút', 'Tạo tài khoản'],
        ['Thủ công', 'Bấm xoay khi cần']
      ] as [string, string][]
    },
    renew: {
      h3: 'Gia hạn hàng loạt, hoàn tiền tự động',
      p: 'Gia hạn nhiều proxy cùng lúc theo gói ngày. Nếu cấp proxy thất bại, hệ thống tự hoàn tiền về số dư và ghi lại lịch sử để bạn đối chiếu.',
      minis: [
        ['1 ngày', 'Dùng thử'],
        ['7 ngày', 'Ngắn hạn'],
        ['30 ngày', 'Tiết kiệm nhất'],
        ['Hoàn tiền', 'Về số dư']
      ] as [string, string][]
    }
  },
  useCases: {
    title: 'Dùng cho các công việc',
    list: [
      'Facebook Ads',
      'TikTok Shop',
      'Shopee & Lazada',
      'Nuôi tài khoản',
      'Google Ads',
      'Thu thập dữ liệu',
      'Kiểm tra SEO',
      'Trình duyệt antidetect'
    ]
  },
  intg: {
    title: 'Dùng được ngay với trình duyệt và phần mềm bạn đang dùng',
    sub: { antidetect: 'Antidetect', extension: 'Tiện ích proxy' },
    format: 'Định dạng'
  },
  locations: {
    kicker: 'Vị trí',
    h2: 'Vị trí proxy phổ biến',
    p: 'Ưu tiên IP Việt Nam với nhiều nhà mạng, kèm các quốc gia hay dùng cho chạy quảng cáo quốc tế.',
    countries: {
      vn: { name: 'Việt Nam', sub: 'Viettel · VNPT · FPT' },
      sg: { name: 'Singapore', sub: 'Datacenter' },
      us: { name: 'Hoa Kỳ', sub: 'Datacenter · Residential' },
      jp: { name: 'Nhật Bản', sub: 'Datacenter' },
      th: { name: 'Thái Lan', sub: 'Residential' },
      gb: { name: 'Anh', sub: 'Datacenter' },
      de: { name: 'Đức', sub: 'Datacenter' },
      fr: { name: 'Pháp', sub: 'Datacenter' },
      id: { name: 'Indonesia', sub: 'Residential' },
      ca: { name: 'Canada', sub: 'Datacenter' }
    } as Record<CountryCode, { name: string; sub: string }>
  },
  steps: {
    kicker: 'Cách mua',
    h2: 'Có proxy trong 3 bước',
    p: 'Không cần nhắn admin, không chờ duyệt. Tiền vào là proxy có ngay.',
    list: [
      {
        h3: 'Đăng ký tài khoản',
        p: 'Chỉ cần email. Nhập mã voucher nếu có để được giảm giá đơn đầu.',
        meta: ['Miễn phí', '30 giây']
      },
      {
        h3: 'Nạp tiền tự động',
        p: 'Chuyển khoản theo nội dung có sẵn, hệ thống tự cộng tiền vào số dư. Có thể nạp bằng USDT qua Binance.',
        meta: ['Ngân hàng', 'USDT']
      },
      {
        h3: 'Chọn proxy và dùng ngay',
        p: 'Chọn loại, quốc gia, số lượng. Proxy hiện trong Dashboard, sao chép hoặc lấy qua API.',
        meta: ['Giao ngay', 'Có API']
      }
    ],
    topup: 'Nạp tiền',
    signup: 'Tạo tài khoản'
  },
  promises: {
    kicker: 'Cam kết',
    h2: 'Mua proxy không lo mất tiền oan',
    list: [
      { h3: 'Hoàn tiền tự động', p: 'Đơn mua hoặc gia hạn thất bại được hoàn về số dư, không cần mở ticket.' },
      { h3: 'Gia hạn giữ nguyên IP', p: 'Gia hạn trước khi hết hạn thì IP, port và tài khoản đăng nhập không đổi.' },
      { h3: 'Hỗ trợ có lịch sử', p: 'Mọi yêu cầu đi qua ticket nên bạn theo dõi được tiến độ và không bị quên.' }
    ]
  },
  reseller: {
    kicker: 'Đại lý',
    h2: 'Mở web bán proxy mang thương hiệu của bạn',
    p: 'Có ngay một website con với tên miền, logo và màu riêng. Proxy lấy từ hệ thống của chúng tôi, bạn tự đặt giá bán.',
    cta: 'Đăng ký làm đại lý',
    list: [
      ['Tên miền & giao diện riêng', 'Logo, màu sắc, thông tin liên hệ của bạn'],
      ['Giá nhập riêng', 'Tự đặt giá bán, lời trên mỗi đơn'],
      ['Tự động hoàn toàn', 'Khách mua trên web bạn, proxy cấp phát ngay']
    ] as [string, string][]
  },
  faq: {
    kicker: 'Hỏi đáp',
    h2: 'Câu hỏi thường gặp',
    p: 'Chưa thấy câu trả lời? Mở ticket trong dashboard, đội hỗ trợ trả lời 24/7.',
    list: [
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
      [
        'Proxy lỗi thì có được hoàn tiền không?',
        'Có. Đơn mua hoặc gia hạn thất bại sẽ tự động hoàn về số dư tài khoản.'
      ],
      [
        'Gia hạn có bị đổi IP không?',
        'Không, nếu gia hạn trước khi proxy hết hạn. IP, port và thông tin đăng nhập giữ nguyên.'
      ]
    ] as [string, string][]
  },

  // Thay chữ khi USDT không dùng được (pay.ts → withPay)
  noCrypto: {
    step: 'Chuyển khoản theo nội dung có sẵn, hệ thống tự cộng tiền vào số dư.',
    faq: 'Chuyển khoản ngân hàng, cộng tiền tự động theo nội dung chuyển khoản. Có thể dùng thêm mã voucher để được giảm giá.'
  },
  pay: {
    title: 'Phương thức thanh toán',
    bank: ['Chuyển khoản ngân hàng', 'Cộng tiền tự động'],
    usdt: ['USDT qua Binance', 'Thanh toán quốc tế'],
    voucher: ['Mã voucher', 'Ưu đãi theo chiến dịch']
  },
  footer: {
    about: 'Proxy tĩnh và proxy xoay IPv4, IPv6, Residential cho marketer và người làm MMO tại Việt Nam.',
    products: 'Sản phẩm',
    resources: 'Tài nguyên',
    support: 'Hỗ trợ',
    links: {
      static: 'Proxy tĩnh',
      rotate: 'Proxy xoay',
      residential: 'Residential',
      check: 'Check proxy',
      docs: 'Tài liệu API',
      blog: 'Blog',
      locations: 'Vị trí',
      faq: 'Hỏi đáp',
      ticket: 'Ticket hỗ trợ',
      contact: 'Liên hệ',
      reseller: 'Đại lý'
    },
    rights: (year: number, name: string) => `© ${year} ${name}. Bảo lưu mọi quyền.`,
    support247: 'Hỗ trợ 24/7 qua ticket'
  },
  mbar: { fallback: 'Proxy giao ngay sau khi thanh toán', buy: 'Mua ngay' },
  check: {
    kicker: 'Công cụ miễn phí',
    h2: 'Kiểm tra proxy ngay tại đây',
    p: 'Dán một proxy bất kỳ, mua ở đây hay nơi khác, để xem còn hoạt động không, IP thoát thật và độ trễ.',
    points: ['Hỗ trợ HTTP và SOCKS5', 'Tự nhận định dạng chuỗi proxy', 'Hiện IP thoát thật, không phải IP bạn nhập'],
    label: 'Proxy cần kiểm tra',
    placeholder: 'ip:port hoặc ip:port:user:pass',
    protocol: 'Giao thức',
    btn: 'Kiểm tra',
    checking: 'Đang kiểm tra…',
    loginHint: 'Cần đăng nhập (miễn phí) để kiểm tra.',
    loginBtn: 'Đăng nhập để kiểm tra',
    ok: 'Đang hoạt động',
    fail: 'Không hoạt động',
    exitIp: 'IP thoát',
    latency: 'Độ trễ',
    format: 'Định dạng',
    failGeneric: 'Không kết nối được qua proxy',
    bulk: 'Kiểm tra hàng loạt'
  },
  toTop: 'Lên đầu trang'
}

export type LandingDict = typeof vi

const en: LandingDict = {
  meta: {
    title: 'Buy Static, Rotating & Residential Proxies',
    description:
      'Static and rotating IPv4, IPv6 and Residential proxies in Vietnam and many other countries. Automatic top-up, instant delivery, keep the same IP when you renew.'
  },
  nav: {
    static: 'Static proxy',
    residential: 'Residential',
    how: 'How to buy',
    pricing: 'Pricing',
    locations: 'Locations',
    api: 'API',
    reseller: 'Reseller',
    faq: 'FAQ',
    login: 'Log in',
    start: 'Get started',
    dashboard: 'Go to dashboard',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    mobileMenu: 'Mobile menu',
    home: (name: string) => `${name} home`,
    switchLang: 'Chuyển sang tiếng Việt'
  },
  skipToContent: 'Skip to main content',
  hero: {
    protocols: 'IPv4 / IPv6 · HTTP / SOCKS5',
    h1: 'Static, rotating',
    h1Em: 'and residential proxies',
    sub: 'Choose IPv4, IPv6, or residential proxies in Vietnam and beyond. Get your proxies after payment and manage your orders from one dashboard.',
    see: 'Explore proxy plans',
    check: 'Check a proxy',
    stats: [
      ['5,000+', 'active customers'],
      ['1.2M+', 'proxies delivered'],
      ['99.9%', 'uptime'],
      ['24/7', 'ticket support']
    ],
    statsLabel: 'Key numbers',
    demo: {
      title: 'Interactive proxy demo',
      sampleIp: 'Example IP',
      retained: 'Same IP',
      rotated: 'IP changed',
      reconnect: 'Reconnect',
      rotate: 'Try rotating IP',
      viewPlan: 'View this plan'
    }
  },
  products: {
    kicker: 'Products',
    h2: 'Compare and choose a proxy plan',
    p: 'Choose a proxy based on how you use IPs and how you want to pay. Compare plans below.',
    tablist: 'Proxy types',
    items: {
      static: {
        name: 'Static proxy',
        summary: 'Keep the same IP',
        badge: 'Popular',
        desc: 'A fixed datacenter IP, dedicated to you for the whole rental period. Great for warming accounts and long-running ads because the IP never changes between sessions.',
        checks: ['Fixed IP for the whole term', 'Keep the same IP on renewal', 'Refund if a proxy fails'],
        uses: 'Facebook Ads, TikTok Shop, Shopee, account warming',
        cta: 'Buy static proxies'
      },
      rotate: {
        name: 'Rotating proxy',
        summary: 'Rotate on a schedule or manually',
        desc: 'Same port, the IP changes on a schedule or whenever you hit rotate. Your tools never need reconfiguring after an IP change.',
        checks: ['Automatic scheduled rotation', 'Manual rotation', 'Rotate via API'],
        uses: 'account creation, multi-threaded jobs, moderate scraping',
        cta: 'Buy rotating proxies'
      },
      'res-ip': {
        name: 'Residential per IP',
        summary: 'Fixed residential IP',
        desc: 'Real residential / ISP IPs from carriers, fixed for the rental period. Platforms trust them like real users, ideal when every account needs its own residential IP.',
        checks: ['Real carrier residential IPs', 'Fixed IP for the whole term', 'Keep the same IP on renewal'],
        uses: 'high-value accounts, ad accounts, new account sign-ups',
        cta: 'Buy Residential per IP'
      },
      'res-gb': {
        name: 'Residential per GB',
        summary: 'Rotating residential IPs, billed by traffic',
        badge: 'New',
        desc: 'Pay for the traffic you buy, residential IPs rotate automatically and you can pick the country. Ideal when you need a huge number of IPs without paying per IP.',
        checks: [
          'Billed per GB',
          'Auto-rotating residential IPs',
          'Choose the country at checkout',
          'Unlimited number of IPs'
        ],
        uses: 'data collection, ad verification, very high concurrency',
        cta: 'Buy Residential per GB'
      }
    },
    unit: {
      static: '/ IP / day',
      rotate: '/ proxy / day',
      'res-ip': '/ IP / day',
      'res-gb': '/ GB'
    },
    unlimitedCheck: 'Unlimited bandwidth',
    usesLabel: 'Best for:',
    fromLabel: 'Starting at',
    from: (price: string, unit: string) => `from ${price} ${unit}`,
    loading: 'Loading prices…',
    noPrice: 'See prices on the buy page',
    spec: { protocol: 'Protocols', auth: 'Authentication', term: 'Terms', validity: 'Validity', location: 'Locations' },
    cmpTitle: 'Quick comparison',
    cmpSub: 'The highlighted column suits most customers.',
    cmpCriteria: 'Criteria',
    cmpFirstPlan: 'First plan',
    cmpSecondPlan: 'Second plan',
    recommended: 'Recommended',
    bwGb: 'Per purchased GB',
    bwUnlimited: 'Unlimited',
    bwVaries: 'Depends on plan',
    compare: [
      { label: 'Billed by', compact: true, cells: ['IP × days', 'Proxy × days', 'IP × days', 'Traffic (GB)'] },
      {
        label: 'IP changes',
        compact: true,
        cells: ['No, fixed IP', 'On schedule or manually', 'No, fixed IP', 'Auto-rotating']
      },
      { label: 'IP source', auto: 'source' },
      { label: 'Bandwidth', auto: 'bandwidth' },
      {
        label: 'Keep IP on renewal',
        cells: [
          { t: 'Yes', y: true },
          { t: 'Not applicable', n: true },
          { t: 'Yes', y: true },
          { t: 'Not applicable', n: true }
        ]
      },
      { label: 'Platform trust', cells: ['Good', 'Average', 'Very good', 'Very good'] },
      {
        label: 'Best for',
        cells: [
          'Account warming, ads',
          'Account creation, multi-thread',
          'High-value accounts',
          'Scraping at massive scale'
        ]
      },
      { label: 'Starting at', auto: 'price' }
    ]
  },
  pricing: {
    flexibleDays: 'Any number of days',
    days: (list: string) => `${list} days`,
    byPackage: 'Depends on plan',
    vietnam: 'Vietnam',
    oneCountry: '1 country',
    vnPlus: (n: number) => `VN + ${n} countries`,
    countries: (n: number) => `${n} countries`
  },
  prices: {
    kicker: 'Pricing',
    h2: 'Prices by rental term',
    p: 'Lowest retail price for 1 proxy, based on the current price list. Longer terms cost less.',
    product: 'Proxy type',
    days: (d: number) => (d === 1 ? '1 day' : `${d} days`),
    perDay: (price: string) => `≈ ${price} / day`,
    perGb: (price: string) => `from ${price} / GB`,
    best: 'Best value',
    off: (n: number) => `−${n}%`,
    offHint: 'Compared with the daily price of the same plan',
    buy: 'Buy',
    note: 'Prices are for 1 proxy. % off is compared with renting the same plan day by day. Bulk discounts are shown on the buy page.',
    empty: 'Updating'
  },
  reviews: {
    kicker: 'What customers say',
    h2: 'Trusted by marketers and multi-account teams',
    list: []
  },
  promo: { text: '', link: '', href: '' },
  features: {
    kicker: 'Features',
    h2: 'Manage proxies without messaging support',
    p: 'Buying, rotating, renewing and refunds are all automatic.',
    tablist: 'Features',
    tabs: {
      dash: { title: 'Management dashboard', sub: 'See the status and expiry of every proxy' },
      api: { title: 'Buy & rotate API', sub: 'Plug into your tools with an API key' },
      rotate: { title: 'Automatic IP rotation', sub: 'Set an interval, the system changes IPs' },
      renew: { title: 'Renewals & refunds', sub: 'Bulk renewals, automatic refunds' }
    },
    dash: {
      h3: 'All your proxies in one table',
      p: 'Filter by type, location and status. Bulk copy as ip:port:user:pass, and review your order and transaction history.',
      minis: ['Filter & search', 'Bulk copy', 'Order history', 'Support tickets']
    },
    api: {
      h3: 'Buy and rotate proxies via API',
      p: 'Create an API key in the dashboard and call it from your tools. Built for custom tools and high-volume systems.',
      docs: 'Read the API docs',
      cRotate: '# Example: rotate the IP of a proxy',
      cResult: '# Response'
    },
    rotate: {
      h3: 'Set the interval once, IPs change on their own',
      p: 'Pick a rotation interval per order. The system keeps scanning and rotates on time, while the port and credentials stay the same so your tools never need reconfiguring.',
      minis: [
        ['5 min', 'Multi-threaded jobs'],
        ['10 min', 'Scraping'],
        ['30 min', 'Account creation'],
        ['Manual', 'Rotate when needed']
      ]
    },
    renew: {
      h3: 'Bulk renewals, automatic refunds',
      p: 'Renew many proxies at once by day plan. If a proxy cannot be delivered, the system refunds your balance automatically and keeps a history for you to check.',
      minis: [
        ['1 day', 'Trial'],
        ['7 days', 'Short term'],
        ['30 days', 'Best value'],
        ['Refund', 'To your balance']
      ]
    }
  },
  useCases: {
    title: 'Used for',
    list: [
      'Facebook Ads',
      'TikTok Shop',
      'Shopee & Lazada',
      'Account warming',
      'Google Ads',
      'Data collection',
      'SEO monitoring',
      'Antidetect browsers'
    ]
  },
  intg: {
    title: 'Works out of the box with the browsers and tools you already use',
    sub: { antidetect: 'Antidetect', extension: 'Proxy extension' },
    format: 'Format'
  },
  locations: {
    kicker: 'Locations',
    h2: 'Popular proxy locations',
    p: 'Vietnamese IPs across major carriers first, plus the countries most used for international ad campaigns.',
    countries: {
      vn: { name: 'Vietnam', sub: 'Viettel · VNPT · FPT' },
      sg: { name: 'Singapore', sub: 'Datacenter' },
      us: { name: 'United States', sub: 'Datacenter · Residential' },
      jp: { name: 'Japan', sub: 'Datacenter' },
      th: { name: 'Thailand', sub: 'Residential' },
      gb: { name: 'United Kingdom', sub: 'Datacenter' },
      de: { name: 'Germany', sub: 'Datacenter' },
      fr: { name: 'France', sub: 'Datacenter' },
      id: { name: 'Indonesia', sub: 'Residential' },
      ca: { name: 'Canada', sub: 'Datacenter' }
    }
  },
  steps: {
    kicker: 'How to buy',
    h2: 'Get proxies in 3 steps',
    p: 'No messaging support, no waiting for approval. Once your payment lands, your proxies are ready.',
    list: [
      {
        h3: 'Create an account',
        p: 'All you need is an email. Enter a voucher code if you have one to get a discount on your first order.',
        meta: ['Free', '30 seconds']
      },
      {
        h3: 'Top up automatically',
        p: 'Transfer with the provided reference and your balance is credited automatically. USDT via Binance is also supported.',
        meta: ['Bank transfer', 'USDT']
      },
      {
        h3: 'Pick a proxy and go',
        p: 'Choose the type, country and quantity. Proxies appear in your dashboard, copy them or fetch them via API.',
        meta: ['Instant delivery', 'API ready']
      }
    ],
    topup: 'Top up',
    signup: 'Create account'
  },
  promises: {
    kicker: 'Our promise',
    h2: 'Buy proxies without risking your money',
    list: [
      { h3: 'Automatic refunds', p: 'Failed purchases or renewals are refunded to your balance, no ticket needed.' },
      { h3: 'Keep your IP on renewal', p: 'Renew before expiry and your IP, port and login stay exactly the same.' },
      {
        h3: 'Support with a history',
        p: 'Every request goes through tickets, so you can track progress and nothing gets forgotten.'
      }
    ]
  },
  reseller: {
    kicker: 'Reseller',
    h2: 'Launch a proxy store under your own brand',
    p: 'Get your own sub-site with your domain, logo and colors. Proxies come from our system and you set your own prices.',
    cta: 'Become a reseller',
    list: [
      ['Your own domain & look', 'Your logo, colors and contact details'],
      ['Dedicated wholesale prices', 'Set your retail price, profit on every order'],
      ['Fully automated', 'Customers buy on your site, proxies are delivered instantly']
    ]
  },
  faq: {
    kicker: 'FAQ',
    h2: 'Frequently asked questions',
    p: "Can't find your answer? Open a ticket in the dashboard, our support team replies 24/7.",
    list: [
      [
        'What is the difference between static and rotating proxies?',
        'A static proxy keeps one fixed IP for the whole rental period, great for warming accounts. A rotating proxy changes its IP on a schedule, great for scraping and multi-threaded jobs.'
      ],
      [
        'Residential: should I buy per IP or per GB?',
        'Buy per IP when you need a fixed number of IPs, for example one IP per account, and use a lot of traffic. Buy per GB when you need many different IPs but little data each time, such as data collection or ad verification.'
      ],
      ['Which protocols are supported?', 'HTTP and SOCKS5, authenticated with user:pass.'],
      [
        'How can I pay?',
        'Bank transfer (credited automatically based on the transfer reference), USDT via Binance, or a voucher code.'
      ],
      [
        'Do I get a refund if a proxy fails?',
        'Yes. Failed purchases or renewals are refunded to your account balance automatically.'
      ],
      [
        'Does renewing change my IP?',
        'No, as long as you renew before the proxy expires. The IP, port and login details stay the same.'
      ]
    ]
  },
  noCrypto: {
    step: 'Transfer with the provided reference and your balance is credited automatically.',
    faq: 'Bank transfer, credited automatically based on the transfer reference. You can also apply a voucher code for a discount.'
  },
  pay: {
    title: 'Payment methods',
    bank: ['Bank transfer', 'Credited automatically'],
    usdt: ['USDT via Binance', 'International payments'],
    voucher: ['Voucher code', 'Campaign discounts']
  },
  footer: {
    about: 'Static and rotating IPv4, IPv6 and Residential proxies for marketers and multi-account teams.',
    products: 'Products',
    resources: 'Resources',
    support: 'Support',
    links: {
      static: 'Static proxy',
      rotate: 'Rotating proxy',
      residential: 'Residential',
      check: 'Proxy checker',
      docs: 'API docs',
      blog: 'Blog',
      locations: 'Locations',
      faq: 'FAQ',
      ticket: 'Support tickets',
      contact: 'Contact',
      reseller: 'Reseller'
    },
    rights: (year: number, name: string) => `© ${year} ${name}. All rights reserved.`,
    support247: '24/7 support via tickets'
  },
  mbar: { fallback: 'Proxies delivered right after payment', buy: 'Buy now' },
  check: {
    kicker: 'Free tool',
    h2: 'Check a proxy right here',
    p: 'Paste any proxy, bought here or anywhere else, to see whether it works, its real exit IP and latency.',
    points: [
      'HTTP and SOCKS5 supported',
      'Proxy string format detected automatically',
      'Shows the real exit IP, not the one you typed'
    ],
    label: 'Proxy to check',
    placeholder: 'ip:port or ip:port:user:pass',
    protocol: 'Protocol',
    btn: 'Check',
    checking: 'Checking…',
    loginHint: 'Log in (free) to run a check.',
    loginBtn: 'Log in to check',
    ok: 'Working',
    fail: 'Not working',
    exitIp: 'Exit IP',
    latency: 'Latency',
    format: 'Format',
    failGeneric: 'Could not connect through the proxy',
    bulk: 'Bulk check'
  },
  toTop: 'Back to top'
}

export const DICT: Record<LandingLang, LandingDict> = { vi, en }

export const getDict = (lang?: string) => DICT[toLandingLang(lang)]
