import type { TFunction } from 'i18next'

export interface ApiParam {
  name: string
  type: string
  required: boolean
  description: string
  example: string
}

export interface ApiEndpoint {
  id: string
  title: string
  method: 'GET' | 'POST' | 'PUT' | 'DELETE'
  endpoint: string
  description: string
  category: 'proxy' | 'order' | 'account'
  auth: 'x_api_key' | 'none'
  parameters?: ApiParam[]
  requestBody?: string
  notes?: string
  responses: {
    [statusCode: string]: string
  }
  statusCodes: string[]
}

export const categoryLabels: Record<string, string> = {
  proxy: 'Proxy',
  order: 'Đơn hàng',
  account: 'Tài khoản'
}

export const authLabels: Record<string, { label: string; description: string }> = {
  x_api_key: {
    label: 'X-API-Key',
    description: 'Gửi header X-API-Key. Lấy API Key tại Profile → API Key.'
  },
  none: {
    label: 'Không cần',
    description: 'Endpoint công khai, không cần xác thực.'
  }
}

/**
 * Bản dịch tiêu đề / mô tả / ghi chú / mô tả tham số theo id endpoint (`apiDocs.ep.<id>.*`).
 * Thiếu bản dịch → giữ nguyên chữ gốc trong file này. JSON response mẫu KHÔNG dịch (đúng như API trả).
 */
export function localizeEndpoint(t: TFunction, ep: ApiEndpoint): ApiEndpoint {
  const base = `apiDocs.ep.${ep.id}`

  return {
    ...ep,
    title: t(`${base}.title`, { defaultValue: ep.title }),
    description: t(`${base}.desc`, { defaultValue: ep.description }),
    notes: ep.notes ? t(`${base}.notes`, { defaultValue: ep.notes }) : undefined,
    parameters: ep.parameters?.map(p => ({
      ...p,
      description: t(`${base}.p.${p.name}`, { defaultValue: p.description })
    }))
  }
}

const API_BASE = process.env.NEXT_PUBLIC_API_URL || 'http://127.0.0.1:8002/api'
const PROXY_BASE = API_BASE

export const apiEndpoints: ApiEndpoint[] = [
  // ═══════════════════════════════════════
  // PROXY — Thao tác proxy
  // ═══════════════════════════════════════
  {
    id: 'get-new-proxy',
    title: 'Lấy Proxy Xoay Mới',
    method: 'GET',
    endpoint: `${PROXY_BASE}/proxies/new`,
    description: 'Lấy proxy hiện tại từ cache (CHỈ ĐỌC, không xoay IP). second = số giây tới lần xoay kế (cooldown hoặc nhịp auto). real_ip = IP gốc (IP thoát thực tế). Đơn mới chưa kích hoạt → trả NO_PROXY_DATA; gọi /proxies/rotate-ip để lấy proxy lần đầu.',
    category: 'proxy',
    auth: 'x_api_key',
    parameters: [
      { name: 'key', type: 'string', required: true, description: 'API Key của đơn hàng proxy xoay', example: 'G5aTZVGtrHPRL1YUhBUSfPx' },
      { name: 'with_exit_ip', type: 'boolean', required: false, description: 'Đặt 1 để kiểm tra IP gốc (IP thoát) đang dùng thật và trả kèm ở real_ip. Mặc định tắt vì thao tác này mất 1-3 giây. Kết quả được đệm 15 giây; với proxy đổi IP mỗi lần kết nối thì đây chỉ là IP tại thời điểm kiểm tra. Kiểm tra không thành công thì vẫn trả proxy như thường, không báo lỗi.', example: '1' }
    ],
    requestBody: undefined,
    responses: {
      '200 OK': `{
  "success": true,
  "code": 200,
  "status": "SUCCESS",
  "second": 45,
  "data": {
    "value": "27.66.201.201:20814:user:pass",
    "protocol": "http",
    "ip": "27.66.201.201",
    "port": "20814",
    "user": "user",
    "pass": "pass",
    "real_ip": "27.66.201.201",
    "http": "27.66.201.201:20814:user:pass",
    "socks5": "27.66.201.201:20814:user:pass"
  }
}`,
      '404 ERROR': `{
  "success": false,
  "code": 40400006,
  "message": "Key not found",
  "status": "FAIL"
}`,
      '500 ERROR': `{
  "success": false,
  "code": 50000001,
  "message": "Error server",
  "status": "FAIL"
}`
    },
    statusCodes: ['200 OK', '404 ERROR', '500 ERROR']
  },

  {
    id: 'get-current-proxy',
    title: 'Lấy Proxy Hiện Tại',
    method: 'GET',
    endpoint: `${PROXY_BASE}/proxies/current`,
    description: 'Lấy proxy hiện tại (alias của /proxies/new, CHỈ ĐỌC). second = số giây tới lần xoay kế. real_ip = IP gốc (IP thoát thực tế). Với sản phẩm tự đổi IP, đây là cách lấy IP gốc: gọi kèm with_exit_ip=1.',
    category: 'proxy',
    auth: 'x_api_key',
    parameters: [
      { name: 'key', type: 'string', required: true, description: 'API Key của đơn hàng proxy xoay', example: 'G5aTZVGtrHPRL1YUhBUSfPx' },
      { name: 'with_exit_ip', type: 'boolean', required: false, description: 'Đặt 1 để kiểm tra IP gốc (IP thoát) đang dùng thật và trả kèm ở real_ip. Mặc định tắt vì thao tác này mất 1-3 giây. Kết quả được đệm 15 giây; với proxy đổi IP mỗi lần kết nối thì đây chỉ là IP tại thời điểm kiểm tra. Kiểm tra không thành công thì vẫn trả proxy như thường, không báo lỗi.', example: '1' }
    ],
    responses: {
      '200 OK': `{
  "success": true,
  "code": 200,
  "status": "SUCCESS",
  "second": 45,
  "data": {
    "value": "42.119.124.219:16847:user:pass",
    "protocol": "http",
    "ip": "42.119.124.219",
    "port": "16847",
    "user": "user",
    "pass": "pass",
    "real_ip": "42.119.124.219",
    "http": "42.119.124.219:16847:user:pass",
    "socks5": "42.119.124.219:16847:user:pass"
  }
}`,
      '404 ERROR': `{
  "success": false,
  "code": 40400006,
  "message": "Key not found",
  "status": "FAIL"
}`,
      '500 ERROR': `{
  "success": false,
  "code": 50000001,
  "message": "Error server",
  "status": "FAIL"
}`
    },
    statusCodes: ['200 OK', '404 ERROR', '500 ERROR']
  },

  {
    id: 'rotate-ip',
    title: 'Xoay IP Proxy',
    method: 'POST',
    endpoint: `${PROXY_BASE}/proxies/rotate-ip`,
    description: 'Xoay IP ngay — đổi sang IP mới. Có cooldown tối thiểu theo sản phẩm (mặc định 60 giây); trong cooldown trả về proxy HIỆN TẠI kèm second = số giây còn lại (không đổi IP). Field real_ip = IP gốc (IP thoát thực tế). ⚠️ Sản phẩm TỰ ĐỔI IP không xoay theo yêu cầu được: nhịp đổi IP đã chốt lúc mua nên endpoint này trả HTTP 200 kèm rotatable=false + proxy hiện tại, KHÔNG đổi IP và KHÔNG tính cooldown. Kiểm tra rotatable trước khi coi là đã xoay xong; muốn xem IP gốc thì dùng /proxies/current?with_exit_ip=1.',
    category: 'proxy',
    auth: 'x_api_key',
    parameters: [
      { name: 'key', type: 'string', required: true, description: 'API Key (key đơn hàng proxy xoay). Có thể gửi qua body hoặc query.', example: 'G5aTZVGtrHPRL1YUhBUSfPx' },
      { name: 'with_exit_ip', type: 'boolean', required: false, description: 'Đặt 1 để trả kèm IP gốc (IP thoát) ở real_ip. Hữu ích với sản phẩm tự đổi IP. Xem chi tiết ở /proxies/current.', example: '1' }
    ],
    responses: {
      '200 OK': `{
  "success": true,
  "code": 200,
  "status": "SUCCESS",
  "second": 60,
  "message": "Đã xoay IP",
  "data": {
    "value": "103.45.67.89:20814:user:pass",
    "protocol": "http",
    "ip": "103.45.67.89",
    "port": "20814",
    "user": "user",
    "pass": "pass",
    "real_ip": "27.66.201.201",
    "rotated_at": "2026-06-09 15:32:55",
    "http": "103.45.67.89:20814:user:pass",
    "socks5": "103.45.67.89:20814:user:pass"
  }
}`,
      '200 TỰ ĐỔI IP': `{
  "success": true,
  "code": 200,
  "status": "SUCCESS",
  "second": 0,
  "rotatable": false,
  "message": "IP tự đổi mỗi 10 phút",
  "rotation_note": "IP tự đổi mỗi 10 phút",
  "rotation_period": 600,
  "data": {
    "value": "gw.example.com:10000:user:pass",
    "protocol": "http",
    "ip": "gw.example.com",
    "port": "10000",
    "user": "user",
    "pass": "pass"
  }
}`,
      '404 ERROR': `{
  "success": false,
  "message": "Key not found",
  "status": "FAIL",
  "error": "KEY_NOT_FOUND"
}`,
      '502 ERROR': `{
  "success": false,
  "message": "Xoay IP thất bại, vui lòng thử lại",
  "status": "FAIL",
  "error": "ROTATE_FAILED",
  "seconds": 60
}`
    },
    statusCodes: ['200 OK', '200 TỰ ĐỔI IP', '404 ERROR', '502 ERROR']
  },

  {
    id: 'update-ip-whitelist',
    title: 'Cập Nhật IP Whitelist',
    method: 'POST',
    endpoint: `${API_BASE}/update-ip-whitelist`,
    description: 'Cập nhật danh sách IP được phép truy cập proxy. Chấp nhận cả POST và PUT. Key gửi trong body (không lộ trong server log). Dùng cho proxy có auth_type=ip_whitelist. Key nhận từ response /buy-proxy items[].key.',
    category: 'proxy',
    auth: 'x_api_key',
    parameters: [
      { name: 'key', type: 'string', required: true, description: 'Key nội bộ của proxy item (nhận từ /buy-proxy response)', example: 'abc123xyz...' },
      { name: 'ip_whitelist', type: 'array<string>', required: true, description: 'Danh sách IP (tối đa 10, mỗi IP phải hợp lệ IPv4/IPv6)', example: '["42.118.149.138"]' }
    ],
    responses: {
      '200 OK': `{
  "success": true,
  "message": "Cập nhật IP whitelist thành công",
  "data": {
    "key": "abc123xyz...",
    "ip_whitelist": ["42.118.149.138"]
  }
}`,
      '404 ERROR': `{
  "success": false,
  "error": "item_not_found",
  "message": "Không tìm thấy proxy với key này"
}`,
      '422 ERROR': `{
  "success": false,
  "error": "validation_error",
  "message": "Dữ liệu không hợp lệ",
  "errors": {
    "ip_whitelist.0": ["IP không hợp lệ"]
  }
}`
    },
    notes: 'Endpoint cũ PUT /reseller/order-items/{key}/ip-whitelist và PUT /proxies/{key}/ip-whitelist (key trong URL) vẫn hoạt động với cùng format response chuẩn này, nhưng không khuyến nghị — key có thể lộ trong log server.',
    statusCodes: ['200 OK', '404 ERROR', '422 ERROR']
  },

  // ═══════════════════════════════════════
  // ORDER — Mua proxy & quản lý đơn hàng
  // ═══════════════════════════════════════
  {
    id: 'get-products',
    title: 'Danh Sách Sản Phẩm',
    method: 'GET',
    endpoint: `${API_BASE}/products`,
    description: 'Lấy danh sách sản phẩm proxy có thể mua kèm giá. Trong price_by_duration: key = số ngày sử dụng, value = giá bán (VNĐ).',
    category: 'order',
    auth: 'x_api_key',
    responses: {
      '200 OK': `{
  "success": true,
  "message": "Lấy danh sách sản phẩm thành công",
  "data": [
    {
      "id": 1,
      "code": "proxy-vn-rotate-30d",
      "name": "Proxy Xoay VN",
      "type": 1,
      "price_by_duration": [
        { "key": "1", "value": 5000 },
        { "key": "7", "value": 25000 },
        { "key": "30", "value": 80000 }
      ],
      "country": "VN"
    }
  ]
}`,
      '401 ERROR': `{
  "success": false,
  "error": "invalid_credentials",
  "message": "API key không hợp lệ"
}`
    },
    statusCodes: ['200 OK', '401 ERROR']
  },

  // buy-proxy đã chuyển sang product-driven mode trong ApiDocsPage

  {
    id: 'get-orders',
    title: 'Danh Sách Đơn Hàng',
    method: 'GET',
    endpoint: `${API_BASE}/orders`,
    description: 'Lấy danh sách đơn hàng của bạn (phân trang).',
    category: 'order',
    auth: 'x_api_key',
    parameters: [
      { name: 'status', type: 'string', required: false, description: 'Lọc theo trạng thái: pending, processing, in_use, expired, failed', example: 'in_use' },
      { name: 'per_page', type: 'integer', required: false, description: 'Số kết quả mỗi trang (mặc định 20)', example: '20' },
      { name: 'page', type: 'integer', required: false, description: 'Số trang', example: '1' }
    ],
    responses: {
      '200 OK': `{
  "success": true,
  "message": "Lấy danh sách đơn hàng thành công",
  "data": {
    "current_page": 1,
    "data": [
      {
        "order_code": "ORD-ABC123",
        "status": 4,
        "quantity": 5,
        "total_amount": 400000,
        "created_at": "2026-03-14T10:00:00Z"
      }
    ],
    "last_page": 1,
    "total": 1
  }
}`,
      '401 ERROR': `{
  "success": false,
  "error": "invalid_credentials",
  "message": "API key không hợp lệ"
}`
    },
    statusCodes: ['200 OK', '401 ERROR']
  },

  {
    id: 'get-order-detail',
    title: 'Chi Tiết Đơn Hàng',
    method: 'GET',
    endpoint: `${API_BASE}/orders/{order_code}`,
    description: 'Lấy chi tiết đơn hàng. Khi đơn ở trạng thái in_use, response kèm danh sách proxy.',
    category: 'order',
    auth: 'x_api_key',
    parameters: [
      { name: 'order_code', type: 'string', required: true, description: 'Mã đơn hàng (path param, truyền trên URL)', example: 'ORD-ABC123' }
    ],
    responses: {
      '200 OK': `{
  "success": true,
  "message": "Lấy chi tiết đơn hàng thành công",
  "data": {
    "order_code": "ORD-ABC123",
    "status": "in_use",
    "quantity": 5,
    "delivered_quantity": 5,
    "price_per_unit": 80000,
    "total_amount": 400000,
    "created_at": "2026-03-14T10:00:00Z",
    "proxies": [
      {
        "api_key": "G5aTZVGtrHPRL1YUhBUSfPx",
        "proxy": "27.66.201.201:20814:user:pass",
        "expired_at": "2026-04-13T10:00:00Z",
        "status": "active"
      }
    ]
  }
}`,
      '404 ERROR': `{
  "success": false,
  "error": "order_not_found",
  "message": "Không tìm thấy đơn hàng"
}`
    },
    statusCodes: ['200 OK', '404 ERROR']
  },

  // ═══════════════════════════════════════
  // ACCOUNT — Thông tin tài khoản
  // ═══════════════════════════════════════
  {
    id: 'check-balance',
    title: 'Kiểm Tra Số Dư',
    method: 'GET',
    endpoint: `${API_BASE}/balance`,
    description: 'Lấy số dư tài khoản hiện tại.',
    category: 'account',
    auth: 'x_api_key',
    responses: {
      '200 OK': `{
  "success": true,
  "message": "Lấy số dư thành công",
  "data": {
    "balance": 1500000
  }
}`,
      '401 ERROR': `{
  "success": false,
  "error": "invalid_credentials",
  "message": "API key không hợp lệ"
}`
    },
    statusCodes: ['200 OK', '401 ERROR']
  },

  {
    id: 'get-transactions',
    title: 'Lịch Sử Giao Dịch',
    method: 'GET',
    endpoint: `${API_BASE}/transactions`,
    description: 'Lấy lịch sử giao dịch (nạp tiền, thanh toán, hoàn tiền...).',
    category: 'account',
    auth: 'x_api_key',
    parameters: [
      { name: 'type', type: 'string', required: false, description: 'Lọc theo loại giao dịch', example: 'THANHTOAN' },
      { name: 'per_page', type: 'integer', required: false, description: 'Số kết quả mỗi trang (mặc định 20)', example: '20' }
    ],
    responses: {
      '200 OK': `{
  "success": true,
  "message": "Lấy lịch sử giao dịch thành công",
  "data": {
    "current_page": 1,
    "data": [
      {
        "id": 1,
        "type": "THANHTOAN",
        "noidung": "Mua proxy: Proxy Xoay VN x5 (30 ngày)",
        "sotienthaydoi": -400000,
        "sotiensau": 1100000,
        "thoigian": "2026-03-14T10:00:00Z"
      }
    ]
  }
}`,
      '401 ERROR': `{
  "success": false,
  "error": "invalid_credentials",
  "message": "API key không hợp lệ"
}`
    },
    statusCodes: ['200 OK', '401 ERROR']
  }
]
