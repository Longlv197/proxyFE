# MKT Proxy - Frontend Developer Guide

> File tham khảo cho developer maintain dự án FE.
> Cập nhật mỗi khi có thay đổi quan trọng.

---

## Mục lục

1. [Tech Stack](#1-tech-stack)
2. [Cấu trúc thư mục](#2-cấu-trúc-thư-mục)
3. [Environment Variables](#3-environment-variables)
4. [API Configuration](#4-api-configuration)
5. [Multi-site & Branding](#5-multi-site--branding)
6. [Quản lý sản phẩm (ServiceType)](#6-quản-lý-sản-phẩm-servicetype)
7. [Authentication Flow](#7-authentication-flow)
8. [Data Fetching Pattern](#8-data-fetching-pattern)
9. [FE ↔ BE API Reference](#9-fe--be-api-reference)
10. [Routing & Middleware](#10-routing--middleware)
11. [Quy tắc khi phát triển](#11-quy-tắc-khi-phát-triển)
12. [Partner Proxy Delivery — Quy trình lấy proxy từ đối tác](#12-partner-proxy-delivery--quy-trình-lấy-proxy-từ-đối-tác)
13. [Changelog - Các vấn đề đã sửa](#13-changelog---các-vấn-đề-đã-sửa)
14. [Known Issues — Danh sách vấn đề cần xử lý](#14-known-issues--danh-sách-vấn-đề-cần-xử-lý)

---

## 1. Tech Stack

| Thành phần        | Công nghệ                          |
| ----------------- | ---------------------------------- |
| Framework         | Next.js 15.4.8 (App Router)       |
| Language          | TypeScript 5.5                     |
| UI                | MUI 6 + Tailwind CSS 3.4          |
| State (global)    | Redux Toolkit + React Redux        |
| State (server)    | TanStack React Query 5             |
| Table             | TanStack React Table 8             |
| Auth              | NextAuth 4 (JWT strategy)          |
| HTTP              | Axios                              |
| Form              | React Hook Form + Yup/Zod          |
| i18n              | i18next + react-i18next            |
| Realtime          | Socket.IO                          |

---

## 2. Cấu trúc thư mục

```
FE/
├── src/
│   ├── @core/              # Core utilities, types, theme helpers
│   ├── @layouts/           # Layout system (shared across pages)
│   ├── @menu/              # Navigation & menu context
│   ├── app/                # Next.js App Router (xem chi tiết bên dưới)
│   ├── components/         # Shared components (UI, modals, form, auth guards...)
│   ├── config/             # Runtime config (api.ts - URL tập trung)
│   ├── configs/            # Static config (i18n, theme, breakpoints...)
│   ├── constants/          # App constants
│   ├── data/               # Navigation data, search data, dictionaries
│   ├── hocs/               # HOCs & hooks liên quan auth/routing
│   │   ├── useAxiosAuth.tsx  # ← Axios interceptor: gắn token + auto-logout 401
│   │   ├── AuthGuard.tsx     # Server-side auth guard cho layout
│   │   ├── GuestOnlyRoute.tsx# Chặn user đã login vào trang login/register
│   │   ├── TranslationWrapper.tsx # Wrapper i18n cho layout
│   │   └── useRandomString.tsx
│   ├── hooks/              # Custom hooks
│   │   ├── apis/           # ← Tất cả hooks gọi API (React Query)
│   │   ├── useClientAuthGuard.tsx  # Client-side auth check (chỉ check NextAuth status)
│   │   └── useRole.tsx     # Hook lấy role user
│   ├── libs/
│   │   ├── axios.ts        # Axios singleton instance (baseURL = PUBLIC_API_URL)
│   │   └── auth.ts         # NextAuth config (providers, callbacks, JWT strategy)
│   ├── locales/            # File dịch (vi, en, cn, ko, ja)
│   ├── store/              # Redux store (chỉ có userSlice - lưu thông tin user)
│   ├── types/              # TypeScript types
│   ├── utils/              # Utility functions (serverSessionValidation, helpers...)
│   ├── views/              # Page view components
│   │   ├── Auth/           #   Login, Register, Reset password...
│   │   └── Client/         #   Xem chi tiết bên dưới
│   └── middleware.ts       # Route protection (JWT check, role check)
│
├── .env.development        # Dev environment
├── .env.production         # Production environment
├── next.config.ts
├── tsconfig.json
└── package.json
```

### App Router Routes

```
app/[lang]/
├── (landing-page)/         # Public: trang chủ, about, cooperate, hotline
├── (public)/               # Public: login, register, check-proxy, reset-password...
├── (private)/(client)/     # ← Cần auth
│   ├── admin/              #   Admin dashboard, quản lý user, giao dịch
│   ├── overview/           #   Tổng quan tài khoản
│   ├── products/           #   Danh sách proxy
│   ├── recharge/           #   Nạp tiền
│   ├── transaction-history/#   Lịch sử giao dịch
│   ├── history-order/      #   Lịch sử đơn hàng
│   ├── affiliate/          #   Chương trình affiliate
│   ├── profile/            #   Thông tin cá nhân
│   └── contact/            #   Liên hệ
├── api/                    # API routes (xem chi tiết bên dưới)
└── docs/                   # Tài liệu API (Redoc)
```

### Views/Client (Page Components)

```
views/Client/
├── Admin/                  # Quản lý admin (dashboard, users, giao dịch)
├── Affiliate/              # Chương trình affiliate
├── CheckProxy/             # Kiểm tra proxy
├── HistoryLogin/           # Lịch sử đăng nhập
├── HistoryOrder/           # Lịch sử đơn hàng
├── OrderProxy/             # Đặt mua proxy
├── OrderRotatingProxy/     # Đặt proxy xoay
├── Overview/               # Tổng quan tài khoản
├── Partner/                # Đối tác
├── Profile/                # Thông tin cá nhân
├── Recharge/               # Nạp tiền
├── ResetPassword/          # Đặt lại mật khẩu
├── RotatingProxy/          # Proxy xoay (landing)
├── StaticProxy/            # Proxy tĩnh (landing)
├── TransactionHistory/     # Lịch sử giao dịch
└── VerifyEmail/            # Xác minh email
```

### API Routes (Next.js Route Handlers)

```
app/api/
├── admin/                  # Admin endpoints (proxy server-side)
├── auth/                   # NextAuth [...nextauth] route
├── buy-proxy/              # Mua proxy
├── check-proxy/            # Kiểm tra proxy
├── countries/              # Danh sách quốc gia
├── docs/                   # API docs
├── get-dashboard-by-date/  # Dashboard theo ngày
├── login/                  # Login
├── me/                     # User info (POST /api/me)
├── partners/               # Đối tác
├── proxy-static/           # Proxy tĩnh
├── test-token/             # Test token validity
└── withdrawal-user/        # Rút tiền
```

### Path Aliases (tsconfig)

```
@/*        → src/*
@core/*    → src/@core/*
@layouts/* → src/@layouts/*
@menu/*    → src/@menu/*
@components/* → src/components/*
@configs/* → src/configs/*
@views/*   → src/views/*
@assets/*  → src/assets/*
```

---

## 3. Environment Variables

| Variable | Mục đích |
| --- | --- |
| `NEXT_PUBLIC_API_URL` | API URL cho client (browser). Dev: `http://127.0.0.1:8002/api` |
| `API_URL` | API URL cho server (SSR/RSC). Thường giống `NEXT_PUBLIC_API_URL` |
| `NEXT_PUBLIC_APP_URL` | URL frontend — **chỉ cho SEO metadata**, KHÔNG dùng để fetch API |
| `NEXT_PUBLIC_APP_NAME` | Tên hiển thị của site (VD: `MKT Proxy`, `VN Proxy`) |
| `NEXT_PUBLIC_SITE_DESCRIPTION` | Mô tả ngắn hiển thị trên SEO & header |
| `NEXT_PUBLIC_LOGO_PATH` | Đường dẫn logo (relative to `/public`) |
| `NEXT_PUBLIC_FAVICON_PATH` | Đường dẫn favicon |
| `NEXT_PUBLIC_API_DOCS_URL` | Base URL hiển thị trong trang tài liệu API |
| `NEXT_PUBLIC_SOCKET_URL` | URL WebSocket server |
| `NEXT_PUBLIC_PRIMARY_COLOR` | Màu chủ đạo (HEX). VD: `#FC4336` |
| `NEXT_PUBLIC_PRIMARY_HOVER` | Màu hover. VD: `#e63946` |
| `NEXT_PUBLIC_PRIMARY_GRADIENT` | Gradient chính. VD: `linear-gradient(45deg, #FC4336, #F88A4B)` |
| `NEXTAUTH_SECRET` | JWT secret cho NextAuth |
| `NEXTAUTH_BASEPATH` | Base path NextAuth |

> **Lưu ý quan trọng:** `NEXT_PUBLIC_APP_URL` là URL frontend, KHÔNG phải API. Tuyệt đối không dùng biến này để gọi API.

---

## 4. API Configuration

### Cấu trúc tập trung

Tất cả API URL được quản lý tại **`src/config/api.ts`**:

```typescript
export const PUBLIC_API_URL = process.env.NEXT_PUBLIC_API_URL!   // Client-side
export const SERVER_API_URL = process.env.API_URL || process.env.NEXT_PUBLIC_API_URL!  // Server-side
```

### Luồng sử dụng

```
Client component  →  useAxiosAuth()  →  axiosInstance (src/libs/axios.ts)  →  PUBLIC_API_URL
Server component  →  fetch() với SERVER_API_URL  (từ src/config/api.ts)
```

### Quy tắc

- **Client-side:** Luôn dùng `useAxiosAuth()` (tự gắn token + auto-logout khi 401)
- **Server-side:** Import `SERVER_API_URL` từ `@/config/api`
- **KHÔNG** hardcode URL API trong bất kỳ file nào
- **KHÔNG** dùng `NEXT_PUBLIC_APP_URL` để gọi API

---

## 5. Multi-site & Branding

### Kiến trúc

Hệ thống hỗ trợ deploy nhiều site con (white-label) từ **cùng 1 source code**. Mỗi site chỉ khác nhau file `.env`.

```
Site mẹ (MKT Proxy)          Site con (VN Proxy)
├── .env.production           ├── .env.production    ← chỉ khác file này
├── src/ (giống nhau)         ├── src/ (giống nhau)
└── public/                   └── public/
    └── images/logo/              └── images/logo/   ← logo riêng
```

### siteConfig.ts

Tất cả thông tin branding được đọc từ env vars qua file `src/configs/siteConfig.ts`:

```typescript
export const siteConfig = {
  name: process.env.NEXT_PUBLIC_APP_NAME || 'MKT Proxy',
  url: process.env.NEXT_PUBLIC_APP_URL || 'https://mktproxy.com',
  apiUrl: process.env.NEXT_PUBLIC_API_URL || '...',
  logo: process.env.NEXT_PUBLIC_LOGO_PATH || '/images/logo/Logo_MKT_Proxy.png',
  primaryColor: process.env.NEXT_PUBLIC_PRIMARY_COLOR || '#FC4336',
  primaryHover: process.env.NEXT_PUBLIC_PRIMARY_HOVER || '#e63946',
  primaryGradient: process.env.NEXT_PUBLIC_PRIMARY_GRADIENT || '...',
  // ...
}
```

### CSS Variables

Màu sắc được inject vào CSS variables tại `layout.tsx`:

```
siteConfig.primaryHover   → --primary-hover
siteConfig.primaryGradient → --primary-gradient
```

CSS variables này ghi đè giá trị mặc định trong `css-variables.css`. Các component sử dụng `var(--primary-gradient)` sẽ tự động nhận màu mới.

### Tạo site con mới (Hướng dẫn Admin)

1. **Copy `.env.example`** → `.env.production`
2. **Sửa các giá trị**:
   - `NEXT_PUBLIC_APP_NAME` → Tên site mới
   - `NEXT_PUBLIC_APP_URL` → Domain site mới
   - `NEXT_PUBLIC_API_URL` → API URL (có thể trỏ về site mẹ hoặc API riêng)
   - `NEXT_PUBLIC_PRIMARY_COLOR` → Màu chủ đạo
   - `NEXT_PUBLIC_PRIMARY_HOVER` → Màu hover
   - `NEXT_PUBLIC_PRIMARY_GRADIENT` → Gradient chính
3. **Thay logo**: Đặt file logo vào `public/images/logo/`, cập nhật `NEXT_PUBLIC_LOGO_PATH`
4. **Deploy**: Build & deploy với file `.env.production` mới

### Tạo site con mới (Hướng dẫn Developer)

Site mẹ và site con chia sẻ cùng codebase. Khác biệt:

| | Site mẹ | Site con |
|---|---|---|
| **API** | Kết nối trực tiếp nhiều Partner (nguồn proxy) | Kết nối 1 nguồn (site mẹ hoặc partner ngoài) |
| **Backend** | Full DB, quản lý Partner, User, Order | Có thể dùng chung BE hoặc deploy BE riêng |
| **Frontend** | `.env` với branding site mẹ | `.env` với branding site con |

**Thêm nguồn proxy mới (Partner)**:
1. Tạo record trong bảng `partners` (Model: `Partner`)
2. Tạo ServiceType với `partner_id` trỏ đến partner mới
3. Implement logic gọi API partner trong `ProxyController`

---

## 6. Quản lý sản phẩm (ServiceType)

### Thiết kế Status

Mỗi sản phẩm (ServiceType) có 2 boolean độc lập:

| Field | Kiểu | Mô tả |
|---|---|---|
| `status` | enum(`active`, `inactive`) | Hiển thị trên listing hay không |
| `is_purchasable` | boolean (default: `true`) | Cho phép mua hay không |

**Ma trận hành vi**:

| status | is_purchasable | Kết quả |
|---|---|---|
| `active` | `true` | Hiển thị + mua được ✅ |
| `active` | `false` | Hiển thị + nút mua disabled ⚠️ |
| `inactive` | `true`/`false` | Ẩn hoàn toàn khỏi listing ❌ |

### Tags

Tags (`tag` field) là nhãn hiển thị thuần tuý, **KHÔNG ảnh hưởng logic mua/bán**:
- Ví dụ: `Bảo trì`, `Nhanh`, `Ổn định`, `Hot`, `Mới`
- Hiển thị dưới dạng chip/badge trên card
- Admin tự nhập, không giới hạn

### Note (Mô tả sản phẩm)

Field `note` chứa mô tả chi tiết. Trên card, mô tả hiển thị dạng **expandable**:
- Mặc định: truncate 2 dòng
- Click "Xem thêm" → hiện toàn bộ
- Click "Thu gọn" → thu lại 2 dòng

### Admin Form (Modal)

Admin quản lý ServiceType qua **modal** (không phải page riêng):
- Click "Thêm mới" hoặc "Sửa" → mở `ServiceFormModal`
- **Section 1 "Thông tin cơ bản"**: tên, loại, proxy type, IP version, protocols, quốc gia, 2 switch toggle (hiển thị + cho phép mua)
- **Section 2 "Tags & Mô tả"**: tag input, textarea mô tả
- **Section 3 "Cấu hình kỹ thuật"** (collapsed mặc định): partner, API endpoint, giá vốn, code, API body, multi inputs, bảng giá

---

## 7. Authentication Flow

### Kiến trúc 2 lớp

```
Request → middleware.ts (server-side, check JWT trước khi render)
       → useAxiosAuth interceptor (client-side, auto-logout khi API trả 401)
```

| Layer                  | Vai trò                              | Vị trí                        |
| ---------------------- | ------------------------------------ | ----------------------------- |
| `middleware.ts`        | Chặn route private khi chưa login    | Server-side, trước render     |
| `useAxiosAuth`         | Gắn Bearer token + logout khi 401   | Client-side, mỗi API call    |

### Chi tiết từng thành phần

**`middleware.ts`** — Route guard server-side:
- Check JWT token bằng `next-auth/jwt`
- Phân loại: private routes, admin routes, auth routes (login/register)
- Redirect về login nếu chưa auth, redirect về home nếu đã auth mà vào login

**`useAxiosAuth` (`src/hocs/useAxiosAuth.tsx`)** — Axios interceptor:
- Request interceptor: gắn `Authorization: Bearer <token>`
- Response interceptor: nhận 401 → `signOut()` tự động
- Tất cả hooks API đều dùng hook này thay vì `fetch()` trực tiếp

**`NextAuthProvider`** (`src/app/[lang]/layout.tsx`):
- `refetchInterval={5 * 60}` — refresh session mỗi 5 phút (KHÔNG đặt thấp hơn, sẽ gây lag)
- `refetchOnWindowFocus={true}`

**`useClientAuthGuard`** (`src/hooks/useClientAuthGuard.tsx`):
- Chỉ check `status` từ NextAuth, KHÔNG gọi thêm API
- Dùng cho `ClientAuthGuard` component (hiện loading/empty page khi chưa auth)

### Những thứ đã loại bỏ (không cần, gây thừa request)

- `GlobalSessionCleanup` — đã bỏ khỏi Providers, trùng chức năng với axios interceptor 401
- `fetch('/api/me')` trong useClientAuthGuard — thừa vì middleware + interceptor đã xử lý

---

## 8. Data Fetching Pattern

### Convention cho API hooks

Tất cả hooks API nằm trong `src/hooks/apis/`. Pattern chung:

```typescript
// src/hooks/apis/useExample.ts
import { useQuery } from '@tanstack/react-query'
import useAxiosAuth from '@/hocs/useAxiosAuth'

export const useExample = (params, enabled = true) => {
  const axiosAuth = useAxiosAuth()

  return useQuery({
    queryKey: ['example', ...Object.values(params)],
    queryFn: async () => {
      const res = await axiosAuth.get('/endpoint', { params })
      return res.data
    },
    enabled,
  })
}
```

### Danh sách hooks hiện có

| Hook                           | Endpoint                  | Ghi chú                         |
| ------------------------------ | ------------------------- | -------------------------------- |
| `useDashboard`                 | `/admin/dashboard`        | Dashboard admin                  |
| `useDashboardMonthly`          | `/get-dashboard-by-date`  | Dashboard theo ngày              |
| `useAdminTransactionHistory`   | `/transaction-history`    | Giao dịch admin, server-side pagination |
| `useOrders`                    | `/transaction-history`    | Giao dịch user (client-side)    |
| `useHistoryOrders`             | `/history-order`          | Lịch sử đơn hàng                |
| `useBankQr`                    | `/pending-bank-qr`        | Polling QR nạp tiền             |
| `useDepositHistory`            | `/get-deponsit-history`   | Nạp tiền (admin: tất cả, user: của mình). Max 100 |
| `useDeleteDeposit`             | `/admin/bank-auto/delete` | Admin: soft-delete nạp tiền (mutation) |
| `useCountries`                 | `/countries`              | Danh sách quốc gia              |
| `useServiceType`               | `/service-type`           | Loại dịch vụ                    |
| `usePartners`                  | `/partners`               | Đối tác                         |
| `useCodeTransactions`          | `/code-transactions`      | Giao dịch mã code               |
| `useTransferName`              | `/transfer-name`          | Tên chuyển khoản                |
| `useUserOrders`                | `/user-orders`            | Đơn hàng user                   |

### Server-side Pagination

Khi dùng server-side pagination (ví dụ `useAdminTransactionHistory`):

```typescript
// Hook truyền params: page, per_page, search, status, date
// Table config:
manualPagination: true
pageCount: serverLastPage  // từ API response
```

Backend cần trả format Laravel paginate: `{ data: [], current_page, last_page, per_page, total }`

### Cache Strategy & Invalidation

> **Nguyên tắc**: Khi mutation thay đổi data → PHẢI invalidate tất cả query liên quan ngay trong `onSuccess`. Không chấp nhận để user thấy data cũ.

#### staleTime theo loại data

| Loại data | staleTime | Lý do |
|-----------|-----------|-------|
| Realtime (QR pending, polling) | 0–10s | Cần cập nhật liên tục |
| Danh sách thay đổi thường xuyên (orders, deposits, transactions, tickets) | 30s | Cân bằng giữa fresh và performance |
| Config/profile (credentials, settings, service types) | 60s–5m | Ít thay đổi, nhưng khi đổi phải invalidate ngay |
| Static/branding (countries, sidebar, branding, announcements) | 10m | Hiếm thay đổi, invalidate khi admin update |

#### Bảng Query Keys & Invalidation Map

| queryKey | staleTime | File | Mutations invalidate |
|----------|-----------|------|---------------------|
| `['myCredentials']` | 5m | `useMyCredentials.ts` | `useRegenerateMyCredentials` + `updateSession()` |
| `['branding-settings']` | 10m | `useBrandingSettings.ts` | `useUpdateBrandingSettings` |
| `['sidebar-settings']` | 10m | `useSidebarSettings.ts` | `useUpdateSidebarSettings` |
| `['supplierSettings']` | 60s | `useSupplierSettings.ts` | `useUpdateSupplierSettings` |
| `['countries']` | 10m | `useCountries.ts` | — (read-only) |
| `['bank-info']` | 10m | `useBankInfo.ts` | — (read-only) |
| `['partners']` | 5m | `usePartners.ts` | `useCreatePartner`, `useUpdatePartner`, `useDeletePartner` |
| `['service-types']` | 60s | `useServiceType.ts` | `useCreateServiceType`, `useUpdateServiceType`, `useDeleteServiceType`, `useCopyServiceType` |
| `['proxyStaticPlans']` | 5m | `useProxyPlans.ts` | Invalidated khi service-type thay đổi |
| `['proxyRotatingPlans']` | 5m | `useProxyPlans.ts` | Invalidated khi service-type thay đổi |
| `['orderProxyStatic']` | 30s | `useOrders.ts` | `useCancelOrder`, `useResendOrder`, `useFillProxies`, `useDeleteOrder` |
| `['orderApiKeys', order_id]` | 30s | `useOrders.ts` | — (read-only) |
| `['userOrders']` | 30s | `useHistoryOrders.ts` | `useCancelOrder`, `useResendOrder`, `useDeleteOrder` |
| `['pending-bank-qr']` | 10s | `useBankQr.ts` | `useCreateBankQr`, `useCancelBankQr` |
| `['depositHistory']` | 30s | `useDeponsitHistory.ts` | `useDeleteDeposit`, `useCreateBankQr`, `useCancelBankQr` |
| `['transactionBank']` | 30s | `useTransactionBank.ts` | `useManualCredit`, `useDismissTransaction`, `useUndismissTransaction` |
| `['transactionBankSummary']` | 30s | `useTransactionBank.ts` | (giống trên) |
| `['code-transactions']` | 30s | `useCodeTransactions.ts` | `useCreateCodeTransaction` |
| `['adminUsers']` | 30s | `useAdminUsers.ts` | `useUpdateUser`, `useAdjustBalance`, `useToggleBan` |
| `['adminUserStats']` | 60s | `useAdminUsers.ts` | — (read-only, nên thêm invalidate khi user thay đổi) |
| `['adminResellers']` | 30s | `useAdminResellers.ts` | `useCreateReseller`, `useUpdateReseller`, `useToggleResellerStatus`, `useRegenerateCredentials`, `useAdjustResellerBalance` |
| `['adminResellerStats']` | 60s | `useAdminResellers.ts` | `useCreateReseller`, `useToggleResellerStatus`, `useAdjustResellerBalance` |
| `['myTickets']` | 30s | `useTickets.ts` | `useCreateTicket` |
| `['adminTickets']` | 30s | `useTickets.ts` | `useRetryPartial`, `useRefundPartial`, `useResolveTicket`, `useUpdateTicketStatus`, `useMarkTicketViewed`, `useAssignTicket` |
| `['partialOrders']` | 30s | `useTickets.ts` | `useRetryPartial`, `useRefundPartial`, `useFillProxies` |
| `['announcements']` | 10m | `useAnnouncements.ts` | `useCreateAnnouncement`, `useUpdateAnnouncement`, `useDeleteAnnouncement` |
| `['admin-announcements']` | 30s | `useAnnouncements.ts` | (giống trên) |
| `['dashboard']` | 60s | `useDashboard.ts` | — (read-only) |
| `['dashboardMonthly']` | 5m | `useDashboard.ts` | — (read-only) |
| `['overview']` | 60s | `useOverview.ts` | — (read-only) |
| `['profile']` | 60s | `useProfile.ts` | — (nên invalidate khi update profile) |
| `['affiliate']` | 60s | `useAffiliate.ts` | — (read-only) |

#### Quy tắc bắt buộc khi viết mutation

```typescript
// ✅ ĐÚNG: Invalidate tất cả query liên quan
onSuccess: () => {
  queryClient.invalidateQueries({ queryKey: ['mainQuery'] })
  queryClient.invalidateQueries({ queryKey: ['relatedQuery'] }) // query phụ thuộc
}

// ❌ SAI: Quên invalidate query liên quan
onSuccess: () => {
  queryClient.invalidateQueries({ queryKey: ['mainQuery'] })
  // Thiếu invalidate relatedQuery → user thấy data cũ!
}
```

#### Session sync khi thay đổi user data

Khi mutation thay đổi data có trong `session.user` (ví dụ `api_key`, `role`, `name`):

```typescript
import { useSession } from 'next-auth/react'

const { update: updateSession } = useSession()

// Trong onSuccess của mutation:
onSuccess: () => {
  queryClient.invalidateQueries({ queryKey: ['myCredentials'] })
  updateSession() // Trigger jwt callback với trigger='update' → fetch /me → sync session
}
```

`auth.ts` callback `jwt` xử lý `trigger === 'update'` bằng cách gọi `/me` để lấy userData mới nhất.

#### Smart polling

Một số query dùng polling thông minh (chỉ poll khi cần):

```typescript
// useBankQr: poll 5s khi có QR pending, 30-60s khi không
refetchInterval: hasPending ? 5000 : 30000

// useHistoryOrders: poll 10s khi có đơn pending, tắt khi không
refetchInterval: hasPendingOrders ? 10000 : false
```

---

## 9. FE ↔ BE API Reference

### Backend Overview

- **Framework:** Laravel (PHP)
- **Base URL:** `https://api.mktproxy.com/api` (production) | `http://127.0.0.1:8002/api` (dev)
- **Auth:** JWT (`Authorization: Bearer <token>`) via `middleware: auth:api`
- **Admin check:** `role == 0` trong bảng `users`

### Database Tables chính

| Table         | Model      | Mô tả                            |
| ------------- | ---------- | --------------------------------- |
| `users`       | `User`     | Tài khoản, sodu (số dư), role    |
| `dongtien`    | `Dongtien` | Lịch sử giao dịch (mua/hoàn/nạp)|
| `bank_auto`   | `BankAuto` | Lịch sử nạp tiền (QR, webhook, manual) |
| `orders`      | `Order`    | Đơn hàng proxy                   |
| `api_keys`    | `ApiKey`   | Key proxy đã mua                 |

### API Endpoints — Mapping FE → BE

#### Deposit (Nạp tiền) — bảng `bank_auto`

| FE Hook | Method | BE Route | Controller | Mô tả |
|---------|--------|----------|------------|-------|
| `useDepositHistory` | GET | `/get-deponsit-history` | `UserController::deponsitHistory` | **Chung 1 API**: admin thấy tất cả, user thấy của mình. Max 100 bản ghi. Params: `page`, `per_page`, `status` |
| `useDeleteDeposit` | DELETE | `/admin/bank-auto/delete` | `BankQrController::adminDelete` | Admin: soft-delete 1 hoặc nhiều bản ghi (`{ ids: [1,2,3] }`) |
| — | POST | `/admin/bank-auto/{id}/credit` | `BankQrController::adminCredit` | Admin: cộng tiền thủ công |
| `useBankQr` | POST | `/create-bank-qr` | `BankQrController::store` | User: tạo QR nạp tiền |
| `useBankQr` | GET | `/pending-bank-qr` | `BankQrController::pending` | User: kiểm tra QR pending |
| — | DELETE | `/cancel-bank-qr/{id}` | `BankQrController::cancel` | User: hủy QR pending |

#### Transaction (Giao dịch) — bảng `dongtien`

| FE Hook | Method | BE Route | Controller | Mô tả |
|---------|--------|----------|------------|-------|
| `useAdminTransactionHistory` | GET | `/transaction-history` | `TransactionHistoryController::getTransactionHistory` | Tất cả giao dịch trừ NAPTIEN |
| `useOrders` | GET | `/transaction-history` | (giống trên) | Client-side pagination |
| — | POST | `/cancel-order/{id}` | `TransactionHistoryController::cancelOrder` | Hủy đơn failed + hoàn tiền |
| — | POST | `/resend-order/{id}` | `TransactionHistoryController::resendOrder` | Gửi lại đơn failed |

#### Dashboard & Report

| FE Hook | Method | BE Route | Controller |
|---------|--------|----------|------------|
| `useDashboard` | GET | `/admin/dashboard` | `DashboardController::getDashboard` |
| `useDashboardMonthly` | GET | `/get-dashboard-by-date` | `DashboardController::getDashboardByDate` |

#### Dongtien Types (bảng `dongtien.type`)

| Constant | Giá trị | Ý nghĩa |
|----------|---------|---------|
| `TYPE_NAPTIEN` | `NAPTIEN` | Nạp tiền tự động |
| `TYPE_NAPTIEN_PAY2S` | `NAPTIEN_PAY2S` | Nạp qua pay2s webhook |
| `TYPE_NAPTIEN_MANUAL` | `NAPTIEN_MANUAL` | Admin nạp thủ công |
| `TYPE_THANHTOAN` | `THANHTOAN` | Mua proxy v3 |
| `TYPE_THANHTOAN_V4` | `THANHTOAN_V4` | Mua proxy v4 |
| `TYPE_GIAHAN` | `GIAHAN` | Gia hạn v3 |
| `TYPE_GIAHAN_V4` | `GIAHAN_V4` | Gia hạn v4 |
| `TYPE_RUT_HOA_HONG_AFFILIATE` | `RUT_HOA_HONG_AFFILIATE` | Rút hoa hồng |

#### BankAuto Status (bảng `bank_auto.status`)

| Giá trị | Ý nghĩa |
|---------|---------|
| `pending` | Đang chờ thanh toán |
| `success` | Nạp thành công |
| `failed` | Nạp thất bại |
| `expired` | Hết hạn (chưa thanh toán) |
| `cancelled` | User đã hủy |

#### BankAuto Soft-Delete

Bảng `bank_auto` dùng soft-delete qua 2 cột:
- `is_deleted` (boolean) — `true` = đã xóa
- `deleted_by` (int) — ID user xóa

Model có **Global Scope** `notDeleted` tự động ẩn record đã xóa. Admin dùng `withoutGlobalScope('notDeleted')` để xem tất cả.

---

## 10. Routing & Middleware

### Ngôn ngữ hỗ trợ

`vi` | `en` | `cn` | `ko` | `ja` — URL format: `/{lang}/route`

### Phân loại route trong middleware

| Loại           | Routes                                                              | Xử lý                              |
| -------------- | ------------------------------------------------------------------- | ----------------------------------- |
| Private        | overview, order-proxy, history-order, affiliate, transaction-history, dashboard, admin | Redirect → login nếu chưa auth    |
| Admin          | admin/*                                                              | Check role = admin                  |
| Auth           | login, register                                                      | Redirect → home nếu đã auth        |
| Public         | Còn lại                                                              | Cho qua                            |

### Skip middleware

Static files (`/_next`, `.`), API routes (`/api`) được skip sớm để tối ưu performance.

---

## 11. Quy tắc khi phát triển

### Thêm API hook mới

1. Tạo file trong `src/hooks/apis/`
2. Dùng `useAxiosAuth()`, KHÔNG dùng `fetch()` trực tiếp
3. QueryKey phải unique và chứa đủ params để cache đúng
4. Export interface cho params nếu cần

### Thêm route mới

1. Tạo thư mục trong `app/[lang]/(private)/(client)/` hoặc `(public)/`
2. Nếu cần auth → thêm route name vào `privateRoutesSet` trong `middleware.ts`
3. Nếu là admin → thêm vào cả `adminRoutesSet`
4. Tạo view component trong `src/views/Client/`

### Thêm component mới

- Shared/reusable → `src/components/`
- Chỉ dùng cho 1 page → `src/views/Client/{Feature}/`
- Form inputs → `src/components/form/`
- Modals → `src/components/modals/`

### Lưu ý performance

- `NextAuthProvider refetchInterval` phải >= 300 (5 phút). Thấp hơn sẽ gây re-render liên tục → page đơ
- Không tạo thêm layer check session ngoài middleware + useAxiosAuth
- Dùng debounce cho search inputs (400ms)
- Server-side pagination cho table > 50 rows

### Quy tắc sử dụng màu chủ đạo (Branding Colors)

Hệ thống hỗ trợ **multi-site branding** — mỗi site con có thể cấu hình màu riêng qua Admin > Cài đặt chung > Màu sắc. Khi thêm component mới, **KHÔNG hardcode màu** mà dùng CSS variables hoặc `useBranding()`.

#### CSS Variables có sẵn

| Variable | Dùng cho | Ví dụ |
|---|---|---|
| `--primary-gradient` | Gradient cho button chính, menu active, progress bar | `background: var(--primary-gradient)` |
| `--primary-hover` | Màu đơn cho text, border, icon, link | `color: var(--primary-hover)` |
| `--primary-contrast` | Màu text trên nền primary (tự tính trắng/đen) | `color: var(--primary-contrast)` |

#### Cách dùng trong CSS file

```css
/* ✅ Đúng */
.my-button {
  background: var(--primary-gradient, linear-gradient(45deg, #FC4336, #F88A4B));
  color: var(--primary-contrast, #fff);
}
.my-link {
  color: var(--primary-hover, #e63946);
}
.my-card:hover {
  border-color: color-mix(in srgb, var(--primary-hover, #e63946) 40%, transparent);
}

/* ❌ Sai — không hardcode */
.my-button {
  background: linear-gradient(45deg, #FC4336, #F88A4B);
  color: #ef4444;
}
```

#### Cách dùng trong TSX (inline style)

```tsx
// ✅ Đúng — dùng CSS variable
<div style={{ background: 'var(--primary-gradient)' }}>
<span style={{ color: 'var(--primary-hover, #e63946)' }}>

// ✅ Đúng — dùng useBranding() khi cần giá trị JS
import { useBranding } from '@/app/contexts/BrandingContext'

const { primaryHover, primaryGradient, primaryColor } = useBranding()
<div style={{ borderColor: primaryHover }}>

// ❌ Sai
<div style={{ background: 'linear-gradient(45deg, #FC4336, #F88A4B)' }}>
```

#### Khi nào dùng CSS variable vs useBranding()?

| Trường hợp | Dùng |
|---|---|
| CSS file (`.css`) | `var(--primary-hover)`, `var(--primary-gradient)` |
| Inline style tĩnh (không cần JS) | `var(--primary-hover)` trong string |
| Cần giá trị JS (tính toán, condition) | `useBranding().primaryHover` |
| MUI sx prop | `var(--primary-hover)` hoặc `useBranding()` |
| Server component | `siteConfig.primaryColor` (env var) |

#### MUI Theme

MUI `primary.main` được sync từ DB qua `BrandingThemeSync` component. Nên `variant='contained'` và `variant='outlined'` tự nhận màu đúng. **Không cần** thêm `color='warning'` hay hardcode sx.

```tsx
// ✅ Đúng — MUI tự dùng primary từ DB
<Button variant='contained'>Mua ngay</Button>
<Button variant='outlined'>Nạp tiền</Button>

// ❌ Sai — override bằng color warning/error cho nút không phải lỗi
<Button variant='contained' color='warning'>Kiểm tra</Button>
```

#### Checklist khi thêm tính năng mới

- [ ] Button chính: dùng `var(--primary-gradient)` hoặc MUI `variant='contained'`
- [ ] Button phụ (outlined): dùng `var(--primary-hover)` cho border/text hoặc MUI `variant='outlined'`
- [ ] Link/text accent: `color: var(--primary-hover)`
- [ ] Border hover: `border-color: color-mix(in srgb, var(--primary-hover) 40%, transparent)`
- [ ] Box shadow: dùng `rgba(0,0,0,0.15)` (neutral), **KHÔNG** dùng `rgba(252,67,54,0.3)` (hardcode)
- [ ] Skeleton loading: dùng `color-mix(in srgb, var(--primary-hover) 15%, white)` cho accent
- [ ] Tên site: `useBranding().name` hoặc `siteConfig.name`, **KHÔNG** hardcode "MKT Proxy"
- [ ] Kiểm tra cả dark mode (nếu có)

### BE: Field `proxys` vs `api_key` trong ApiKey

Bảng `api_keys` có 2 field quan trọng liên quan proxy data:

| Field | Dùng cho | Nội dung | Processors |
|-------|----------|----------|------------|
| `proxys` | Proxy tĩnh (static) + phần lớn proxy xoay | JSON chứa `IP:port:user:pass` | HomeProxy, ZingProxy, MktProxy, UpProxy |
| `api_key` | Proxy xoay ProxyVN | Key xoay từ partner (VD: `"keyxoay"`) | ProxyVnRotatingProcessor |

**Tại sao khác nhau?**
- Đa số partner trả về `IP:port:user:pass` cố định → lưu vào `proxys`
- ProxyVN rotating trả về 1 **key xoay** (dùng key này để rotate IP tự động) → ghi đè vào `api_key`

**Khi retry partial (mua bù):**
- Processors check `empty($k->proxys)` để tìm ApiKey chưa có proxy
- Riêng `ProxyVnRotatingProcessor` check `empty($k->api_key)` vì dữ liệu nằm ở field khác

**Lưu ý khi thêm partner mới:**
- Nếu partner trả IP:port:user:pass → lưu vào `proxys`, check `proxys` khi retry
- Nếu partner trả rotating key → lưu vào `api_key`, check `api_key` khi retry

### BE: `failOrderWithRefund` vs `handleProcessorFailure`

Hai hàm xử lý order fail với retry logic giống nhau (retry 3 lần → FAILED + Telegram), nhưng **caller khác nhau**:

| Hàm | Nằm ở | Gọi bởi | Khi nào chạy |
|-----|-------|---------|-------------|
| `failOrderWithRefund()` | `BasePartner` | Processor (trong `processOrder()`) | Processor **tự bắt lỗi** và gọi hàm này |
| `handleProcessorFailure()` | `PlaceOrder` command | PlaceOrder worker | **Safety net** — chỉ chạy khi processor fail mà **chưa tự update status** |

**Flow:**
1. PlaceOrder gọi `$processor->processOrder($order)`
2. Nếu processor gặp lỗi → processor gọi `failOrderWithRefund()` → set PENDING/FAILED → return `['success' => false]`
3. PlaceOrder nhận `success=false` → check `$order->status !== PROCESSING`
   - Nếu TRUE (processor đã xử lý) → **không làm gì thêm**
   - Nếu FALSE (processor crash giữa chừng, chưa update status) → gọi `handleProcessorFailure()` làm safety net

**TODO:** Cân nhắc gộp 2 hàm nếu logic phức tạp hơn trong tương lai. Hiện tại giữ tách vì caller context khác nhau.

---

## 12. Partner Proxy Delivery — Quy trình lấy proxy từ đối tác

Hệ thống có 2 pattern lấy proxy từ đối tác, tùy thuộc vào cách partner trả dữ liệu:

### Pattern 1: Instant (1 bước) — ProxyVn, UpProxy

```
PlaceOrder → processOrder() → Gọi API partner → Partner trả proxy ngay → Lưu DB → Finalize order
```

- Partner trả proxy **trong response** luôn, không cần chờ
- `processOrder()` xử lý toàn bộ: gọi API → lưu proxy → finalize
- Status flow: `PENDING → PROCESSING → IN_USE`

**Files**: `ProxyVnRotatingProcessor.php`, `UpProxyStaticProcessor.php`

| Partner | Loại | Giao thức |
|---------|------|-----------|
| proxy.vn | Rotating | GET, trả array proxy + status 100 |
| upproxy.net | Static | POST JSON, trả `data.proxies[]` |

### Pattern 2: Async (2 bước) — HomeProxy

```
Bước 1: PlaceOrder → processOrder() → Gọi API tạo order → Lưu id_order_partner → Set AWAITING_PARTNER
Bước 2: fetch-partner-proxies (mỗi phút) → Scan AWAITING_PARTNER → Gọi API lấy proxy → Lưu DB → Finalize
```

- Partner **không trả proxy ngay** — phải đợi partner xử lý (vài giây đến vài phút)
- `processOrder()` chỉ làm bước 1: tạo order + lưu `id_order_partner` + set status `awaiting_partner` (10)
- Command `fetch-partner-proxies` chạy mỗi phút scan status 10, gọi API lấy proxy
- Timeout 30 phút — quá hạn thì fail order
- Status flow: `PENDING → PROCESSING → AWAITING_PARTNER → IN_USE`

**Files**:
- Bước 1: `HomeProxyRotatingProcessor.php`, `HomeProxyStaticProcessor.php`
- Bước 2: `FetchPartnerProxies.php` (command)

| Partner | Loại | Giao thức |
|---------|------|-----------|
| homeproxy.vn | Rotating | POST JSON tạo order → `getOrderByOrderId()` lấy proxy |
| homeproxy.vn | Static | POST JSON tạo order → `getProxiesByOrderId()` lấy proxy |

### Chống duplicate & Error handling (chung cho cả 2 pattern)

| Cơ chế | Mô tả |
|--------|-------|
| **Idempotency (1-step)** | `markPartnerCalled()` / `wasPartnerCalled()` — nếu partner đã gọi mà DB lỗi → lock order, không gọi lại |
| **Idempotency (2-step)** | `getExistingPartnerOrderId()` — nếu đã có `id_order_partner` → skip gọi API, set `awaiting_partner` luôn |
| **DB retry + lock** | `saveProxiesToDb()` retry 1 lần nếu DB lỗi, vẫn lỗi → `lockOrder()` (partner đã trả proxy, cần admin check) |
| **3-layer anti-dup** | Enqueue lock (Redis setNx) → Processing lock → Status check |

### Partners không còn dùng

| Partner | File | Lý do |
|---------|------|-------|
| mktproxy.com | `MktProxyRotatingProcessor.php` | Comment out trong PartnerFactory |
| zingproxy.com | `ZingProxyRotatingProcessor.php` | Comment out trong PartnerFactory |

### Quy trình thêm nhà cung cấp mới

> Xem: **`BE/DEVELOPER-GUIDE.md`** → Section 5.4

---

## 13. Changelog - Các vấn đề đã sửa

#### 13.N+99 Cài đặt webhook ngân hàng dạng mẫu (09/12/2026)

**Thêm:** Cài đặt → Thanh toán, dưới Pay2s: `BankWebhookSection` — ô token (nút "Tạo token" 48 ký tự hex), URL webhook đầy đủ + mẫu Body để chép dán vào app chuyển tiếp. Lưu cùng nút "Lưu cấu hình" (`bank_webhook_token`).
**Chọn nguồn:** "Cách nạp tiền" thêm radio "Nhận giao dịch chuyển khoản từ: Pay2s / Auto bank" — chỉ 1 nguồn cộng tiền (tránh cộng trùng), cảnh báo khi nguồn được chọn chưa có token. Lưu cùng nút "Lưu cách nạp tiền".
**Files:** `tabs/BankWebhookSection.tsx`, `tabs/DepositMethodsSection.tsx`, `tabs/TabPayment.tsx`, `SiteSettingsForm.tsx` (trang `admin/site-settings`), `hooks/apis/useBrandingSettings.ts`, `app/contexts/BrandingContext.tsx`, `utils/getServerBranding.ts` (khai `bank_webhook_token` cạnh `pay2s_webhook_token`)

#### 13.N+98 Công tắc đồng bộ giá tự động (07/12/2026)

**Thêm:** Cài đặt → tab Sản phẩm → mục đồng bộ giá (`PriceSyncSection`, API `admin/price-sync-settings`). Site mẹ thấy "Quy đổi giá vốn theo tỷ giá USD" (kèm số SP đã khai + tỷ giá gần nhất), site con thấy "Đồng bộ giá nhập từ site mẹ". Mặc định TẮT, gạt là lưu ngay.
**Files:** `src/views/Client/Admin/SiteSettings/tabs/PriceSyncSection.tsx`, `SiteSettingsForm.tsx`

#### 13.N+97 Chi tiết đơn: chỉ tự lấy IP gốc cho proxy trang đang xem (03/12/2026)

**Lý do:** gói residential nay giao trọn danh sách NCC (BE 15.N+101, ~1000 proxy/đơn). Checkout GIỮ NGUYÊN (anh chốt không hiện thêm gì).
**Chi tiết đơn (`OrderDetail`):** tự lấy IP gốc chỉ cho proxy ĐANG HIỆN trên trang (10/trang) — đơn 1000 proxy trước đây sẽ tự kiểm cả 1000 khi mở. Lật trang lấy tiếp; lật giữa chừng thì bỏ dấu "đang lấy" để quay lại lấy lại.
**Files:** `src/views/Client/HistoryOrder/OrderDetail.tsx`

#### 13.N+96 Site con bán theo GB: giá bán 1GB = giá mốc thời hạn (03/12/2026)

**Vấn đề:** modal mua site con hiện giá NHẬP: ô GB giữ `unit_price` chép từ mẹ, còn admin con sửa giá ở mốc thời hạn; mỗi lần đồng bộ từ mẹ giá đã sửa cũng bị đè.
**Sửa:** `ChildServiceFormModal` — site con chỉ MỘT chỗ đặt giá: Lưu thì `unit_price` = giá bán mốc thời hạn; đồng bộ từ mẹ (`giuGiaBanGb`, 3 nhánh) đưa giá mẹ vào `__raw.unit_cost` (giá nhập), không đè giá bán. Bỏ ô "Giá bán / 1 GB" riêng, thay bằng dòng chỉ xem: giá nhập / giá bán 1GB (đỏ khi bán dưới giá nhập).
**SP site con đã nhập trước bản này:** mở SP → Lưu lại là modal mua hiện đúng giá bán.
**Files:** `src/views/Client/Admin/ServiceType/ChildServiceFormModal.tsx`

#### 13.N+95 Bán theo GB: ô nhập số −/+, tiền = số GB × giá 1GB (03/12/2026)

**Checkout:** ô `type=number` bật `price_driver` + có `unit_price` → hộp gọn `− [ 7 GB ] +` (class `gb-*` trong `checkout-modal/styles.css`, viền màu chủ đạo khi focus, đỏ khi sai) + bên cạnh `× giá = tổng`, dòng "7 GB × 150.000đ = 1.050.000đ" cập nhật ngay; số sai → báo khoảng cho phép, tổng = 0 (không rơi về giá SP), chặn bấm mua. Luật số hợp lệ khớp BE `soHopLe`. Tóm tắt đơn hiện "7 GB".
**Form SP (site mẹ):** "Quyết định giá bán" mở cho cả ô Number → khai Đơn vị / Tối thiểu / Tối đa / Bước / Giá bán + Giá vốn mỗi đơn vị (thiếu giá → báo bắt buộc; thiếu vốn → cảnh báo lãi sai). Chỉ ghi các khoá này khi đúng loại.
**Form SP (site con):** ô số quyết định giá hiện Giá nhập / 1 GB (site mẹ tính, chỉ xem) + ô Giá bán / 1 GB (cảnh báo khi thấp hơn giá nhập).
**Fix (lỗi cũ) form SP site con mất giá từng lựa chọn:** nhánh Lưu dựng lại options của ô Select chỉ chép provider_value/label/key/flag → SP có ô chọn quyết định giá bị mất `price` từng lựa chọn sau khi Lưu → site con bán theo giá chung SP. Nay giữ mọi khoá lạ của lựa chọn (cùng luật OPT_KNOWN form site mẹ). SP đã lỡ Lưu: bấm "Đồng bộ giá & cấu hình" rồi Lưu lại.
**Files:** `src/components/checkout-modal/CheckoutModal.tsx`, `src/views/Client/Admin/ServiceType/ServiceFormModal.tsx`, `src/views/Client/Admin/ServiceType/ChildServiceFormModal.tsx`

#### 13.N+94 Lịch sử giao dịch NCC: lọc theo ngày + card báo cáo (30/11/2026)

**Thêm:** modal "Lịch sử giao dịch" (trang NCC) có bộ lọc ngày dùng chung 2 tab (tái dùng `DateRangeFilter` của Dashboard, mặc định 30 ngày) + 4 card báo cáo:
- Tab "Giao dịch của tôi": Đã nạp thành công · Đang xử lý · Thất bại/huỷ · Tổng giao dịch (lọc ngày ở BE).
- Tab "Giao dịch tại NCC": Đã nạp vào NCC · Đã chi mua proxy · Đang chờ · Nạp − chi (BE `provider-transactions/{code}/report`). Có lọc ngày → bảng lấy GD của báo cáo, phân trang 20/trang tại FE; "Toàn thời gian" → bảng phân trang thẳng NCC như cũ, card có thể mất ~30s lần đầu.
**Sửa:** `DateRangeFilter` thêm prop `defaultPreset` + hàm `presetRange()` (Dashboard không đổi — mặc định vẫn "Toàn thời gian").
**Fix treo trình duyệt khi đổi mốc ngày:** `data: transactions = []` tạo mảng mới mỗi render → react-table tự reset trang → `setPagination` → render lại → lặp vô hạn (chỉ lộ khi query đổi khoá lúc modal đang mở). Dùng hằng `EMPTY_ROWS` + `autoResetPageIndex: false`.
**Files:** `src/views/Client/Admin/Provider/TransactionModal.tsx`, `src/views/Client/Admin/Dashboard/DateRangeFilter.tsx`, `src/hooks/apis/useProviders.ts`

#### 13.N+93 Proxy tĩnh ISP: ô Mục đích sử dụng + Quốc gia (27/11/2026)

**Form SP (mục "Proxy tĩnh ISP / Gói NCC"):** chọn gói → tự lấy 2 ô "Mục đích sử dụng" + "Quốc gia" từ NCC (BE `purpose-fields`) điền vào "Tuỳ chọn mua hàng" (thay 2 ô cũ cùng key, giữ ô admin tự thêm; `__raw` giữ depends_on/options_by_parent/source khi Lưu). Khối trạng thái "Đang có N mục đích · M quốc gia" + nút "Lấy (lại) Mục đích & Quốc gia từ NCC" cho SP cũ.
**Checkout:** ô phụ thuộc bật cho MỌI field có `depends_on` + `options_by_parent` (trước chỉ nguồn api_regions/api_cities). Đổi ô cha → ô con về mặc định nếu mặc định có trong danh sách mới (Quốc gia = Any), không bắt chọn lại.
**Files:** `src/views/Client/Admin/ServiceType/IspPackageSection.tsx`, `src/views/Client/Admin/ServiceType/ServiceFormModal.tsx`, `src/hooks/apis/useIspTariffs.ts`, `src/components/checkout-modal/CheckoutModal.tsx`

#### 13.N+92 Số dư NCC: cột trong bảng + mục cấu hình trong form NCC (26/11/2026)

**Thêm:** cột số dư ở bảng NCC (cache BE 15 phút/lần, `GET /provider-balances`, tự làm mới 60s), nút làm mới từng dòng gọi NCC ngay. Lỗi lần gần nhất → số cũ màu cảnh báo + ⚠, tooltip ghi lý do + thời điểm; dưới `low_threshold` → màu đỏ. NCC chưa cấu hình → "-". Modal nạp tiền hiện đúng đơn vị (USD/VND).
**Form NCC (tab Cơ bản) mục "Số dư NCC":** chọn Tắt / API của NCC / Đăng nhập web; nút điền mẫu proxy.vn / 2proxy.vn / Proxyma; ngưỡng cảnh báo; ô mật khẩu trống = giữ mật khẩu đã lưu (không hiện lại bản mã hoá); khối xem số dư hiện tại + "Lấy ngay". Lưu chung nút "Cập nhật" qua `balanceRef.build()` (cùng kiểu tab Residential) → `api_config.balance`.
**Files:** `src/views/Client/Admin/Provider/ProviderBalanceCell.tsx` (mới), `src/views/Client/Admin/Provider/BalanceConfigSection.tsx` (mới), `src/views/Client/Admin/Provider/ModalAddProvider.tsx`, `src/views/Client/Admin/Provider/TableProvider.tsx`, `src/hooks/apis/useProviders.ts`

#### 13.N+91 Form SP ISP: chọn gói đặt SL 1–1 (1 gói) (25/11/2026)

**Sửa:** theo quy ước mới (BE 15.N+92) khách đặt SL 1 = 1 gói và nhận đủ IP của gói → chọn gói trong mục "Proxy tĩnh ISP / Gói NCC" đặt SL min = max = **1** (trước: = số IP). Cảnh báo đỏ khi SL khác 1–1 (BE từ chối đơn SL khác 1).
**Files:** `views/Client/Admin/ServiceType/{IspPackageSection.tsx, ServiceFormModal.tsx}`

#### 13.N+90 Form SP: mục "Proxy tĩnh ISP / Gói NCC" — chọn gói là tự điền đúng (25/11/2026)

**Vấn đề:** form không biết SP proxy tĩnh ISP. Ô "Giá theo số lượng" chỉ hiện khi Proxy Type = "Dân cư" → admin đổi sang Dân cư để chọn "theo gói" → form gắn `kind=residential` (đổi Proxy Type về "—" cũng không gỡ được vì form không quản lý `kind` SP ISP); SL để mặc định 1 → gói 3 IP chỉ tạo 1 dòng, khách mất 2 IP (SP #46).
**Sửa:**
- `IspPackageSection` (mới) hiện khi NCC `api_config.kind = 'isp'`: dropdown gói lấy TRỰC TIẾP từ NCC qua `GET admin/isp-providers/{id}/tariffs` (BE 15.N+90, cache 10 phút, nút "Làm mới bảng giá từ NCC" bỏ cache; NCC lỗi → bản chụp `api_config.isp_tariffs`, có ghi chú nguồn) → tự điền `body_api {"tariff_id"}`, SL min = max = số IP, giá "Cố định theo gói", metadata `isp_*` (ports/tariff/plan/cost_usd/country/purpose). Cảnh báo: tariff không có trong danh sách · SL ≠ số IP · Proxy Type "Dân cư" · có Quốc gia (NCC cấp ngẫu nhiên).
- Lưu SP thuộc NCC ISP: `kind` LUÔN `isp`, `price_quantity_mode` LUÔN `package` (đè cả khi lỡ chọn Dân cư).
**Files:** `views/Client/Admin/ServiceType/{IspPackageSection.tsx (mới), ServiceFormModal.tsx}`, `hooks/apis/useIspTariffs.ts` (mới)

#### 13.N+89 Form NCC: ô "Giá trị tại đường dẫn là gì" (05/11/2026)

**Thêm:** ô chọn `proxies_shape` (Mảng object, Mảng chuỗi, 1 object, Chưa khai) ở nhóm "Kiểm tra response" của bước lấy proxy và bước mua giao ngay; chỉ hiện khi Dạng kết quả là Object. Công cụ dán response mẫu kiểm tra theo dạng đã khai và tự gợi ý dạng. NCC cũ mở form bấm Lưu không tự thêm khoá (có trong `scripts/check-provider-form-roundtrip.ts`).
**Files:** `Provider/ProviderFormTypes.ts`, `Provider/ProviderFormSerializer.ts`, `Provider/sections/BuyConfigSection.tsx`, `Provider/components/ResponseDryRun.tsx`, `Provider/hooks/useAutoSuggest.ts`, `scripts/check-provider-form-roundtrip.ts`

#### 13.N+88 Nút nhập mã đơn NCC tại log đỏ · nhãn log huỷ đơn (05/11/2026)

**Thêm:** `NutNhapMaDonNcc` trên dòng log đỏ cuối của tab Logs và `LogModal`: tự điền mã đọc được, báo lỗi ngay trong hộp, lưu xong làm mới log. BE quyết định khi nào hiện (xem BE 15.N+85), nên đơn đã hoàn và site con không có nút. Thêm nhãn `admin_cancel`, `admin_confirm_order`.
**Files:** `components/NutNhapMaDonNcc.tsx` (mới), `TransactionHistory/OrderDetailModal.tsx`, `TransactionHistory/LogModal.tsx`, `hooks/apis/useOrderLogs.ts`, `hooks/apis/useRenewal.ts`

#### 13.N+87 Log đỏ trong chi tiết đơn hiện lỗi do đâu + tô trường sai (04/11/2026)

**Sửa:** tab Logs của chi tiết đơn + `LogModal` hiện `ket_luan` do BE tính (xem BE 15.N+84). `NoiDungDanhDau` đọc thêm dạng mảng và `{..}{..}`, tô theo tên + giá trị để không tô nhầm dòng. Thêm khối "Response hệ thống cần (mô phỏng)" và nhóm "Đối tác đang xử lý". Màn của khách không dùng.
**Files:** `components/LogKetLuan.tsx`, `TransactionHistory/OrderDetailModal.tsx`, `TransactionHistory/LogModal.tsx`, `hooks/apis/useOrderLogs.ts`

#### 13.N+86 Log xoay hiện "Do: ..." và tô đúng trường sai (04/11/2026)

**Vấn đề:** log xoay chỉ có câu báo chung + nội dung thô, không biết lỗi do đối tác hay do cấu hình bên mình.
**Sửa:** `components/LogKetLuan.tsx` (mới) hiện `context.ket_luan` do BE viết (xem BE 15.N+83), dùng ở 2 màn admin: Proxy Keys + chi tiết đơn. Thêm 2 dòng "Hệ thống cần" + "Đọc được". Mục "Đối tác trả về" tô dòng bị sai kèm ghi chú và tự mở khi có đánh dấu. Log cũ và lần xoay bình thường hiện như trước. Màn của khách không dùng.
**Files:** `components/LogKetLuan.tsx`, `admin/order-items/page.tsx`, `TransactionHistory/OrderDetailModal.tsx`

#### 13.N+85 Form NCC: ghi chú hệ thống quyết định lỗi thế nào + sửa các câu hướng dẫn sai (04/11/2026)

**Vấn đề:** form NCC không nói rõ lỗi được kết luận thế nào nên admin không biết sửa cấu hình ra sao; một số câu còn trái với code
("không khớp → hoàn tiền", "bỏ trống trường lý do → admin không thấy lý do", "tự trích nội dung từ HTML").
**Thêm:** `components/ErrorDecisionNote.tsx`, LUÔN HIỆN (không theo công tắc Hướng dẫn), đổi theo dạng kết quả đang chọn.
Tab Mua: bước 2 có bảng thứ tự quyết định, bước 5 có thứ tự lấy câu báo lỗi + cảnh báo khi trường lý do bị bỏ qua hoặc dòng mã lỗi sẽ bị bỏ khi Lưu.
Lấy proxy, Gia hạn, Xoay: mỗi nơi một ghi chú riêng vì mỗi luồng có code riêng.
**Sửa chữ:** mô tả bước 2 + 5, helper Trường kiểm tra + Trường lý do lỗi, hint Thông báo mặc định, ghi rõ bảng Lỗi HTTP chưa có tác dụng ở bước mua.
**Không đổi:** logic BE, dữ liệu form, serializer. Ghi chú ghi đúng hành vi HIỆN TẠI, kể cả chỗ chưa hợp lý; sửa BE thì phải sửa lại ghi chú.
**Nghiệm thu:** chạy `DefaultHandler::checkError` với 16 phản hồi mẫu; mở form thật ở 1366×768 + 1600×960, đổi Dạng 1/2/3, bật/tắt Hướng dẫn. tsc 294 lỗi sẵn có, không thêm.
**Files:** `components/ErrorDecisionNote.tsx` (mới), `sections/BuyConfigSection.tsx`, `sections/RenewSection.tsx`, `sections/RotateSection.tsx`

#### 13.N+84 Chọn tiền tệ hiển thị VNĐ/USD/CNY trong menu ngôn ngữ (13/10/2026)

**Anh Long chốt:** CHỈ hiển thị quy đổi (ví/tính tiền vẫn VNĐ) · VNĐ + USD + CNY · gợi ý theo ngôn ngữ, khách chọn tay thì nhớ.
**Thêm:** `app/contexts/TienTeContext.tsx` — `useTienTe().hien(vnd)`; tỷ giá từ `get-settings.ty_gia_hien_thi` (USD = tỷ giá USDT
admin, CNY admin đặt riêng ở Cài đặt crypto); thiếu tỷ giá → rơi về VNĐ; lựa chọn lưu localStorage `tien_te` (đọc sau mount, tránh lệch hydrate).
`LanguageDropdown`: mục "Ngôn ngữ" + "Tiền tệ", chip hiện `VI · $`; đổi ngôn ngữ GIỮ query (`?tab=…`).
**Đổi hiển thị:** số dư (sidebar, menu user), ProxyCard, Proxy xoay, Checkout + Gia hạn (kèm dòng "Trừ ví: X đ" khi không phải VNĐ),
lịch sử đơn/chi tiết đơn, lịch sử giao dịch, tổng quan, thống kê hoa hồng, giá landing.
**CỐ Ý giữ VNĐ:** trang Nạp tiền ngân hàng, QR chờ thanh toán, rút hoa hồng, tài liệu API, màn admin, câu hỏi hoàn tiền.
**Nghiệm thu local:** chọn USD → số dư $111.57 (2.900.800/26.000), giá $0.19/ngày, Checkout "$0.19 · Trừ ví: 5.000đ";
xoá lựa chọn + vào `/cn` → ¥805.78 / ¥1.39. tsc 294 lỗi sẵn có, không thêm.

#### 13.N+83 Giữ tab đang chọn trên URL khi tải lại (13/10/2026)

**Thêm:** hook `hooks/useTabTrenUrl.ts` (`?tab=` qua `router.replace`, giá trị lạ → mặc định). Áp: Nạp tiền (`?cach=` cách nạp +
`?lich_su=`), Khoản nạp Binance, Giao dịch ngân hàng, Chi tiết NCC, Hồ sơ, Theo dõi hàng đợi. (Cài đặt site đã tự nhớ bằng localStorage.)
**Nghiệm thu:** chọn Binance + "Lịch sử giao dịch" → URL `?cach=binance_pay&lich_su=1` → tải lại vẫn đúng 2 tab.

#### 13.N+82 Bill nạp Binance Pay — khách tạo bill, admin xem minh bạch (13/10/2026)

**Thêm (BE 15.N+79):**
- `BinancePayPanel`: nhập số USDT (xem trước VNĐ theo tỷ giá admin) → "Tạo bill nạp" → thẻ bill: Pay ID · số tiền ·
  ghi chú `<prefix> <mã bill>` (đều có Sao chép) · QR · đếm ngược giữ tỷ giá 30'. Tự hỏi lại 10s khi còn bill chờ
  (kể cả quá hạn trong 24h). Lệch số tiền → ô dán mã giao dịch gắn với bill. Đã cộng → 3 con số: muốn nạp · thực nhận
  (thừa/thiếu) · thực cộng (USDT × tỷ giá = VNĐ) + mã GD. Danh sách "Bill của bạn". Giữ đường "Đã chuyển mà không tạo bill?".
  Bill chuyển sang "đã cộng" → gọi lại `/me` làm mới số dư (Redux).
- Admin "Khoản nạp Binance": tab mới **Bill nạp** (`AdminBinanceBills.tsx`) lọc trạng thái / mã bill / ID khách, hiện đủ
  3 con số + cách cộng + mọi giao dịch mang mã bill. Thẻ khoản chờ: mã GD, bill, lý do mới (lệch số / bill đã dùng /
  quá hạn), coin khác USDT, **gợi ý** khách theo Binance ID (bấm "Chọn" mới gán — không tự cộng).
**Nghiệm thu local (Playwright 1366 + 400px):** tạo bill 10 USDT → giả lập nhận 12 USDT → bill "lệch", số dư không đổi →
dán mã → +312.000đ (12 × 26.000), bill hiện đủ 3 con số. Khoản thứ 2 cùng mã bill → admin thấy "Bill đã xử lý khoản khác".
Sửa trong lúc nghiệm thu: nhãn cách cộng lấy nhầm nguồn ghi nhận; khối 3 con số tràn ngang ở 400px.
**Files:** `hooks/apis/useBinanceBills.ts` (mới), `hooks/apis/useBinanceDeposits.ts`, `views/Client/Recharge/BinancePayPanel.tsx`,
`views/Client/Admin/BinanceDeposits/{BinanceDepositsPage,AdminBinanceBills}.tsx`

#### 13.N+81 Binance Pay: hiện tài khoản nhận tiền cho khách + ô nhập cho admin (13/10/2026)

**Vấn đề:** khối Binance Pay không nói chuyển tới đâu (không Pay ID, QR, tỷ giá).
**Thêm:**
- `CryptoDisplaySection`: mục "Tài khoản nhận tiền Binance Pay" — Pay ID (chỉ cho gõ số), tên hiển thị, tải ảnh QR
  (`admin/upload-image`, folder branding). Lưu cùng nút "Lưu cấu hình crypto". Sửa lời Alert cũ nhắc nhãn "chưa mở".
- `BinancePayPanel` nhận `receiver`: 3 bước (Pay ID + sao chép · ghi chú + sao chép · tự cộng), tỷ giá, mức tối
  thiểu quy VNĐ, ví dụ 10 USDT, ảnh QR nếu có, cảnh báo quên ghi chú.
**Files:** `views/Client/Recharge/{BinancePayPanel,RechargePage}.tsx`, `views/Client/Admin/SiteSettings/tabs/CryptoDisplaySection.tsx`, `hooks/apis/usePaymentMethods.ts`

#### 13.N+80 Bật/tắt từng cách nạp tiền + "Liên hệ admin để nạp" (13/10/2026)

**Anh Long:** thêm lựa chọn tắt nạp bank / nạp tay / Binance ở Cài đặt, hiển thị tương ứng cho khách ở cả site mẹ và
con; tắt thì không hiện gì (bỏ nút xám "chưa mở"), bật thì hiện thành lựa chọn để bấm.
**Thêm:**
- `DepositMethodsSection` (Cài đặt → Thanh toán, đầu tab): 3 công tắc + lời nhắn nạp tay, tự lưu qua
  `admin/deposit-method-settings`. Cảnh báo nói hậu quả: bật Binance mà thiếu khoá/tỷ giá → "khách CHƯA thấy".
- `ManualDepositPanel`: lời nhắn admin + mã khách + kênh liên hệ lấy từ branding của CHÍNH site (con hiện liên hệ con).
**Sửa:** `RechargePage`
- Thanh chọn cách nạp đưa lên đầu; chọn mặc định = cách đầu tiên máy chủ trả (trước cứng `bank_qr` → tắt bank là trắng trang).
- Form "xác nhận tên chủ tài khoản" chỉ hiện khi đang chọn bank (trước chặn cả trang → tắt bank mà vẫn bắt nhập tên).
- Tắt hết → lời nhắn "chưa mở nạp tiền trực tuyến". Đang có QR chờ mà admin vừa tắt bank → vẫn hiện QR đó.
- Menu "Khoản nạp Binance" hiện cả site con (con bật được Binance Pay với khoá riêng; khoản thiếu ghi chú admin gán ở đây).
**Files:** `views/Client/Recharge/{RechargePage,ManualDepositPanel}.tsx`, `views/Client/Admin/SiteSettings/tabs/{TabPayment,DepositMethodsSection}.tsx`,
`hooks/apis/usePaymentMethods.ts`, `components/layout/vertical/VerticalMenu.tsx`

#### 13.N+79 Màn admin: ô chọn khách để tự gán khoản nạp không ai nhận (01/10/2026)

**Anh Long:** *"admin có quyền nạp cho user có gmail, username hoặc id bất kì nếu thấy và ghi vào phần
lịch sử"*.

**Vấn đề:** khoản tiền không ai nhận thì nút "Duyệt → cộng tiền" **bị mờ vĩnh viễn** — máy không biết
cộng cho ai mà giao diện chưa có chỗ chọn. Đường cứu cuối cùng lại không bấm được.

**Thêm:** component `ChonKhach` trong `BinanceDepositsPage` — ô tìm theo **ID / email / tên**, kết quả
hiện tên + email + ID + số dư để admin **nhìn rõ mình đang cộng cho ai** trước khi bấm. Chọn xong hiện
thanh xác nhận "Sẽ cộng cho …" kèm nút Đổi; lúc đó nút Duyệt mới bật.

**2 điểm phải giữ khi sửa tiếp:**
1. 🔴 **Khách đã chọn lưu theo TỪNG khoản** (`Record<depositId, khach>`), không dùng một biến chung —
   dùng chung thì chọn ở khoản này lại vô tình cộng cho khoản khác.
2. Kết quả tìm phải hiện **đủ tên + email + ID**, không chỉ tên: tiền vào ví ở đường này không có bằng
   chứng nào máy kiểm được, chỉ có mắt người.

**Nghiệm thu bằng trình duyệt thật:** gõ "khachtest" → chọn → Duyệt → số dư khách 0đ → **130.000đ**,
lịch sử có `admin_tu_gan_khach` kèm email + ID + admin nào.

**Files:** `src/views/Client/Admin/BinanceDeposits/BinanceDepositsPage.tsx`,
`src/hooks/apis/useBinanceDeposits.ts`

#### 13.N+78 Nạp Binance: khách tự nhận khoản tiền của mình + màn admin duyệt (01/10/2026)

**Anh Long:** *"nếu không tự động được thì user điền mã giao dịch vào có cộng tiền nếu > min được không"*
→ *"sao lại gõ tài khoản á, phải gõ mã giao dịch mới được chứ"*.

**🔴 BÀI HỌC — một giao diện tôi làm xong rồi phải bỏ, đừng làm lại:**
Bản đầu cho khách **CHỌN khoản trong danh sách** rồi khai **TÊN tài khoản Binance** (vì tưởng mã dài quá
khách không copy nổi). Sai, và sai nặng hơn sự bất tiện:
- Binance **che tên** người gửi (`Tran V***`) → ai gõ "Tran" cũng "khớp" → nhãn **KHỚP** ở màn admin
  sinh ra từ phép đoán, làm admin tin tưởng hơn dựa trên bằng chứng yếu hơn.
- Danh sách đó buộc phải **phơi số tiền + giờ của khách khác** cho mọi người xem.

Nay khách dán **MÃ GIAO DỊCH** — chỉ người đã chuyển tiền mới thấy nó trong lịch sử Binance của chính họ.
Bỏ hẳn danh sách. **Đừng thêm lại.**

**Làm:**
- `BinancePayPanel.tsx` (mới) — gắn vào `RechargePage` ở nhánh `cachNap === 'binance_pay'`: hiện ghi chú
  cần điền → "Đã chuyển tiền mà chưa được cộng?" → **ô dán mã giao dịch** (kèm hướng dẫn tìm mã ở đâu
  trong app Binance) → đủ mức tối thiểu thì cộng tiền NGAY. Kèm "Yêu cầu của bạn" để khách tự theo dõi.
- `BinanceDepositsPage.tsx` (mới) + route `admin/binance-deposits` + menu (ẩn ở site con).
- `useBinanceClaims.ts` · `useBinanceDeposits.ts` (mới).

**3 điểm phải giữ khi sửa tiếp:**
1. 🔴 **KHÔNG có hook/endpoint liệt kê khoản chưa có chủ.** Đã bỏ vì nó phơi thông tin khách khác —
   xem bài học trên.
2. **Ghi chú nạp tiền do MÁY CHỦ ghép sẵn** kèm mã khách (`deposit_note`), FE không tự ghép: FE ghép mà
   lấy sai mã khách là tiền chạy vào ví người khác. Hook `useDepositNote()`.
3. 🔴 **Số dư nằm ở REDUX (`state.user.sodu`), KHÔNG phải TanStack Query** → `invalidateQueries` không
   chạm tới nó. Cộng tiền xong phải `POST /me` rồi `dispatch(setUser())`, đúng khuôn luồng nạp bank.

**Hai lỗi tự bắt được khi nghiệm thu bằng trình duyệt** (đọc code không thấy):
1. Dòng giải thích nút "Từ chối yêu cầu" hiện ở các khoản **không có** nút đó (ngược điều kiện).
2. Cộng tiền xong mà **số dư trên thanh bên vẫn hiện số cũ** → khách tưởng chưa nhận được, đi khai lại.
   Nguyên nhân: số dư ở Redux (điểm 3 trên).

**Nghiệm thu bằng trình duyệt thật** (Playwright): dán mã → "Đã cộng 195.000đ vào ví của bạn", mục
"Yêu cầu của bạn" hiện "đã cộng tiền", số dư thanh bên + đầu trang đổi **2.393.800đ → 2.588.800đ** ngay.

**Files:** `src/views/Client/Recharge/BinancePayPanel.tsx`, `src/views/Client/Admin/BinanceDeposits/BinanceDepositsPage.tsx`,
`src/hooks/apis/{useBinanceClaims,useBinanceDeposits,usePaymentMethods}.ts`,
`src/views/Client/Recharge/RechargePage.tsx`, `src/components/layout/vertical/VerticalMenu.tsx`,
`src/app/[lang]/(private)/(client)/admin/binance-deposits/page.tsx`

#### 13.N+77 Cài đặt: màn cấu hình nạp crypto đầy đủ (tỷ giá, mức tối thiểu, khoá API) (01/10/2026)

**Anh Long:** *"cấu hình thông tin binance và crypto ở đâu"* → *"có làm luôn"*.

Mở rộng `SiteSettings/tabs/CryptoDisplaySection.tsx` từ 1 công tắc thành màn cấu hình đủ:
- **Số liệu vận hành:** tỷ giá VNĐ/USDT · mức tối thiểu Binance · mức tối thiểu on-chain · tiền tố
  ghi chú. Lưu bằng nút riêng "Lưu cấu hình crypto".
- **4 ô khoá bí mật** kiểu `password`: Binance key/secret · BscScan key · xpub ví.
- Công tắc "hiện cho IP Việt" vẫn **lưu ngay khi bật/tắt** (cần phản hồi tức thì để xem giao diện).

**⚠ CÁCH Ô KHOÁ HOẠT ĐỘNG — đừng "sửa cho tiện":** máy chủ KHÔNG trả khoá nguyên văn về đây (trả về
là khoá đi qua mạng + nằm trong trình duyệt), chỉ trả `{has_value, masked}`. Nên ô nhập **luôn rỗng**
khi mở lại, và placeholder/helper hiện `đang lưu: ••••1234`. Máy chủ coi **rỗng = giữ nguyên** → admin
sửa tỷ giá rồi bấm Lưu mà không mất khoá. Nếu ai đổi thành "rỗng = xoá" thì mất khoá API ngay.

Có cảnh báo riêng khi **tỷ giá = 0**: nói rõ hệ thống sẽ không cộng đồng nào cho khách nạp crypto —
đó là chốt an toàn có chủ đích, không phải lỗi.

**Đã đo:** lỗi TypeScript 294 trước và sau (0 lỗi mới, không lỗi nào ở file vừa sửa).
Dùng `toast.info`, không `toast.success`; không hardcode màu.

**Files:** `SiteSettings/tabs/CryptoDisplaySection.tsx`

#### 13.N+76 Cài đặt: công tắc hiện crypto cho cả IP Việt Nam (01/10/2026)

**Vấn đề:** luật "chỉ IP nước ngoài thấy crypto" bị cứng hoá ở BE → admin **không có cách nào xem
được giao diện nạp crypto**, vì máy dev không có header `CF-IPCountry` nên luôn bị coi là VN.

**Thêm:** `SiteSettings/tabs/CryptoDisplaySection.tsx` (mới) — một công tắc "Hiện cách nạp crypto
cho cả khách IP Việt Nam", tự tải/tự lưu qua `admin/crypto-settings`, **không dùng nút "Lưu cấu
hình" chung** nên bật/tắt có hiệu lực ngay và không ảnh hưởng mục khác. Nhúng vào cuối
`tabs/TabPayment.tsx`.

⚠ **Vì sao nhúng vào tab có sẵn, KHÔNG thêm tab mới:** `availableTabs` trong `SiteSettingsForm.tsx`
dùng **số thứ tự**, và tab đang mở được **lưu lại** (localStorage). Chèn tab mới vào giữa sẽ làm
lệch toàn bộ chỉ số → admin mở ra thấy nhầm tab.

Màn hình cũng hiện **trạng thái mở thật** của Binance Pay / USDT dạng chip **chỉ-để-xem** (không cho
sửa ở chặng này), kèm cảnh báo: chúng chỉ được mở khi phần nối Binance/blockchain xong, mở sớm thì
khách chọn xong không có màn hình nào để nạp.

`RechargePage` **không phải sửa** — nó vốn vẽ theo đúng những gì máy chủ trả về.

**Đã đo:** lỗi TypeScript 294 trước và sau (0 lỗi mới, không lỗi nào ở 2 file vừa sửa).
Theo luật dự án: dùng `toast.info`, không `toast.success`; không hardcode màu (dùng MUI + biến CSS).

**Files:** `SiteSettings/tabs/CryptoDisplaySection.tsx` (mới) · `SiteSettings/tabs/TabPayment.tsx`

#### 13.N+75 Nút "xác nhận gia hạn thành công" ở 2 chỗ admin hay dùng (27/09/2026)

**Vấn đề:** chức năng đã có đủ (BE + hook `useRenewalConfirm`), nhưng nút chỉ nằm ở trang chi tiết
đơn PHÍA KHÁCH — chữ "OK" 10px trong bảng lịch sử gia hạn. Hai chỗ admin thật sự làm việc thì không
có: trang danh sách đơn (chỉ có *Thử lại* / *Bỏ qua*) và modal chi tiết đơn của admin (panel "Lịch
sử gia hạn" không có nút nào).

**Thêm:**
- `Admin/Orders/AdminOrdersPage.tsx` — nút ✓ xanh cho đơn trạng thái 12 (*Gia hạn lỗi*), cạnh
  *Thử lại*. Gửi `order_id` (trang này không biết id lịch sử → BE tự dò, xem BE 15.N+67).
- `Admin/TransactionHistory/OrderDetailModal.tsx` — nút "Đã gia hạn thành công" trên từng dòng
  lịch sử có trạng thái 3/6. Gửi `history_id` (ở đây biết chính xác dòng nào).
- Cả hai đều có **hộp xác nhận nói rõ HẬU QUẢ**, không chỉ "chắc chưa": cộng thêm bao nhiêu ngày ·
  **KHÔNG thu thêm tiền** · không hoàn tác được · chỉ dùng khi NCC đã gia hạn thật.

**Lưu ý:** dùng `toast.info` theo quy tắc dự án (code cũ trong `AdminOrdersPage` còn `toast.success`
— không sửa lây, ngoài phạm vi). `useRenewalConfirm` đã invalidate `['orderHistories']`, khớp tiền tố
`['orderHistories', orderId]` nên modal tự nạp lại.

**Không làm:** không thêm nút "Hoàn tiền" vào 2 chỗ mới; không đổi nút "OK" cũ ở trang khách.

**Files:** `Admin/Orders/AdminOrdersPage.tsx` · `Admin/TransactionHistory/OrderDetailModal.tsx`

#### 13.N+74 Form NCC: khai URL xoay theo từng loại đơn hàng — và không ăn mất khoá mới (22/09/2026)

**Vấn đề:** BE thêm 4 khoá cấu hình xoay (`url_source`, `url_by_type`, `url_allow_hosts`,
`response.seconds_field` — xem BE 15.N+66). Nhưng `buildApiConfig` **dựng lại khối `rotate` từ một
danh sách cố định**, còn BE trộn **nông** (`array_merge` ở `ProviderController:203`) → khoá nào form
không khai là bị THAY NGUYÊN CỤC. Thêm ở BE mà quên form = admin mở NCC bấm Lưu là mất sạch, xoay
hỏng lại. Đây là lần thứ 5 dự án gặp bẫy này (xem `feedback_whitelist_rebuild_loses_keys`).

**Thêm:**
- `ProviderFormTypes.ts` — 4 field vào `ApiConfigRotate` + giá trị mặc định.
- `ProviderFormSerializer.ts` — vá **CẢ HAI chiều**: `parseApiConfig` (đọc lên) và `buildApiConfig`
  (ghi xuống). `url_by_type` hiện dưới dạng JSON, `url_allow_hosts` dạng danh sách ngăn phẩy.
  Chỉ gửi khoá khi admin có khai → NCC cũ không mọc khoá thừa.
- `sections/RotateSection.tsx` — khối "URL xoay khác nhau theo từng loại đơn hàng (tuỳ chọn)" nêu rõ
  thứ tự 3 nấc + ô "Field báo thời gian chờ lần xoay sau" + cảnh báo **thứ tự dòng ánh xạ
  `provider_key` quyết định hành vi, đừng kéo tuỳ tiện**.
- `scripts/check-provider-form-roundtrip.ts` (MỚI) — gác đúng lỗi trên: nạp cấu hình thật → parse →
  build ngược → phải còn nguyên. Chạy `npx tsx scripts/check-provider-form-roundtrip.ts` (dùng `tsx`
  đã có sẵn, không thêm phụ thuộc). Chạy trước khi vá: **4 mục hỏng**; sau khi vá: 7/7 đạt.

**Đã đo:** lỗi TypeScript trong `Provider/` trước sửa 7, sau sửa 7 — không phát sinh lỗi mới.

**Thêm (cùng ngày, anh Long báo "chưa hiển thị url xoay ở item"):** cột **"URL xoay"** trong bảng
proxy ở `Admin/TransactionHistory/OrderDetailModal.tsx`, cạnh cột "ID NCC". Hiện tên file endpoint
cho gọn (`key_xoay_port.php`), rê chuột thấy URL đầy đủ. Không có thì hiện `—`.
Site con KHÔNG nhận được field này (BE chặn — URL mang tên miền đối tác).

**Files:** `Provider/ProviderFormTypes.ts` · `Provider/ProviderFormSerializer.ts` ·
`Provider/sections/RotateSection.tsx` · `scripts/check-provider-form-roundtrip.ts` ·
`Admin/TransactionHistory/OrderDetailModal.tsx`

#### 13.N+73 Báo cáo admin hiện đủ 2 kiểu lãi: trên giá gốc và trên tổng thu (03/09/2026)

**Anh Long:** *"hiển thị 2 kiểu lãi trên giá gốc và lãi trên tổng thu giúp tôi"* — sau khi đặt
markup 15% mà báo cáo hiện 13% (xem BE 15.N+65: `15/115 = 13,04%`, không phải mất tiền).

**Sửa:** module dùng chung `src/utils/profitMetrics.ts` giữ công thức, nhãn, tooltip và ngưỡng màu
ở MỘT chỗ để 6 màn hình không lệch chữ lệch số:
- `markupPercent()` = lãi ÷ giá vốn · `marginPercent()` = lãi ÷ doanh thu · `formatPercent()`
  (`12,9%`, dấu phẩy thập phân) · `profitColor()` / `profitBadgeClass()`.
- **Đổi ngưỡng màu**: cũ là xanh ≥40% / vàng ≥20% / còn lại đỏ → bán đúng markup 15% chỉ ra ~13%
  nên **mọi NCC đều đỏ dù đang lãi đúng thiết kế**. Mới: đỏ khi âm, vàng 0–10%, xanh trên 10%.

**Chỗ hiển thị (mỗi kiểu lãi 1 hàng / 1 cột riêng, kèm tooltip giải thích công thức):**

| Màn hình | File | Thay đổi |
|---|---|---|
| Dashboard — thẻ Lợi Nhuận | `RevenueProfitCards.tsx` | 1 dòng "Biên lợi nhuận" → 2 dòng |
| Dashboard — hero | `ProfitHero.tsx` | tách 2 dòng (giữ chữ trắng, nền gradient) |
| Dashboard — bảng NCC | `PartnerBreakdown.tsx` | cột "Biên lợi nhuận" → 2 cột Lãi/gốc · Lãi/thu |
| Báo cáo NCC — thẻ + bảng | `ProviderReportPage.tsx` | thẻ "Margin" → 2 thẻ; bảng thêm cột |
| Báo cáo NCC — modal + biểu đồ | `ModalStatistic.tsx` | ô "Margin" → 2 ô; chart thêm cột thứ 2 |
| Bảng đơn admin — cột Tổng | `AdminOrdersPage.tsx` | thêm 2 hàng, **chỉ site mẹ** (`!isChild`) |

**Site con giữ nguyên như cũ** (vẫn 1 con số trong ngoặc) theo yêu cầu "chỉ làm phần site mẹ".

**Bẫy đã xử:** biểu đồ margin khoá cứng `domain={[0, 100]}` → cắt cột ở **cả hai đầu**: NCC bán dưới
vốn (minproxy.io đang −11,1%) mất phần âm, mà lãi trên giá gốc vượt 100% (bán gấp đôi vốn) cũng bị
cụt ngọn. Đổi thành `[min(0, dataMin), max(100, dataMax)]` — vẫn giữ đủ 0–100 cho tỷ lệ thành công.

**Verify:** `npm run build` exit 0. `npx tsc --noEmit` — 0 lỗi mới ở 8 file đụng tới (4 lỗi còn lại
ở `ModalStatistic`/`ProviderReportPage` đã có sẵn trước khi sửa, đối chiếu bằng `git stash`).

**Files:** `src/utils/profitMetrics.ts` (mới), `src/hooks/apis/useFinancialReport.ts`,
`src/views/Client/Admin/Dashboard/{RevenueProfitCards,ProfitHero,PartnerBreakdown}.tsx`,
`src/views/Client/Admin/Provider/{ProviderReportPage,ModalStatistic}.tsx`,
`src/views/Client/Admin/Orders/AdminOrdersPage.tsx`

#### 13.N+72 🔴 Bỏ ép "tính theo gói" — hỏi thẳng admin trọn gói hay mỗi proxy (24/08/2026)

**Anh Long:** *"chọn gói hay tuỳ chọn, sau này nó có tuỳ chọn khác thì sao?"*

**Lỗi của 13.N+71:** bật "Quyết định giá bán" → tự đặt `price_quantity_mode = package`. Suy từ ĐÚNG
MỘT ca (gói dung lượng Proxyma) rồi áp cho mọi ca. Soi 20 SP prod mới lòi ra **SP #37 Static-V6
Multi Country bán theo số IP** (tuỳ chọn = 7 quốc gia) → bật công tắc là **khách mua 10 IP trả tiền
như 1 IP**.

Nặng hơn: ô gốc *"Giá theo số lượng"* nằm trong mục **Residential**, nên SP thường **không nhìn thấy
để sửa lại** — tự đặt ở chỗ admin không với tới được.

**Trả lời câu hỏi "sau này có tuỳ chọn khác thì sao":** *trọn gói / mỗi proxy* là tính chất của
**SẢN PHẨM**, không phải của tuỳ chọn — SP #37 thêm ô "loại IP" thì vẫn bán theo IP. Nên **KHÔNG đẻ
khoá mới ở cấp tuỳ chọn**: `price_quantity_mode` cấp SP đã có **6 chỗ trong BE đọc**, thêm khái niệm
thứ hai là phải vá cả 6 (đúng bẫy vừa vấp ở 15.N+60). Ô mới chỉ **mượn cái sẵn có ra đúng lúc admin
cần quyết**. Thêm tuỳ chọn thứ hai/ba sau này → không phải sửa gì.

**Làm:** bật `price_driver` → hiện `Alert` ngay dưới hàng đó, nói **hậu quả bằng số** kèm ô chọn:
- *Giá TRỌN GÓI* → "Khách mua 5 proxy vẫn trả đúng 1× giá của lựa chọn" (info)
- *Giá MỖI PROXY* → "Khách mua 5 proxy trả 5× giá của lựa chọn" (**warning** — để admin phải nhìn)

Không đặt mặc định hộ: giữ nguyên chế độ SP đang dùng, chỉ đưa ra trước mặt.

**An toàn:** 0 SP nào bật `price_driver` (kiểm cả 2 site) → không có dữ liệu nào bị ép sai cần vá lại.
**Verify:** tsc 294 = baseline.
**Files:** `src/views/Client/Admin/ServiceType/ServiceFormModal.tsx`

#### 13.N+71 Hai rào cho "Quyết định giá bán" — chống bán hớ (23/08/2026)

Đi kèm BE 15.N+60 (rà soát 15.N+59). Bản trước cho bật công tắc giá ở **mọi** sản phẩm, sinh 2 lỗ:

**Rào 1 — sản phẩm nhiều mốc thời hạn thì không cho bật.** Giá của lựa chọn hiện là MỘT con số
phẳng, không phân biệt 30/60/90 ngày — nhưng ngày hết hạn vẫn cộng đủ theo mốc khách chọn. Bật ở
sản phẩm nhiều mốc = khách chọn mốc dài nhất mà trả tiền như mốc ngắn nhất.
Cũng chặn luôn sản phẩm tính tiền theo ngày (khách tự nhập thời hạn).

**Rào 2 — bật công tắc giá thì tự đặt "Giá theo số lượng" = tính theo gói.** Mặc định hệ thống là
*nhân*; admin bật giá gói 30GB mà quên đổi thì khách mua 5 cái = **10.000.000đ**. Không đặt lén:
dòng chú thích dưới ô ghi rõ *"đã đặt Giá theo số lượng = tính theo gói"*.

Chặn **BẬT** chứ không khoá ô: lỡ bật rồi vẫn TẮT được, không nhốt admin. Đang bật mà sản phẩm
thành không hợp lệ → ô chuyển đỏ kèm lý do.

⚠ **Đây là rào ở FORM, không phải ràng buộc ở dữ liệu.** BE không từ chối sản phẩm vừa bật
`price_driver` vừa có nhiều mốc thời hạn — sửa thẳng `metadata`, hoặc sản phẩm site con nhập từ
mẹ, thì đi vòng qua được. Chấp nhận vì hiện form này là nơi khai duy nhất; muốn bịt hẳn thì phải
thêm luật ở `ServiceTypeController` lúc lưu.

👉 **Luật nằm gọn trong `chanQuyetDinhGia` (một `useMemo`)** — sau này khai được giá theo
(lựa chọn × thời hạn) thì xoá đúng hàm đó là tháo rào, không phải đi lục component con.

Kèm: `baseUnitPrice` ở CheckoutModal lấy theo giá lựa chọn — không thì gói rẻ hơn giá chung của
sản phẩm sẽ hiện gạch ngang **giảm giá ảo**.

**Verify:** tsc 294 = baseline.
**Files:** `src/views/Client/Admin/ServiceType/ServiceFormModal.tsx`,
`src/components/checkout-modal/CheckoutModal.tsx`

#### 13.N+70 Ô "Quyết định giá bán" + giá riêng cho từng lựa chọn (23/08/2026)

Đi kèm BE 15.N+59 — "chọn mẫu áo nào thì bao nhiêu tiền".

**Form sản phẩm** (`ServiceFormModal`): mỗi trường tuỳ chọn thêm ô **"Quyết định giá bán"**.
Bật lên → mỗi dòng lựa chọn hiện thêm 2 ô **Giá bán** và **Giá vốn**.
· CHỈ cho `select` — text/number khách tự gõ, không có bảng giá để tra.
· Bật ô này thì trường **tự động thành bắt buộc** + **tự tắt các trường khác** (chỉ một trường quyết giá).
· Ô Giá vốn **viền đỏ khi khai giá bán mà quên vốn** — báo cáo lãi lỗ sẽ sai.
· 2 ô giá **chỉ hiện khi bật công tắc** — không bật mà vẫn hiện thì thành ô bấm cho vui.

**Màn thanh toán** (`CheckoutModal`): giá đổi theo lựa chọn khách chọn. Đảo lại chú thích cũ
*"KHÔNG override theo option price"* — nay có override, nhưng chỉ khi SP khai `price_driver`.

⚠ Vá đủ 4 chỗ (bẫy mất khoá — lần thứ 6): kiểu `PurchaseOption` · **đọc lên** (`price_driver: !!f.price_driver`) ·
**ghi xuống** (`buildField`) · ô nhập. `price`/`cost` của từng lựa chọn tự sống nhờ `...o` và `optExtra` sẵn có.

**Verify:** tsc 294 = baseline (có lúc 298 do thiếu khai kiểu — đã bổ sung, so bằng `comm` với baseline).

**Files:** `src/views/Client/Admin/ServiceType/ServiceFormModal.tsx`, `src/components/checkout-modal/CheckoutModal.tsx`

---

#### 13.N+69 Ô cấu hình "Khi nhà cung cấp giao THIẾU" (23/08/2026)

Đi kèm BE 15.N+58. Admin chọn cách xử theo TỪNG nhà cung cấp, ngay dưới phần mã lỗi (cùng ngữ cảnh
"khi mua có chuyện"):
· **Chờ mua bù rồi hoàn (mặc định)** · **Chờ mua bù rồi hoàn — đặt thời gian riêng** ·
**Hoàn phần thiếu ngay, không chờ**

Nhãn nói HẬU QUẢ, kèm một câu giải thích cách tính: *"Tiền hoàn = đơn giá × số lượng thiếu.
Phần đã giao vẫn giữ nguyên cho khách dùng."*

2 ô số giờ **chỉ hiện khi chọn chế độ CHỜ** — chế độ hoàn ngay không dùng tới, hiện ra là **điều
khiển chết** (admin gõ mà không có tác dụng gì).

⚠ Vá đủ **4 chỗ** như mọi lần: kiểu `PartialPolicy` · giá trị mặc định · **đọc lên** · **ghi xuống**.
Chỉ ghi khi admin CỐ Ý chọn; số giờ chỉ ghi cho chế độ chờ → cấu hình sạch, không đẻ khoá rỗng.

**Verify:** tsc 294 = baseline.

**Files:** `src/views/Client/Admin/Provider/{ProviderFormTypes.ts,ProviderFormSerializer.ts,sections/BuyConfigSection.tsx}`

---

#### 13.N+68 🔴 Ô "Gặp lỗi này thì" — cấu hình tự hoàn tiền CHƯA CÓ trong giao diện (23/08/2026)

**Anh Long:** *"đã thấy phần action trong phần hoàn tiền đâu nhỉ, tôi reload site mẹ rồi"*.
**Đúng — BE đã xong (15.N+56) nhưng FE chưa có ô nhập**, nên reload cũng không thấy gì.

**Thêm ô "Gặp lỗi này thì"** vào từng dòng mã lỗi (`BuyConfigSection`), nhãn nói HẬU QUẢ chứ không
nói tên kỹ thuật — admin đọc là biết tiền có tự về ví khách hay không:
**Thử lại (mặc định)** · **Hoàn tiền ngay cho khách** · **Dừng, chờ admin xử lý**.

⚠ **Phải vá ĐỦ 4 CHỖ, thiếu một là chọn xong bấm Lưu vẫn mất** — đúng bẫy "danh sách trắng làm mất
khoá" đã vấp 4 lần trong dự án:
1. `ErrorCodeRule` — khai kiểu `action`
2. **Đọc lên** (`deserialize`): thiếu → mở form ra ô đã về rỗng
3. **Ghi xuống** (`serialize`): thiếu → bấm Lưu là bay cấu hình
4. **Thêm dòng mới** (`appendErrorCode`): thiếu → dòng vừa thêm không có ô chọn

Chỉ gửi `action` khi admin CỐ Ý chọn — để trống thì không ghi khoá, cấu hình sạch và BE hiểu là
"thử lại" (giữ nguyên hành vi cũ).

**Verify:** tsc 294 = baseline.

**Files:** `src/views/Client/Admin/Provider/sections/BuyConfigSection.tsx`,
`src/views/Client/Admin/Provider/{ProviderFormTypes.ts,ProviderFormSerializer.ts}`

---

#### 13.N+67 Log xoay: chỉ xem ở ADMIN + hiện đủ payload/response (21/08/2026)

**Anh Long:** *"log tôi muốn nhìn ở phần admin (không phải ở user, màn hình user kể cả là admin cũng
không hiển thị)"*.

- `OrderDetail` (màn **KHÁCH**) trước đây mở log xoay cho admin ngay tại đó
  (`canViewRotateLog = isAdmin && !isChild`) → **tắt hẳn**. Log chứa địa chỉ API + dữ liệu thô của NCC;
  chỉ cần một lần nhầm tài khoản là lộ thông tin đối tác ra màn hình khách.
- Trang **Admin → Danh sách proxy** trước chỉ hiện `method + url`, nay thêm **payload** và
  **response thô của NCC** (thu gọn mặc định, lỗi thì tự bung) + **người gọi**
  (`context.called_by`, đánh dấu rõ khi KHÔNG phải chủ đơn).
- Màn **Admin → Chi tiết đơn** vốn đã hiện đủ payload/response — không phải sửa.

**Verify:** tsc 294 = baseline.

**Files:** `src/views/Client/HistoryOrder/OrderDetail.tsx`,
`src/app/[lang]/(private)/(client)/admin/order-items/page.tsx`

---

#### 13.N+66 Danh sách đơn: phân trang phía server, thôi tải hết đơn về trình duyệt (10/08/2026)

**Vấn đề:** trang "Đơn hàng của tôi" tải TOÀN BỘ đơn về rồi mới lọc + phân trang ở trình duyệt.
Tài khoản 8.538 đơn phải nuốt **8,92 MB / 3,4 giây mỗi lần mở**. Xem BE 15.N+52.

**Sửa:**
- `useHistoryOrders` nhận `{search, status, page, limit}`, trả `{rows, meta}`. `keepPreviousData` để
  đổi trang không nháy trắng.
- Bảng bật **`manualPagination`** + `pageCount`/`rowCount` từ `meta`. ⚠ Thiếu cờ này thì bảng tưởng
  `data` là toàn bộ và tự cắt tiếp → **trang 2 trở đi trắng trơn**.
- **Lọc trạng thái chuyển lên server** (lọc ở trình duyệt sau khi phân trang = chỉ lọc trong trang
  hiện tại, sai kết quả). Đổi bộ lọc → về trang 1 (đã có sẵn).
- Banner "N đơn đang chờ" + cơ chế tự làm mới 5s **đọc `meta.pending_count`** do server đếm trên toàn
  bộ danh sách — đếm theo trang hiện tại thì đứng ở trang 3 sẽ tưởng hết đơn chờ.
- Bỏ `getPaginationRowModel` (không còn dùng).

🔴 **Consumer thứ hai suýt bỏ sót:** `CreateTicketDialog` cũng gọi `useHistoryOrders()` để đổ dropdown
"Đơn hàng liên quan" — tức màn tạo ticket cũng đang tải ~9 MB chỉ để hiện một danh sách chọn. Nay lấy
**200 đơn gần nhất**. (Lần grep đầu để `| head` nên dòng này bị cắt mất — tsc mới lôi ra.)

**Verify:** tsc **294 = baseline**, so bằng `comm` với danh sách lỗi baseline → **0 lỗi mới**.

**Files:** `src/hooks/apis/useHistoryOrders.ts`, `src/views/Client/HistoryOrder/HistoryOrderPage.tsx`,
`src/views/Client/SupportTickets/CreateTicketDialog.tsx`

---

#### 13.N+65 Dung lượng gói GB hiện ở DANH SÁCH đơn + thanh tiến trình (09/08/2026)

**Vấn đề:** dung lượng còn lại chỉ hiện trong modal chi tiết. Khách có nhiều gói phải mở từng đơn mới
biết gói nào sắp hết.

**Sửa:** component dùng chung **`PackageUsage`** cho cả 2 màn (danh sách + chi tiết) — sửa cách trình
bày thì sửa một chỗ, không để hai chỗ lệch nhau như dòng Quốc gia từng bị.
- `variant='inline'` cho bảng danh sách · `variant='box'` cho modal.
- Thêm **thanh tiến trình**: con số trần trụi ("0.04/1.00 GB") bắt khách tự chia mới biết sắp hết chưa.
- **Sắp hết** (≥90% dung lượng HOẶC còn ≤3 ngày) → đổi sang đỏ. Vượt trần thì kẹp thanh ở 100%, không
  để tràn ra ngoài khung trông như lỗi giao diện.
- Modal ghi thêm dòng nhỏ "Số liệu lấy từ nhà cung cấp lúc …, cập nhật mỗi 30 phút" — số cũ 29 phút là
  chuyện bình thường, nói trước để khách khỏi tưởng sai.

**Files:** `src/components/PackageUsage.tsx` (mới), `src/views/Client/HistoryOrder/{HistoryOrderPage,
OrderDetail}.tsx`

---

#### 13.N+64 Ô "Info package": chỉ dẫn sai làm admin dán thừa `/{key}` (09/08/2026)

**Vấn đề:** ô nhập URL hỏng dung lượng gói ghi *"gọi {url}/{package_key}"* — admin đọc xong dễ tự dán thêm
`/{key}` vào cuối. URL thành `.../package/{key}/ABC123` → NCC trả **404**, mà lệnh chỉ ghi log rồi thôi:
khách vẫn không thấy dung lượng, **không có gì báo động**, 30 phút lại lặp lại.

**Sửa:** placeholder đổi thành `https://api.proxyma.io/api/reseller/info/package/{package_key}` (BE 15.N+49
nay nhận chỗ giữ chỗ), và chỉ dẫn viết theo HẬU QUẢ thay vì tên lệnh: *"Đặt {package_key} vào đúng chỗ mã
gói (kể cả trong ?param=). Bỏ trống thì mã gói được nối vào cuối. Cứ 30 phút hệ thống hỏi NCC một lần rồi
cập nhật 'còn bao nhiêu GB, còn mấy ngày' cho khách xem trong đơn — nhớ bật 'Đồng bộ dung lượng gói (GB)'
ở sản phẩm."*

**Files:** `src/views/Client/Admin/Provider/ResidentialProviderSection.tsx`

---

#### 13.N+63 Trường `select`: admin đặt cách hiển thị nhưng màn mua vẫn BUNG HẾT ra (09/08/2026)

**Vấn đề:** admin khai trường tuỳ chọn kiểu `select`, mong khách thấy một ô chọn gọn. Thực tế màn
thanh toán **bung toàn bộ lựa chọn ra màn hình**. Kiểm code: `CheckoutModal` **không hề đọc
`display_type` cho `select`** — chỉ đọc cho `combo` (L760). Với `select` nó tự đoán theo số lượng:

| Điều kiện | Vẽ ra |
|---|---|
| có cờ & ≤ 30 lựa chọn | lưới thẻ cờ — bung hết |
| > 8 lựa chọn | lưới pill + ô tìm kiếm — bung hết |
| ≤ 8 lựa chọn | radio — bung hết |

**Không có nhánh nào ra dropdown** → admin đặt gì cũng vô tác dụng. Lỗ thứ hai: ô "Cách hiển thị"
trong form sản phẩm **còn không có mục "Dropdown"** để chọn (chỉ có *Text (mặc định)* và *Cờ quốc gia*;
riêng `combo` mới có Dropdown).

**Sửa:**
- `CheckoutModal`: thêm nhánh `display_type === 'dropdown'` cho `select`, **đặt TRƯỚC** mọi nhánh đoán
  theo số lượng. Dùng lại `ComboDropdown` sẵn có, không dựng dropdown thứ hai. Nhãn đi qua
  `resolveLabel` nên trường quốc gia vẫn dịch theo ngôn ngữ.
- `ServiceFormModal`: thêm mục **"Dropdown (gọn, chọn 1 dòng)"**. Nhãn viết theo HẬU QUẢ thay vì tên kỹ
  thuật: `Text (mặc định)` → **"Tự động (bung hết ra)"**, kèm `helperText` đổi theo lựa chọn
  ("Hiện hết N lựa chọn ra màn hình" / "Khách bấm mở ra mới thấy danh sách").
- `ChildServiceFormModal`: nới kiểu `display_type` nhận `'dropdown'` — con nhận qua đồng bộ và tôn
  trọng y nguyên cài đặt của mẹ (con không có ô sửa riêng).

**Anh Long chốt: KHÔNG đảo mặc định.** Để trống = giữ đúng cách hiện trước giờ → sản phẩm đang bán
(SP27 3 lựa chọn · SP33 2 · SP37 7 · SP42 2 · SP con `rotate_period` 9) **không đổi giao diện** cho tới
khi admin tự bật.

**Verify:** tsc 294 = baseline (có lúc 295 do `selectedValue` là `string | undefined` — đã `|| ''`).
⚠ Chưa xem được bằng mắt: thẻ xem trước trong form admin chỉ vẽ dòng tóm tắt, không vẽ ô chọn thật —
nên đổi mục này phải mở màn mua thật mới thấy. `helperText` là chỗ bù lại bằng chữ.

**Files:** `src/components/checkout-modal/CheckoutModal.tsx`,
`src/views/Client/Admin/ServiceType/{ServiceFormModal,ChildServiceFormModal}.tsx`

---

#### 13.N+61 🔴 Site con: bấm "Đồng bộ" làm MẤT lựa chọn của trường combo → thẻ hiện SAI nước (09/08/2026)

**Triệu chứng thật trên `sieuthiseeding.vn`:** SP #20 "Rotate IPv4 Global test" có trường `location`
(Vị trí) khai `required: true` nhưng **không có khoá `options`** — khách mở mua thấy ô bắt buộc mà
trống rỗng. Kéo theo: `truongCoQuocGia()` nhận diện ô quốc gia qua `options[].flag`, mất options →
không nhận ra → thẻ **rơi về cột `country` = `vn,us`** → khách thấy cờ Việt Nam, trong khi sản phẩm
thật bán 8 nước US/GB/TH/KR/JP/ES/TW/PT **không có Việt Nam**. Đúng lỗi 05/08 (e9330a6) nhưng vào
bằng cửa khác.

**Nguyên nhân:** `ChildServiceFormModal` hàm `applySyncData` (~L1907, chạy khi bấm **Đồng bộ**) map
custom_fields mà **thiếu `__raw: f`**. Lúc Lưu, `out = { ...(__raw || {}) }` thành object RỖNG; nhánh
dựng lại options chỉ chạy cho `type === 'select'`, mà `location` là **`combo`** → options bay sạch.
Hai nhánh sync kia (L312, L467) đã có `__raw` — **chỉ nhánh này sót**. Tức nút "Đồng bộ" chính là thao
tác phá dữ liệu.

**Sửa:**
- Thêm `__raw: f` vào nhánh sync còn sót.
- **Chắn cuối ở chỗ Lưu**: trường không phải text/number mà kết quả ra `options` rỗng thì lấy lại từ
  state form (giữ cả `flag`/`values`). Không nhánh nào được phép để trường đi ra ngoài mất sạch lựa chọn.
- **Dữ liệu**: đã khôi phục 8 lựa chọn cho SP #20 trên con từ feed mẹ (script chỉ THÊM khoá `options`
  đang thiếu, đọc + sao lưu giá trị cũ trước khi ghi, chạy thử trước). Quét toàn bộ SP con: chỉ #20 dính.
  Kiểm sau khi sửa: feed con trả `so_option=8`, cờ `us,gb,th,kr,jp,es,tw,pt`.

#### 13.N+62 Cho admin chọn thẻ sản phẩm hiện quốc gia theo NGUỒN nào (09/08/2026)

**Vấn đề:** luật "có ô chọn thì ô chọn thắng, ẩn hẳn cột Quốc gia" bị **cắm cứng** trong
`productFieldsHelper`. Khi ô chọn hỏng (13.N+61), hệ thống **âm thầm** rơi về cột `country` sai mà
không ai biết vì sao — không có ô nào cho admin nhìn thấy hay đổi.

**Sửa:** thêm `metadata.country_display` với 5 mức, khai tập trung ở `productFieldsHelper`
(`NGUON_QUOC_GIA` + `NHAN_NGUON_QUOC_GIA` + `nguonQuocGiaCua`) — **một nguồn sự thật**, form và thẻ
dùng chung, không chép lại luật:

| Mức | Dòng từ cột `country` | Dòng từ ô chọn |
|---|---|---|
| `auto` (mặc định) | chỉ hiện khi KHÔNG có ô chọn quốc gia | hiện |
| `options` | ẩn | hiện |
| `column` | hiện | ẩn |
| `both` | hiện | hiện |
| `hidden` | ẩn | ẩn |

Cờ chi phối **cả hai** dòng, không riêng dòng cột — có vậy "Chỉ ô Quốc gia cơ bản" và "Ẩn" mới đúng
nghĩa. `auto` giữ **nguyên xi** hành vi cũ nên sản phẩm chưa khai gì không đổi cách hiện.

**UI:** ô "Thẻ SP hiện quốc gia theo" ở `ServiceFormModal` (mẹ) và `ChildServiceFormModal` (con), kèm
câu giải thích đổi theo lựa chọn. Form con còn nhét cờ này vào object **preview** → admin đổi là thấy
thẻ xem trước đổi ngay, không thành điều khiển chết.

⚠ **Bẫy đã tránh:** `country_display` được khai vào `KHOA_FORM_QUAN_LY` của `ServiceFormModal` **và**
ghi lại tường minh trong `metadataFinal` — nằm trong danh sách mà không tự ghi là mở ra bấm Lưu bay mất
(bài học 05/08, đã vấp 3 lần).

**Verify:** tsc 294 = baseline.

**Files:** `src/app/[lang]/(private)/(client)/components/proxy-card/productFieldsHelper.tsx`,
`src/views/Client/Admin/ServiceType/{ServiceFormModal,ChildServiceFormModal}.tsx`

---

#### 13.N+60 Hiện thuộc tính khách đã chọn ở đơn hàng + trang proxy (09/08/2026)

**Vấn đề:** khách mở đơn đã mua không thấy mình đã chọn gì (Nhà mạng nào, Vị trí nào) — cả ở danh sách
đơn, chi tiết đơn lẫn trang `order-items`. FE **không vẽ ở đâu cả**, dù BE có sẵn dữ liệu.

**Sửa:** BE trả `purchase_attributes` (đã là nhãn tiếng người — xem BE 15.N+48). FE thêm **một** component
dùng chung `PurchaseAttributes` cho cả 3 màn:
- `HistoryOrderPage` — chip dưới tên sản phẩm, quá 3 thì gộp "+N" (hover xem đủ).
- `OrderDetail` — khối "Tuỳ chọn khi mua", mỗi thuộc tính một dòng nhãn — giá trị.
- Trang `order-items` — cột "Thuộc tính" mới (mọi proxy cùng đơn hiện giống nhau vì khách chọn 1 lần
  cho cả đơn).

**Cố ý KHÔNG dò nhãn ở FE.** FE chỉ vẽ cái BE đã dịch. Dò lại ở FE là chép luật ra chỗ thứ hai, mà lệch
luật chính là thứ đẻ ra bug (bài học dòng Quốc gia trên thẻ sản phẩm — 13.N+50/e9330a6).
Cờ dùng chung `fixCountryCode` của `tagConfig`, không tự chế lại.

**Verify:** tsc 294 = baseline. Gọi API thật bằng JWT: `/api/get-order` và `/api/order-items` đều trả
`purchase_attributes` đúng nhãn tiếng Việt.

**Files:** `src/components/PurchaseAttributes.tsx` (mới), `src/views/Client/HistoryOrder/
{HistoryOrderPage,OrderDetail}.tsx`, `src/app/[lang]/(private)/(client)/order-items/page.tsx`,
`src/hooks/apis/useOrderItems.ts`

---

#### 13.N+59 🔴 Ô số lượng cho gõ tới 9999 + không nói trần cho khách (09/08/2026)

**Vấn đề:** cùng ổ với 13.N+58 — `RotatingProxyPage` render `<CheckoutModal>` **thiếu luôn `minQuantity`/
`maxQuantity`** (ProxyCard có, trang proxy xoay thì sót) → modal lấy mặc định **1..9999**, khách gõ 500 rồi
BE mới trả 422 "Số lượng tối đa là 100". Mặc định của modal (9999) còn **lệch 100 lần** so với mặc định BE
(`QuantityLimitService::DEFAULT_MAX = 100`). Và khi chạm trần thì nút "+" chỉ mờ đi, ô lặng lẽ không nhận
chữ — khách tưởng web hỏng chứ không biết là đã hết mức.

**Sửa:**
- `RotatingProxyPage`: truyền `minQuantity`/`maxQuantity` từ `plan.min_quantity`/`plan.max_quantity`.
  Áp cho **cả sản phẩm gói GB** — gói cũng có trần do admin site mẹ đặt.
- `CheckoutModal`: mặc định `maxQuantity` 9999 → **100** (khớp BE). `ProxyCard`: bỏ `?? 9999` → `?? 100`.
- `CheckoutModal`: thêm dòng **nói thẳng trần** ngay dưới ô số lượng — "Mỗi đơn mua từ 1 đến 100 proxy",
  chạm trần thì thêm "— đã chạm mức tối đa". Sản phẩm khoá cứng (min=max, ví dụ ISP) đổi câu thành
  "bán cố định N proxy mỗi đơn". CSS `.qty-limit-note` trong `checkout-modal/styles.css`.
- Cấu hình mâu thuẫn (tối thiểu > tối đa, thường do con đặt mức tối thiểu cao hơn trần mẹ): BE chặn mọi
  số lượng → modal nói thật "Sản phẩm đang cấu hình sai số lượng — chưa đặt mua được", thay vì vẽ câu
  vô nghĩa "mua từ 10 đến 5".
- **Site con**: `ChildServiceFormModal` khi Kiểm tra/Đồng bộ SP mẹ nay **kéo trần mẹ về** (`setValue`
  min/max_quantity) thay vì giữ mặc định 1..100 của form. `childConfigDiff` so thêm trần số lượng và
  cảnh báo tại chỗ nếu con đang để rộng hơn mẹ ("mẹ sẽ từ chối đơn trên N") — vì con trừ tiền trước,
  mẹ từ chối sau thì đơn treo, không tự hoàn tiền.
- 🔴 **Modal con phải TỰ GỬI `provider_min_quantity`/`provider_max_quantity`** vào metadata. Rà soát mới
  lộ ra: luồng tạo SP con của modal đi qua `add-service-type` (`ServiceTypeController::store`), **KHÔNG**
  qua `import()` của BE — nên bản vá BE một mình là vô tác dụng với đường chính, SP tạo bằng modal sẽ
  không hề bị kẹp trần. Đặt cạnh `provider_renewable` theo đúng nếp có sẵn của file.
- Ô "SL tối đa" trong form con thêm `helperText` nói trần mẹ ("Site mẹ cho tối đa N", vượt thì cảnh báo
  "gõ cao hơn KHÔNG có tác dụng") — không có dòng này thì đó là **ô chết**: admin gõ 500, hệ thống vẫn
  chỉ cho 100 mà không báo gì.
- `useSupplierProducts`: khai `min_quantity`/`max_quantity` trong type `SupplierProduct`.

**Verify:** tsc **294 = baseline** (có lúc lên 298 do thiếu 2 field trong type — đã khai đủ, về lại 294).

**Files:** `src/views/Client/RotatingProxy/RotatingProxyPage.tsx`, `src/components/checkout-modal/
{CheckoutModal.tsx,styles.css}`, `src/app/[lang]/(private)/(client)/components/proxy-card/ProxyCard.tsx`,
`src/views/Client/Admin/ServiceType/ChildServiceFormModal.tsx`, `src/utils/childConfigDiff.ts`,
`src/hooks/apis/useSupplierProducts.ts`

---

#### 13.N+58 🔴 Trang mua proxy XOAY: SP gói vẫn NHÂN GIÁ theo số lượng (thiếu priceQuantityMode) (09/08/2026)

**Vấn đề:** nhập số lượng cho SP gói (residential) ở trang mua proxy xoay → tổng tiền vẫn ×số lượng, dù
BE charge + metadata đã đúng (15.N+44/45). Gốc: **`RotatingProxyPage`** render `<CheckoutModal>` mà
**KHÔNG truyền `priceQuantityMode`** → CheckoutModal mặc định `'multiply'` → total = đơn giá × số lượng.
(ProxyCard có truyền — nhưng trang proxy XOAY dùng RotatingProxyPage, không dùng ProxyCard → bị sót.)

**Sửa:** `RotatingProxyPage` truyền `priceQuantityMode={plan.metadata?.price_quantity_mode === 'package'
? 'package' : 'multiply'}` vào CheckoutModal. Trang proxy TĨNH đi qua ProxyCard nên đã đúng sẵn.

**Verify:** tsc 294=baseline. Với metadata.price_quantity_mode='package' (đã backfill con) → CheckoutModal
line 324 total = đơn giá (không nhân).

**Files:** `src/views/Client/RotatingProxy/RotatingProxyPage.tsx`

---

#### 13.N+57 Site con: bảng đối chiếu cấu hình mẹ↔con khi kiểm tra/đồng bộ (Mới/Bỏ/Đổi) (09/08/2026)

**Vấn đề:** con "Đồng bộ" SP mẹ → **ghi đè lặng lẽ** (set thẳng options/giá/mode), admin không thấy đã đổi
gì. Nhánh đồng bộ còn dựng lại options **không giữ `__raw`** → âm thầm BỎ khoá lạ (region/city phụ thuộc).

**Sửa:**
- Thêm helper thuần `src/utils/childConfigDiff.ts` — so cấu hình con↔mẹ, trả danh sách Mới/Bỏ/Đổi
  (price_quantity_mode, kind, track_package_usage, rotation, và từng trường/lựa chọn custom_fields).
- `ChildServiceFormModal`: mọi nút Kiểm tra/Đồng bộ gọi `runConfigDiff(data)` → hiện **panel Mới/Bỏ/Đổi**
  ở đầu form. Admin xem rồi bấm **Cập nhật** để lưu, hoặc **Hủy**. Hết ghi đè/bỏ khoá lặng lẽ.
- Vá nhánh đồng bộ dựng options: thêm `__raw` (giữ depends_on/options_by_parent/components).

**Verify:** tsc 294=baseline (0 lỗi mới; các lỗi SupplierProduct trong file là có sẵn). BE checkByCode trả
đủ field (15.N+46).

**Files:** `src/utils/childConfigDiff.ts` (mới), `src/views/Client/Admin/ServiceType/ChildServiceFormModal.tsx`

---

#### 13.N+56 Sửa SP (EditServicePage): ô Quốc gia trống với SP đa quốc gia (09/08/2026)

**Vấn đề:** trang `/admin/service-type/edit/[id]` — ô "Quốc gia" hiện TRỐNG với SP có nhiều nước
(vd `vn,us`). Reset truyền `country` dạng CHUỖI `'vn,us'` vào ô **single-select hardcode chỉ có mỗi
`'vi'`** → không khớp option nào → trống.

**Sửa:** ô Quốc gia → **multi-select đủ nước + cờ** (options từ `useCountries`, `renderValue` hiện cờ),
giống `ChildServiceFormModal`. Giữ form value dạng CHUỖI (tách khi hiển thị / gộp khi lưu) → không đụng
schema/submit. Form modal (ChildServiceFormModal) đọc country đúng sẵn nên không cần sửa.

**Verify:** tsc 294=baseline, 0 lỗi mới.

**Files:** `src/views/Client/Admin/ServiceType/EditServicePage.tsx`

---

#### 13.N+55 Site con: import SP mẹ — preview KHÔNG hiện quốc gia/lựa chọn (09/08/2026)

**Vấn đề (admin site con, luồng IMPORT MỚI):** vào tạo SP con → chọn/nhập code SP mẹ → bấm "Kiểm tra"
→ preview (ProxyCard) hiện **thiếu quốc gia + các lựa chọn cấu hình** (country_flag, combo location…),
khác hẳn cách site mẹ hiển thị. "Site mẹ thế nào con phải thế ấy" nhưng con không giống.

**Gốc rễ (đã trace, không đoán):** trong `ChildServiceFormModal`, useEffect chạy khi chọn SP mẹ
(`selectedProduct = checkedProduct`) set `country` + giá + thông số kỹ thuật, **nhưng KHÔNG set
`purchaseOptions`** (custom_fields). Preview (`previewProvider`) đọc `purchaseOptions` → rỗng → ProxyCard
không có trường quốc gia/lựa chọn để vẽ. Chỉ nhánh EDIT / auto-sync mới set `purchaseOptions`, nên
**luồng import MỚI bị sót** — đúng 4 handler "Kiểm tra" đều không set (vá rải rác thiếu).

**Sửa:** thêm `setPurchaseOptions(...)` từ `selectedProduct.custom_fields` vào **đúng useEffect
selectedProduct** — chỗ này chạy cho MỌI luồng Kiểm tra → một nguồn sự thật, không phải sửa 4 nơi.
Map giống hệt nhánh edit (fallback `provider_value = value/key`, giữ khoá lạ ở `__raw`).

**Verify:** tsc **294 = baseline** (0 lỗi mới). Dữ liệu: `checkByCode` trả `custom_fields`
(location country_flag VN/US + cờ) + `country='vn,us'` → preview đủ dữ liệu để vẽ đúng như mẹ.
⚠ Chưa chụp được preview sau vá vì màn admin cần đăng nhập — anh Long verify trên site con thật.

**Files:** `src/views/Client/Admin/ServiceType/ChildServiceFormModal.tsx`

---

#### 13.N+54 Lấy IP gốc & Kiểm tra proxy: bỏ chạy tuần tự, hiện IP thật và lý do lỗi (08/08/2026)

**Vấn đề.** Chi tiết đơn lấy IP gốc bằng vòng `for … await` từng con (10s/con, tự chạy khi mở đơn);
trang Kiểm tra proxy dùng hàng đợi `maxConcurrentChecks = 1` (15s/con). 100 proxy = 16–25 phút.
Chi tiết nguyên nhân phía máy chủ: BE 15.N+43.

**Sửa — dùng chung hook `useProxyCheck`** (chia lô 10, gọi nhiều lượt, máy chủ chạy song song
trong lô, trả kết quả về sau MỖI lô):

- `OrderDetail` + `OrderDetailModal` (admin): bỏ vòng lặp tuần tự → điền IP gốc dần theo lô.
  Có thẻ huỷ, đóng đơn giữa chừng thì dừng, không ghi trạng thái vào component đã tháo.
- `CheckProxyForm`: bỏ toàn bộ máy hàng đợi (`queueRef`/`activeChecksRef`/mutation) → gọi theo lô.

**Bốn lỗi đúng-sai sửa kèm:**

1. 🔴 **Hai nút Copy chép chéo nhau.** Nút ở ô "Proxy đang hoạt động" chép danh sách **lỗi**, nút ô
   "ngưng hoạt động" chép danh sách **thành công** — cả nội dung lẫn câu thông báo đều ngược.
2. 🔴 **Bảng không có cột IP.** Trường `ip` có trong dữ liệu nhưng chưa bao giờ được vẽ ra, mà giá
   trị lại là host khách vừa gõ. Thêm cột **"IP gốc"** hiện IP thoát thật đo được.
3. 🔴 **Lý do lỗi không hiện ở đâu cả.** Máy chủ trả `message` ("sai mật khẩu", "quá thời gian chờ",
   "IP chưa được cho phép") nhưng bảng không có chỗ hiển thị → khách chỉ thấy chữ đỏ "Ngưng hoạt
   động" mà không biết phải sửa gì. Nay hiện ngay dưới nhãn trạng thái.
4. **Ô "Định dạng Proxy" là điều khiển chết** — chỉ còn 1 lựa chọn. Ban đầu bỏ hẳn; **sau đó
   08/08 làm lại thành dropdown THẬT** (xem mục dưới) theo yêu cầu anh Long. Cột "Loại" hiện thêm
   **định dạng máy chủ nhận ra** để khách tự đối chiếu.

**Bổ sung 08/08 — dropdown chọn định dạng, nhận nhiều kiểu:** khách CHỌN định dạng trước khi gửi →
server tách chính xác, không phải đoán. 6 lựa chọn khai trong `useProxyCheck.PROXY_FORMATS` (khớp
`ProxyFormat::FLEXIBLE_FORMATS` phía BE): Tự nhận · `host:port` · `host:port:user:pass` ·
`user:pass@host:port` · `host:port@user:pass` · `user:pass:host:port`. Mặc định "Tự nhận" cho ai
dán nhanh. `checkAll(...)` thêm tham số `format` (mặc định `auto` — đường lấy IP gốc ở chi tiết đơn
giữ nguyên). Dấu phẩy / gạch đứng / tab được server nhận tự động, không cần mục riêng.

**Rà lại sau khi code — tự bắt 2 lỗi của chính bản vá:**

1. **Thẻ huỷ chụp sai thời điểm.** `useEffect(..., [])` chụp `cancelRef.current` lúc gắn, nhưng mỗi
   lần bấm Kiểm tra lại cấp thẻ MỚI → lúc rời trang sẽ bật cờ trên thẻ CŨ, vòng lặp đang chạy không
   dừng. Sửa: đọc `cancelRef.current` tại lúc dọn.
2. **Lặng lẽ bỏ bớt dòng của khách.** Bản đầu khử trùng lặp rồi dựng bảng từ danh sách đã khử →
   khách dán 100 dòng chỉ thấy 87. Sửa: giữ ĐỦ số dòng trong bảng, chỉ gọi kiểm 1 lần cho mỗi chuỗi
   khác nhau (trang cha ghép theo chuỗi nên mọi dòng trùng đều nhận đúng kết quả), và ghi rõ
   "N dòng trùng dùng chung kết quả" ở thanh tiến trình.

**Verify:** `tsc --noEmit` toàn dự án — **303 lỗi trước → 294 lỗi sau**. Thay đổi này **giảm** 9 lỗi
type có sẵn, không thêm lỗi nào (đo bằng cách stash rồi so, không đọc bằng mắt).

**Files:** `src/hooks/apis/useProxyCheck.ts` (mới), `src/hooks/apis/usePingProxy.ts`,
`src/views/Client/CheckProxy/{CheckProxyForm,CheckProxyTable}.tsx`,
`src/app/[lang]/(private)/(client)/check-proxy/page.tsx`,
`src/views/Client/HistoryOrder/OrderDetail.tsx`,
`src/views/Client/Admin/TransactionHistory/OrderDetailModal.tsx`

**⚠ Còn dư sau đợt này (chờ anh Long cho phép xoá):** `src/app/api/check-proxy/route.ts` không còn
ai gọi; `src/app/[lang]/(public)/check-proxy/{CheckPorxyPage,CheckProxyPage}.tsx` là bản sao chết
(thư mục không có `page.tsx`, không ai import).

---

#### 13.N+53 Sản phẩm "Tự xoay": ẩn nút xoay, thay bằng một dòng nói IP đổi thế nào (07/08/2026)

**Vấn đề:** SP #42 là loại **nhà cung cấp tự đổi IP** — không có lệnh xoay nào để gọi (chi tiết ở BE 15.N+42).
Nhưng modal proxy vẫn hiện nút "Xoay IP ngay" và công tắc "Tự động đổi IP định kỳ". Khách bấm → lỗi 502.
Ở form admin, hai công tắc "Chế độ xoay IP" trông vẫn dùng được dù chúng không có tác dụng với loại này.

**Sửa — gần như không phải đụng điều kiện hiển thị:** BE ép `allow_manual=false` + `allow_auto=false`
nên hai khối đó **tự ẩn** theo điều kiện đã có sẵn (`ProxyDetailModal` dòng ~253 và ~273).
Phần thêm chỉ là chỗ trống để lại:

- `ProxyDetailModal`: nhận thêm `self_rotating` + `rotation_note` → hiện **đúng một dòng** thay cho 2 nút.
  Câu chữ **bám lựa chọn của chính đơn đó**: `IP cố định, không đổi` / `IP tự đổi mỗi lần kết nối` /
  `IP tự đổi mỗi 10 phút` — vì mỗi khách chọn một nhịp khác nhau lúc mua, nói chung một câu là **nói sai
  với phân nửa số đơn** (đơn thật gần nhất trên prod chọn đúng mức "không đổi"). Chưa đọc được nhịp →
  câu trung tính "Proxy này không đổi IP theo yêu cầu", **không khẳng định IP có đổi hay không**.
  Luôn hiện để chỗ này không trống trơn sau khi 2 nút biến mất. Không nhắc gì tới nhà cung cấp.
- `ServiceFormModal`: khi ô **Chế độ xoay = "Tự xoay"** → 3 ô trong mục "Chế độ xoay IP" chuyển xám
  + đổi lời giải thích sang nói rõ hậu quả ("trang đơn của khách sẽ ẩn nút Xoay IP…").
  **KHÔNG thêm khoá nào vào `metadata.rotation`** → không dính bẫy danh sách trắng của 13.N+49/13.N+52.
- `apiDocsConfig`: `/proxies/rotate-ip` trước ghi "Xoay IP ngay — đổi sang IP mới", sai với loại này →
  bổ sung cảnh báo + ví dụ response `rotatable=false`. Thêm tham số **`with_exit_ip=1`** vào
  `/proxies/new`, `/proxies/current`, `/proxies/rotate-ip` — đường duy nhất để khách dùng API lấy IP gốc.

**Rà soát lại sau khi code xong — tự bắt được 2 ngõ cụt giao diện:**

1. **Bảo khách bấm một cái nút đã bị ẩn.** Khi chưa có proxy, modal hiện "Chưa có proxy — bấm
   **'Lấy proxy'** bên dưới để kích hoạt". Nhưng nút đó chính là nút xoay, mà loại tự xoay đã ẩn nó →
   khách đọc xong **không biết bấm vào đâu**. Sửa: loại tự xoay đổi câu thành "Proxy đang được chuẩn bị,
   vui lòng đợi giây lát rồi mở lại".
2. **Ping lỗi là mất luôn nút thử lại.** Khối "IP hiện tại" chỉ hiện khi ĐÃ có IP — mà nút ↻ nằm bên
   TRONG khối đó. Ping đầu tiên hỏng → khối biến mất → hết đường thử lại, trong khi với loại tự xoay thì
   IP là thứ **duy nhất** khách còn xem được. Sửa: loại tự xoay luôn hiện khối, chưa có IP thì ghi
   "chưa lấy được — bấm ↻ để thử lại" (xám) và ẩn nút Copy. SP thường giữ nguyên hành vi cũ.

**Verify:** `tsc --noEmit` — **71 lỗi trước = 71 lỗi sau** trên 3 file sửa (dự án có sẵn lỗi type từ trước;
đã đo bằng cách stash thay đổi rồi so, không phải đọc bằng mắt). Đo lại sau cả 2 lần sửa: vẫn 71.

**Files:** `src/views/Client/OrderRotatingProxy/ProxyDetailModal.tsx`,
`src/views/Client/Admin/ServiceType/ServiceFormModal.tsx`, `src/configs/apiDocsConfig.ts`

---

#### 13.N+52 🔴 Lưu sản phẩm ISP làm MẤT toàn bộ cấu hình NCC trong metadata (05/08/2026)

**Vấn đề:** `metadataFinal` trong `ServiceFormModal` được **dựng lại từ danh sách trắng 20 khoá**
→ khoá nào form không biết là **mất sạch** khi Lưu. BE ghi đè nguyên khối
(`ServiceTypeController: 'metadata' => $validated['metadata'] ?? null`), KHÔNG gộp — nên mất là mất thật.

SP **#43 "ISP 1 IP"** và **#44 "ISP 5 IP"** dính: mở ra bấm Lưu **không sửa gì** là bay **7 khoá**
— `kind='isp'`, `isp_ports`, `isp_country`, `isp_plan_id`, `isp_cost_usd`, `isp_tariff_id`, `isp_purpose_id`
— tức **toàn bộ cấu hình ISP**. Quét cả 24 SP prod: chỉ 2 SP này có khoá lạ.

**⚠ Bản vá 13.N+51 làm lỗi này VỚI TỚI ĐƯỢC.** Trước đó hai SP này **không lưu nổi** vì bị chặn
"Quốc gia là bắt buộc" (cả hai để trống quốc gia). Bỏ bắt buộc → lưu được → và lưu là mất.
Việc dựng lại từ danh sách trắng có sẵn từ trước, nhưng chỉ sau 13.N+51 mới chạm tới được.
Thiệt hại thực tế: **0** — cả hai đang `is_purchasable = false`, chưa ai mở ra Lưu.

**Sửa:** giữ nguyên khoá form không quản lý — cùng luật `__raw` đã dùng cho `custom_fields` ở 13.N+49,
nhưng ở **tầng metadata gốc**. `kind` và `proxy_host` CỐ Ý không nằm trong danh sách form-quản-lý:
form chỉ ghi chúng cho residential, nên phải để chúng sống sót từ bản cũ rồi mới cho residential ghi đè.

**Form site con KHÔNG dính** — `ChildServiceFormModal:669` đã `...existingMeta` sẵn từ trước.

**Verify:** mô phỏng "mở ra bấm Lưu không sửa gì" trên **24 SP thật của prod** —
luật cũ: #43/#44 mất 7 khoá · luật mới: **mất 0 khoá**, 22 SP còn lại không đổi ở cả hai luật.
`tsc` 516 = 516 (ServiceFormModal 70 = 70) · `eslint` ServiceFormModal 107 = 107.

**Files:** `views/Client/Admin/ServiceType/ServiceFormModal.tsx`

---

#### 13.N+51 🔴 Thẻ sản phẩm hiện SAI quốc gia + bỏ bắt buộc ô Quốc gia (05/08/2026)

**Vấn đề nặng nhất — SP #42 "Rotate IPv4 Global" (đang bán) hiện sai nước cho khách:**

| | Giá trị thật |
|---|---|
| Cột `country` (Thông tin cơ bản) | `vn, us` |
| Ô "Vị trí" (Tuỳ chọn mua hàng) — **cái khách thực sự chọn** | US, GB, TH, KR, JP, ES, TW, PT |

Thẻ lấy theo cột → hiện cờ 🇻🇳 🇺🇸. **Khách thấy cờ Việt Nam, bấm mua thì không có Việt Nam**,
còn 6 nước thật sự bán thì không hề hiện.

**Nguyên nhân:** luật ẩn dòng Quốc gia chỉ nhận đúng `display_type === 'country_flag'`.
Ô "Vị trí" của #42 đặt `display_type: 'dropdown'` → không được nhận → không ẩn → hiện cả hai dòng.
Luật này còn **hẹp hơn màn thanh toán** (`CheckoutModal:709-711` nhận thêm `source='api_countries'`
và `key='country'`) → hai màn lệch nhau.

**Sửa — 3 lớp:**

0. **Gộp về mức quốc gia** (`gomCoTheoNuoc()`): ô chọn có thể chi tiết hơn mức nước — #42 khoá lựa chọn
   là `united-state-alaska`, `united-kingdom-liverpool`… tức **mức thành phố**. Vẽ 1 cờ cho MỖI lựa chọn
   thì hôm nay chưa lộ (8 lựa chọn = 8 nước khác nhau), nhưng thêm 1 vị trí Mỹ nữa là thẻ hiện **2 lá cờ Mỹ
   giống hệt cạnh nhau**. Nay mỗi nước đúng 1 cờ; khi số vị trí > số nước thì ghi thêm đuôi
   *"8 nước · 10 vị trí"* và tooltip cờ ghi *"(3 vị trí)"*. Thẻ là chỗ liếc qua so sánh nhanh — chọn đúng
   vị trí là việc của màn thanh toán.
   *Kiểm bằng tình huống giả:* thêm Texas + Florida vào #42 → `us×3 gb th kr jp es tw pt [8 nước · 10 vị trí]`,
   cờ Mỹ hiện **1 lần**.

1. **Tự động đúng** (`productFieldsHelper.tsx`): thêm `truongCoQuocGia()` nhận **5 dấu hiệu** —
   `display_type='country_flag'` · `source='api_countries'` · `key='country'` · combo có thành phần
   `country` · có lựa chọn mang `flag`/`values.country`. Bao trọn luật của màn thanh toán nên hai màn
   không còn lệch. Vẽ cờ từ **chính các lựa chọn đó** (`maCoCuaLuaChon()` đọc `flag` hoặc `values.country`).
2. **Cho admin thấy trước** (`ServiceFormModal.tsx`): thêm `<OChonQuocGiaHint>` ngay dưới ô Quốc gia —
   hiện đúng dãy cờ thẻ sẽ ra, nói rõ lấy từ ô nào và "ô này để trống được".
   `truongCoQuocGia`/`maCoCuaLuaChon` được **export và dùng chung**, KHÔNG chép lại luật sang modal —
   chép ra là lệch, mà lệch chính là thứ đẻ ra lỗi này.
3. **Cho tắt được** (`ProductSettingForm.tsx`): danh sách bật/tắt thiếu đúng key `country` trong khi
   `productFieldsHelper` vẫn vẽ nó → dòng Quốc gia **luôn hiện, admin không có nút nào tắt**. Đã bổ sung.
   Cấu hình site đã lưu (thiếu `country`) được merge tự thêm, mặc định bật → không đổi hành vi.

**Bỏ bắt buộc ô Quốc gia — 3 file, không phải 1:** `ServiceFormModal.tsx`, `CreateServicePage.tsx`,
`EditServicePage.tsx` (cả 3 đều là trang đang chạy). `ChildServiceFormModal` vốn không có yup nên không đụng.

**Chắn null — bắt buộc đi kèm, nếu không là đổi phiền phức thành sập trang:**
- `ProductSelector.tsx:23` — `country.split(',')` **không chắn null**, dòng 77 gọi thẳng. Đây là trang
  **tài liệu API công khai** (không cần đăng nhập) → 1 sản phẩm `country = null` là **trắng trang**.
- `usePublicProducts.ts:32` — khai `country: string` (sai) nên TypeScript không cảnh báo. Đổi `string | null`.
- `tagConfig.ts` — `fixCountryCode()` / `getCountryName()` không tự chắn null. Mọi nơi gọi hiện đều
  lọc trước nên chưa vỡ, nhưng đã thêm chắn nội bộ vì cùng cụm rủi ro.

**Verify (chạy thật, không suy luận):**
- Đối chiếu luật cũ vs mới trên **24 sản phẩm thật của prod**: **23 giữ nguyên, đúng 1 đổi** — là #42:
  `[cột] vn us` → `[Vị trí] us gb th kr jp es tw pt`.
- `tsc --noEmit`: 516 dòng lỗi trước = 516 sau, **0 lỗi mới** (5 dòng lệch chỉ là dời số dòng).
- `eslint` 8 file: **112 trước → 111 sau** (giảm 1).
- Vòng lưu–nạp: form `[]` → gửi `''` → BE lưu `''` → nạp về `[]` → thẻ ẩn dòng. Giá trị cũ `vn,us` đi qua y nguyên.

**CỐ Ý KHÔNG đụng `CheckoutModal.tsx:709,1348`:** luật nhận diện ở đó là **tập con** của luật mới,
nên không còn nguy cơ thẻ hiện cờ mà thanh toán bỏ sót. Với #42, màn thanh toán vẫn vẽ dropdown tên nước
("United State"…) — đúng cho combo, đổi thành bộ chọn cờ là đổi luôn cách khách mua, không thuộc đợt này.

**Files:** `components/proxy-card/productFieldsHelper.tsx`, `Admin/ServiceType/{ServiceFormModal,CreateServicePage,EditServicePage}.tsx`,
`Admin/SiteSettings/ProductSettingForm.tsx`, `ApiDocs/ProductSelector.tsx`, `hooks/apis/usePublicProducts.ts`, `configs/tagConfig.ts`

---

#### 13.N+50 Thẻ sản phẩm không dịch nhãn lựa chọn theo ngôn ngữ (04/08/2026)

**Vấn đề:** khách vào `/en` xem danh sách sản phẩm → thẻ hiện nhãn **tiếng Việt**
(vd "Hoa Kỳ", "Chung chủ"), bấm Mua thì màn thanh toán lại hiện **tiếng Anh** cho
đúng trường đó. Cùng một dữ liệu mà hai màn hai kiểu — khách tưởng là hai thứ khác nhau.

**Nguyên nhân:** `CheckoutModal.tsx:202-213` có giải nhãn theo ngôn ngữ
(`label_i18n[locale]`, `resolveCountryLabel`), còn `productFieldsHelper.tsx` in thẳng
`o.label` — tức là bản tiếng Việt admin gõ lúc tạo sản phẩm.

**Sửa:** thêm `nhanLuaChon()` trong `productFieldsHelper.tsx` dùng **đúng thứ tự ưu tiên
của màn thanh toán**: có `flag` → tra từ điển quốc gia theo `locale`; có `label_i18n` →
lấy theo `locale`, không có thì `en`, cuối cùng mới `label`. Truyền `locale` xuống từ
`ProxyCard.tsx` và `RotatingProxyPage.tsx`.

**Giới hạn (nói rõ để sau khỏi hiểu nhầm):** hiện **chưa sản phẩm nào** có `label_i18n`
→ đường nhánh đó chưa chạy thật lần nào, chỉ nhánh cờ quốc gia là có tác dụng ngay.
Muốn dịch được nhãn lựa chọn thì form admin phải có ô nhập `label_i18n` — **chưa làm**.
Nhãn của **trường** (`field.label`, vd "Quốc gia") vẫn chưa dịch được, cũng chưa có ô nhập.

**Files:** `components/proxy-card/productFieldsHelper.tsx`, `components/proxy-card/ProxyCard.tsx`,
`views/Client/RotatingProxy/RotatingProxyPage.tsx`

---

#### 13.N+49 🔴 Mở sản phẩm bấm Lưu làm MẤT tuỳ chọn mua hàng dạng phụ thuộc (04/08/2026)

**Vấn đề:** mở sản phẩm ra, bấm Lưu **không sửa gì** → tuỳ chọn mua hàng từ **4 còn 2**.
Mất hẳn `region` (Khu vực) + `city` (Thành phố), mất `source` (`api_tariffs`/`api_countries`),
mất `options_by_parent` (danh sách bang/tỉnh 5 nước).
`CheckoutModal.tsx:716-720` dùng đúng `depends_on` + `options_by_parent` để vẽ dropdown nối tầng
→ mất là **khách không chọn được Khu vực/Thành phố khi mua**.

**Nguyên nhân (giống hệt lỗi modal NCC 27/07, khác chỗ):**
- Lúc nạp (~1312): chỉ đọc 10 thuộc tính cố định → `source`/`depends_on`/`options_by_parent` rơi **ngay khi mở form**
- Lúc lưu (~1421): dựng lại từ danh sách trắng → khoá đã rơi không quay lại
- Bộ lọc (~1415): `select` nào không có `options[].provider_value` thì **bị loại hẳn** — `region`/`city`
  dùng `options_by_parent` chứ không dùng `options` phẳng → **bị xoá trắng**

**Sửa — luật "không hiểu thì để nguyên", áp cho CẢ 2 form:**
- Lúc nạp: giữ bản gốc trong `__raw`
- Lúc lưu: `buildField()` **bắt đầu từ `__raw`** rồi mới đắp giá trị form lên. Khoá form quản lý thì ghi đè
  hẳn (kể cả xoá khi admin bỏ trống); khoá form không biết thì giữ nguyên văn
- `options` **chỉ đè khi form dựng được danh sách** — rỗng thì giữ nguyên bản gốc (dropdown phụ thuộc
  không có options phẳng)
- Bộ lọc giữ thêm field có `options_by_parent`/`depends_on`
- Giữ luôn khoá lạ của **từng lựa chọn** bên trong `options`

**Verify (clone prod đầy đủ MySQL + Mongo):**
- Gieo lại đúng cấu trúc thật (4 tuỳ chọn, có `region`/`city` phụ thuộc) → mở + Lưu →
  **vẫn đủ 4, so từng khoá GIỐNG HỆT**. Trước khi vá, đúng ca này còn 2.
- Quét 15 sản phẩm: trước khi vá **11/11 bị đổi**; sau khi vá còn 3, và **không còn mất khoá nào**
  (3 ca còn lại là *thêm* khoá + tính lại `price`, xem mục "còn tồn tại")
- `tsc`: **72 lỗi trước, 72 lỗi sau** — không thêm lỗi mới (repo vốn có sẵn)

**Files:** `ServiceFormModal.tsx`, `ChildServiceFormModal.tsx`

**Còn tồn tại (CHƯA sửa, không phải mất dữ liệu):** form vẫn tự **thêm** khoá admin không đặt
(`allow_custom_auth`, `kind: "residential"` suy từ `proxy_type`, `rotation`, `rotation_interval`)
và **tính lại** cột `price` từ mốc giá đầu. Cần anh Long quyết có chặn không.

> Phần BE đi kèm (mất `qty`/`unit` do thiếu luật validate): `BE/DEVELOPER-GUIDE.md` mục **15.N+38**.

#### 13.N+48 🔴 Site con lộ tên NCC ở trang Đơn hàng + xoá route công khai /api/partners (29/07/2026)

**Vấn đề (lỗi CÓ SẴN):**
- Menu "Quản lý đơn hàng" **không** có `!isChild` (`VerticalMenu.tsx` ~452) → site con vào được.
  `AdminOrdersPage.tsx:248` gọi `useProviders()` không chặn, dòng ~986 vẽ dropdown
  "Tất cả nhà cung cấp" liệt kê `p.title` — **không có** `!isChild`. Trang này chỉ chặn ở cột NCC
  (dòng ~594), quên mất cái dropdown. Dựng site con local: dropdown hiện, `/get-provider` bị gọi.
- `src/app/api/partners/route.ts` — route Next **không xác thực**, proxy thẳng sang `/get-provider`
  ("Fetch directly from Laravel API without auth"). Hiện trả 401 vì BE đòi `auth:api` nên chưa lộ,
  và **không có chỗ nào gọi** — nhưng là mìn: BE nới quyền là thành cửa công khai.

**Sửa:**
- `AdminOrdersPage.tsx`: `useProviders(undefined, !isChild)` → site con không gọi API NCC; bọc
  dropdown trong `!isChild`.
- **Xoá** `src/app/api/partners/route.ts` (đã kiểm: không có caller nào trong `src`).
  Đã soát các route Next còn lại — chỉ `api/countries` không kèm xác thực, mà đó là dữ liệu công khai.

**Verify (Playwright):** site con → không có dropdown, `/get-provider` gọi **0 lần**, không tên NCC nào
trên trang. Site mẹ → dropdown trở lại, `/get-provider` gọi 1 lần, ô lọc NCC ở trang sản phẩm vẫn chạy
(gõ "best" → 1 kết quả → chọn ra 2 dòng). `tsc` không lỗi ở file đã sửa; `eslint` khớp bản gốc từng rule.

**Files:** `AdminOrdersPage.tsx`, xoá `src/app/api/partners/route.ts`

> Phần BE đi kèm (chặn quyền admin 8 endpoint NCC + cắt `provider_name` cho site con):
> `BE/DEVELOPER-GUIDE.md` mục **15.N+37**.

#### 13.N+47 Admin sản phẩm: thêm ô lọc theo nhà cung cấp (29/07/2026)

**Vấn đề:** trang `admin/service-type` (site mẹ) chỉ có 3 bộ lọc — tìm theo tên, Tĩnh/Xoay,
Active/Inactive. **Không có** bộ lọc nhà cung cấp, và ô tìm kiếm chỉ khớp `name`/`code` nên gõ
tên NCC ("proxyma") cũng không ra gì → dễ tưởng bộ lọc hỏng. Đây là tính năng CHƯA TỪNG CÓ,
không phải regression (`git log -S` không có commit nào từng thêm rồi xoá).

**Sửa (thuần FE, không đụng BE):**
- Ô **gõ-để-tìm** (MUI Autocomplete) "Tất cả nhà cung cấp" đặt trong thanh lọc, liệt kê đủ NCC kèm
  **số sản phẩm** (`bestproxy.vn (6)`), sắp nhiều → ít, NCC chưa có hàng hiện `(0)` xuống cuối.
  Số đếm tính từ chính bảng đang hiển thị — không hardcode. Khớp ở **giữa tên** (`ma` → Proxyma ISP,
  Proxyma) vì thẻ `<select>` gốc chỉ nhảy theo chữ cái đầu — không chịu nổi khi số NCC tăng.
- ⚠ `CustomTextField` là biến thể **filled** (`MuiFilledInput`), KHÔNG có `fieldset`/`notchedOutline`,
  lại ép `background-color: transparent !important`. Muốn ô lọc đổi màu như nút Tĩnh/Xoay lúc đang bật
  thì phải đặt màu trên `.MuiInputBase-root` với `&&`, và nền phải `!important`. Nhớ khi style ô này chỗ khác.
- Ô tìm kiếm khớp thêm `provider.title` (chỉ site mẹ).
- Lọc client-side: dữ liệu NCC đã sẵn trong mỗi dòng (BE eager-load `with('provider:id,title')`).
- `useProviders(params, enabled)` — thêm tham số `enabled` (mặc định `true`), backward compatible
  với 9 chỗ gọi cũ. Trang này truyền `!isChild` để **site con không gọi `/get-provider`**.

**Bẫy đã xử lý:** `isFilterActive` (khoá kéo-thả sắp xếp khi đang lọc) PHẢI gồm `filterProvider` —
thiếu thì kéo-thả lúc đang lọc sẽ gửi `/reorder-service-types` danh sách ids thiếu → hỏng cột `order`.
NCC đang lọc bị xoá ở tab khác → tự bỏ lọc, tránh bảng trống mà ô lọc trông như chưa chọn gì.

**Verify (Playwright, local DB 4 NCC / 15 SP):**
- Danh sách ra `DemoProxy (10) · bestproxy.vn (2) · Proxyma ISP (2) · Proxyma (1)` — khớp `GROUP BY provider_id` trong DB.
- Gõ `ma` → còn `Proxyma ISP (2)`, `Proxyma (1)`; gõ `best` → còn `bestproxy.vn (2)`; gõ `xyz` → "Không có nhà cung cấp nào khớp".
- Chọn `bestproxy.vn` → 2 dòng + `2 / 15 dịch vụ`; bấm dấu X → về 10 dòng, icon kéo-thả trở lại 11.
- Lúc đang lọc: nền + viền + màu chữ của ô **trùng khít** nút đang bật (`rgb(26,37,128)` + nền nhạt cùng công thức).
- Chọn từng NCC → 2 / 2 / 1 / 10 dòng, dòng đếm `x / 15 dịch vụ` đúng; icon kéo-thả từ 11 → **0** khi lọc, về 11 khi bỏ lọc.
- Bật "Tĩnh" → `DemoProxy (10)` đổi thành `(5)`, chọn vào ra **đúng 5 dòng** (số đếm không hứa lố).
- Gõ "proxyma" → 3 dòng, trong đó `ISP 5 IP` / `ISP 1 IP` khớp nhờ **tên NCC** chứ không phải tên SP.
- **Chế độ site con** (tạm bỏ `SITE_MASTER_KEY` rồi khôi phục, md5 `.env` khớp 100%): ô lọc **không render**,
  không tên NCC nào trên trang, `/get-provider` gọi **0 lần**.
- 1600×960 và 1366×768: thanh lọc vẫn **1 hàng**, không tràn ngang; ô lọc cao 35px bằng nút bên cạnh.
- `tsc --noEmit` sạch; `eslint` số lỗi theo từng rule y hệt bản gốc.

**Files:** `TableServiceType.tsx`, `hooks/apis/useProviders.ts`

⚠ Ghi nhận trong lúc làm (CHƯA sửa, cần quyết): `GET /api/get-provider` chỉ nằm trong nhóm `auth:api`,
`ProviderController::getAllProvider()` **không kiểm tra quyền admin** nhưng lại `makeVisible(['token_api','api_config'])`
→ user thường đã đăng nhập cũng lấy được token API của mọi NCC. Lỗi có sẵn, không do thay đổi này.

---

#### 13.N+46 🔴 Mở NCC ra bấm Lưu (không sửa gì) làm MẤT dữ liệu config (27/07/2026)

**Vấn đề (lỗi CÓ SẴN, phát hiện bằng nghiệm thu vàng của chặng 1):** chụp JSON trước → mở modal →
bấm Cập nhật mà không chạm gì → so lại thì `proxyma-isp` bị:
- MẤT `fetch_proxies.handler` (=`ProxymaIspHandler`) → **đơn ISP hỏng**, không tách được `ip:port` + ghép user/pass
- MẤT `fetch_proxies.item_shared_fields` → proxy mất login/password cấp gói
- MẤT `fetch_proxies.log_redact_paths` → **token NCC lọt vào log** (đúng lỗi bảo mật đã sửa 23/07)
- ĐỔI `success_value: true` → `1` (sửa kiểu dữ liệu ngoài ý muốn)
- THÊM `proxy_format`/`proxy_key_field` — bịa field admin không hề đặt

**Nguyên nhân:** `buildBuySection` dựng lại `fetch_proxies` từ ĐẦU theo danh sách field nó biết →
mọi field lạ bị bỏ rơi. Serializer không hề biết 3 field trên tồn tại (grep = 0 kết quả).

**Sửa:**
- `buildBuySection`/`buildApiConfig` nhận thêm config ĐÃ LƯU, giữ `FETCH_PRESERVE_KEYS`
  (`handler`, `log_redact_paths`, `delay_seconds`, `max_attempts`, `item_shared_fields`) và `response.item_shared_fields`
- Chế độ `deferred`: KHÔNG ghi `proxy_format`/`proxy_key_field`/`proxy_fields` — response lúc mua chỉ có mã đơn
- Bước có `handler` riêng: không ghi `proxy_format`/`proxy_fields` — handler quyết định cách đọc
- `success_value` giữ nguyên kiểu của config cũ khi giá trị không đổi

**Verify:** mở modal bấm Lưu không sửa gì trên 4 NCC → JSON **GIỐNG HỆT từng khoá**.
Khoá `ip_config` của bestproxy.vn (giao diện không vẽ) cũng còn nguyên.

**Files:** `ProviderFormSerializer.ts`, `ModalAddProvider.tsx`

⚠ Lỗi này ĐANG CÓ TRÊN PROD — ai mở proxyma-isp ra bấm Lưu là đơn ISP hỏng ngay.

---

#### 13.N+45 Thêm NCC nhanh hơn — chặng 1 (27/07/2026)

**Vấn đề:** mục Mua bày ra mọi thứ cho mọi NCC. Đo trên config prod: **3/4 NCC chỉ dùng một loại**
(proxyma.io chỉ xoay, proxyma-isp chỉ tĩnh, demo-proxy chỉ xoay) → nửa màn hình là đồ thừa nhưng phải
bấm vào mới biết rỗng. 6 bước cố định kể cả bước không liên quan; cấu hình "lấy proxy sau" của NCC
deferred bị **chôn bên trong** bước Trích xuất proxy, luôn mở, không thu được. Máy không học được gì
từ NCC đã thêm — `ConfigSchema` có 83 field nhưng chỉ 4 field có ví dụ (gõ tay, không tự cập nhật).

**Sửa:**
- **Lọc theo loại hàng**: thanh "Proxy xoay | Proxy tĩnh" chỉ hiện khi NCC bán CẢ HAI.
  ẨN ≠ XOÁ — dữ liệu vẫn trong RHF store, vẫn submit như cũ, vẫn dùng cờ `enabled` sẵn có.
- **Lọc bước theo kiểu mua** (trả ngay / lấy sau / mua gói rồi tạo) thay vì luôn 6 bước.
- **"Lấy proxy sau" thành BƯỚC NGANG HÀNG** — với NCC deferred thì đó mới là chỗ proxy thật sự về.
  4 nhóm con trong đó giờ thu/bung được + 1 dòng tóm tắt giá trị thật (`<Collapse unmountOnExit={false}>`
  giữ children mounted → thu khối KHÔNG mất dữ liệu).
- **Mỗi bước nói đủ 4 câu**: gọi đâu · gửi payload gì · nhận response gì · **để lại gì cho bước sau**
  (câu cuối đang thiếu hẳn → người xem không nối được 2 bước).
- **Cảnh báo "cần lập trình viên"** ngay tại bước vướng, chỉ khi trúng 1 trong 3 dấu hiệu chắc chắn.
- **Ví dụ từ NCC khác** dưới ô nhập (trong khối `provider-guide` → theo công tắc Hướng dẫn).
- Ca `proxyma.io` (stage1/stage2 ở gốc, không có khối `buy_*`): hiện cảnh báo "cấu hình nằm ngoài khu vực
  bên dưới" kèm 2 URL đó, thay vì để admin nhìn 6 bước rỗng tưởng chưa cấu hình.

**Files:** `buyTypes.ts` (mới), `components/{StepDigestBox,NeedsCodeAlert,FieldExamples}.tsx` (mới),
`sections/BuyConfigSection.tsx`, `hooks/apis/useConfigTools.ts`, `ModalAddProvider.tsx`

---

#### 13.N+45b Lưu nháp NCC đang sửa + chép cấu hình từ NCC có sẵn (27/07/2026)

**Vấn đề:** đang sửa NCC mà phải đi đâu đó hoặc máy tắt → quay lại quên mất đang sửa dở cái gì.
Và thêm NCC thứ N vẫn phải gõ lại từ đầu như NCC thứ 1.

**Sửa:**
- **Lưu nháp** vào localStorage (KHÔNG lên server — nháp là thứ chưa quyết, đẩy lên DB là đụng config
  đang bán hàng). 3 luật: không lưu token · **KHÔNG tự khôi phục** (admin bấm mới khôi phục, tự đè sẽ
  nuốt thay đổi người khác vừa lưu) · cảnh báo khi NCC bị sửa SAU lúc lưu nháp. Ghi cùng nhịp debounce
  500ms sẵn có. Lưu thành công → xoá nháp. ⚠ Đổi máy/xoá cache trình duyệt là mất nháp (đã ghi trong UI).
- **Chép từ NCC có sẵn** — chỉ khi tạo mới, không chép token, chỉ điền vào form, KHÔNG tự lưu.

**Bẫy đã vấp:** `formState` của react-hook-form là **Proxy** — chỉ theo dõi field được ĐỌC LÚC RENDER.
Đọc `isDirty` bên trong callback `watch` thì mãi `false` → nháp không bao giờ được ghi.
Phải destructure ở thân component.

**Files:** `useProviderDraft.ts` (mới), `components/{DraftBanner,CopyFromProviderDialog}.tsx` (mới),
`ModalAddProvider.tsx`

---

#### 13.N+44 Modal Provider: dải tóm tắt cho các tab Xoay / IP Whitelist / Gia hạn (26/07/2026)

**Vấn đề:** 13.N+43 mới áp cách trình bày mới cho tab Mua proxy (khối thu/bung + tóm tắt giá trị thật).
3 tab còn lại vẫn là bảng field trơ — mở ra phải rà từng ô mới biết đang cấu hình gì, và nhìn không đồng bộ
với tab Mua proxy.
**Sửa:** thêm `components/SectionSummaryBar.tsx` — dải tóm tắt đặt ĐẦU mỗi tab, cùng ngôn ngữ trình bày với
dòng tóm tắt khi thu khối ở tab Mua proxy:
- **Xoay proxy**: `POST proxyxoays.shop/api/get.php · token ở query "key" · khoá xoay lấy từ hệ thống ·
  đọc proxy HTTP ở "proxyhttp"`
- **IP Whitelist**: `gửi IP khi mua VÀ khi xoay · tên param: "ip" · tối đa 3 IP`
- **Gia hạn**: `POST .../renew · token ở query "key" · gia hạn theo từng proxy · 4 tham số gửi NCC`
Khi TẮT thì nói rõ **hậu quả** thay vì chỉ "đang tắt" — VD: *"Đang TẮT — đơn của nhà cung cấp này không gia
hạn được, hết hạn là hết."*
**Verify (Playwright):** 3 tab hiện đúng giá trị thật của bestproxy.vn; tab tắt hiện câu hậu quả; đi qua cả 3
tab rồi bấm Cập nhật → `api_config` khớp 100% bản gốc (dải tóm tắt chỉ đọc, không đụng dữ liệu form).
Lint/tsc: không phát sinh lỗi mới (đối chiếu từng file trước/sau bằng `git stash`).
**Files:** `components/SectionSummaryBar.tsx` (mới), `sections/{RotateSection,IpWhitelistSection,RenewSection}.tsx`

#### 13.N+43 Modal Provider: làm lại CÁCH TRÌNH BÀY — Tổng quan / thu gọn giảng giải / khối tóm tắt (25/07/2026)

**Vấn đề:** 3 đợt trước chỉ chữa khung và mấy cái bẫy, **không đụng cách trình bày thông tin** — vẫn là
"hiển thị cho xong": mỗi tab là bảng field kỹ thuật + khối giảng giải dài LUÔN mở, lần nào vào cũng phải đọc
lại; muốn biết NCC cấu hình ra sao phải đọc JSON; không có lớp tổng quan, không thu gọn được, ai cũng nhận
cùng một mật độ chữ.
**Sửa — 3 lớp:**
- **(A) Tab "Tổng quan"** (`components/OverviewPanel.tsx`) — **màn ĐẦU TIÊN khi mở sửa NCC**: thẻ đọc-nhanh
  tiếng người (NCC bán kiểu gì, mua ra sao, proxy giao dạng gì) · ⚠ thay đổi so lần lưu trước (Alert đỏ) ·
  **Việc cần làm** (tab nào đang bật mà thiếu field bắt buộc → nút "Sửa ngay" nhảy thẳng) · chip "đang bật
  những gì" + nút mở tab Kiểm tra. Dữ liệu lấy từ bộ máy cấu hình sẵn có (`useConfigCard`/`useValidateConfig`),
  KHÔNG thêm request. Tab này value=8, "Kiểm tra"=7 — **append cuối, chỉ đổi THỨ TỰ HIỂN THỊ** bằng
  `TABS[{label,icon,value}]` + `<Tab value=...>`, nên mọi chỗ so `activeTab === N` giữ nguyên chỉ số cũ.
- **(B) Công tắc "Hướng dẫn"** ở tiêu đề modal — ẩn/hiện mọi khối giảng giải dài (đánh dấu bằng class
  `provider-guide`, ẩn bằng 1 rule CSS ở container thay vì prop-drill qua 6 section). **Mặc định ẨN** (form
  ngắn đi rõ rệt), nhớ lựa chọn trong `localStorage['provider_modal_guide_visible']`.
- **(C) Khối bước thu/bung được, thu lại vẫn đọc được** (`PipelineStepCard`): bấm header để thu; khi thu hiện
  **1 dòng tóm tắt GIÁ TRỊ THẬT** thay vì mô tả chung — VD bước 1: `GET 3 URL theo thời hạn · token ở query "key"`,
  bước 2: `NCC trả proxy ngay · coi là OK khi "status" = 100`, bước 5: `2 mã lỗi NCC + 1 mã HTTP đã khai`.
  Dùng `<Collapse>` **giữ children mounted** (không `unmountOnExit`) → thu khối KHÔNG mất dữ liệu form.
**Verify (Playwright):** mở sửa NCC → vào thẳng Tổng quan, đủ 4 khối, nút "Sửa ngay"/chip nhảy đúng tab ·
tắt Hướng dẫn → các khối giảng giải biến mất, bật lại thì hiện, F5 vẫn nhớ · thu khối ① → hiện đúng dòng tóm
tắt · **thu CẢ 6 khối rồi bấm Cập nhật → api_config khớp 100% bản gốc** (không mất field nào).
**Sửa tiếp sau review (cùng ngày):**
- **Trạng thái tab dính NCC mở trước**: modal KHÔNG unmount giữa 2 lần mở → timer debounce 500ms của provider
  cũ còn treo, bắn sau và ghi đè trạng thái bằng giá trị form cũ. Fix: `clearTimeout(debounceRef)` ngay đầu
  effect nạp dữ liệu. Nghiệm: mở Proxyma ISP → Hủy → mở bestproxy.vn trong 120ms → chấm ra đúng của bestproxy
  (Xoay xanh, Kiểm tra đỏ), không dính của ISP (Xoay xám, Kiểm tra vàng).
- **Overview nói mập mờ về Residential**: trạng thái tab đó lấy từ config ĐÃ LƯU (state nằm cục bộ trong
  section, không ở RHF) trong khi các tab khác lấy từ form chưa lưu → nhãn đổi thành "Residential (theo bản đã lưu)".
- `OverviewPanel` dùng `React.ReactNode` mà không import React → đổi sang `import type { ReactNode }`.
**Files:** `components/OverviewPanel.tsx` (mới), `components/PipelineStepCard.tsx`, `ModalAddProvider.tsx`,
`sections/{BuyConfigSection,RotateSection,IpWhitelistSection,RenewSection}.tsx`, `components/SavePreviewBox.tsx`

#### 13.N+42 Modal Provider: bỏ bẫy 2 nút lưu + chấm rail tab nói THẬT trạng thái (25/07/2026)

**Vấn đề 1 — bẫy 2 nút lưu (nguy hiểm, không chỉ khó hiểu):** tab Residential có nút riêng "Lưu cấu hình
Residential" gọi `useUpdateProvider` với `api_config` dựng từ **`provider.api_config` CŨ trong props**.
Admin sửa tab Mua/Xoay/Gia hạn rồi bấm nút này → **các thay đổi kia bị mất trắng** (không cảnh báo gì).
**Sửa:** bỏ hẳn nút đó + `handleSave` + import `useUpdateProvider` trong section; thay bằng `<Alert>` chỉ rõ
"bấm Cập nhật ở dưới". Nút footer vốn đã lưu tab này qua `stateRef.build()` → chỉ còn **1 đường lưu duy nhất**.
**Vấn đề 2 — chấm trên rail tab nói dối:** chấm chỉ phản ánh `enabled`, nên NCC bật mua mà **quên URL** vẫn
chấm xanh. **Sửa:** 3 trạng thái — xám (chưa bật) / xanh (bật & đủ field tối thiểu) / **vàng (đang bật nhưng
THIẾU field bắt buộc)**, kèm Tooltip giải thích. Điều kiện đủ: Mua = có URL chung hoặc ít nhất 1 URL theo thời
hạn (kể cả format cũ `duration_urls`) cho MỖI loại đang bật · Xoay = `rotate.url` · IP = `ip_whitelist.param` ·
Gia hạn = `renew.url` · Residential = đủ 2 endpoint balance/tariffs (lấy từ config ĐÃ LƯU vì state tab này
nằm cục bộ trong section, không ở react-hook-form).
**Hiệu năng:** trạng thái tính trong **cùng nhịp debounce 500ms** với JSON preview (`watch` subscription sẵn có),
KHÔNG thêm `useWatch` cho từng field → không re-render cả modal mỗi lần gõ phím.
**Verify (Playwright):** xoá URL xoay của bestproxy.vn (không lưu) → chấm tab "Xoay proxy" **đổi vàng** sau
~500ms, các tab khác giữ nguyên; tab Residential chỉ còn 1 nút lưu; bấm Hủy → DB không đổi (`rotate.url` giữ nguyên).
**Files:** `src/views/Client/Admin/Provider/ModalAddProvider.tsx`, `ResidentialProviderSection.tsx`

#### 13.N+41 Modal Provider: cột JSON bật/tắt linh hoạt + hết vỡ layout ở laptop 1366 (25/07/2026)

**Vấn đề:** cột JSON preview chiếm cứng ~1/3 chiều ngang ở MỌI tab 0-4, kể cả tab IP Whitelist / Gia hạn chỉ có
đúng 1 dropdown. Ở laptop 1366px hậu quả nặng: hàng "Đơn vị thời gian & URL gọi" **vỡ dòng** (ô URL rớt xuống,
chữ "ngày → URL:" đứng trơ), nhãn dài ("Tên param số lượng", "Trường kiểm tra", "Giá trị OK") **bị cắt bằng
dấu ba chấm** — admin không đọc được nhãn.
**Sửa:**
- **Nút "Xem JSON / Ẩn JSON"** ở tiêu đề modal (chỉ hiện ở tab 0-4). Nhớ lựa chọn trong `localStorage`
  (`provider_modal_json_visible`). Chưa chọn lần nào → theo bề ngang: ≥1600px hiện, hẹp hơn tự thu về nút.
  Đã chọn tay → tôn trọng lựa chọn ở mọi kích thước. Ẩn JSON = form dùng full width.
- Nhãn field: bỏ cắt ba chấm, cho **xuống dòng** (`whiteSpace: normal`) — nhãn ở template nằm TRÊN ô nhập nên
  an toàn. ĐÃ THỬ căn đáy ô nhập cho thẳng hàng → **hỏng** các hàng có helperText (ô có helper bị đẩy lên,
  lệch nhiều hơn) → bỏ, chấp nhận ô hơi so le khi nhãn 2 dòng.
- Hàng "Đơn vị thời gian & URL gọi": `flexWrap: nowrap` từ sm trở lên, ô URL `minWidth: 0` (co lại thay vì
  rớt dòng), 2 nhãn phụ `whiteSpace: nowrap` → luôn gọn 1 hàng.
**Verify (Playwright 1366×768 + 1600×960):** 1366 chưa có lựa chọn → JSON tự ẩn, nút "Xem JSON", 3 hàng
đơn vị/URL nằm gọn 1 dòng, nhãn hiện đủ chữ; bấm "Xem JSON" → cột JSON hiện, hàng URL VẪN không vỡ;
đóng modal mở lại → nhớ đúng lựa chọn; 1600 chưa có lựa chọn → JSON hiện sẵn.
**Files:** `src/views/Client/Admin/Provider/ModalAddProvider.tsx`, `sections/BuyConfigSection.tsx`

#### 13.N+40 Modal Provider: bỏ thanh cuộn ngoài, rail tab đứng yên, hết nhảy chiều cao (25/07/2026)

**Vấn đề (đo bằng Playwright, không phải cảm giác):** ngay ở tab "Cơ bản" gần như trống, `DialogContent` cao 758px
nhưng nội dung 804px → **LUÔN dư ~46px ⇒ luôn có thanh cuộn NGOÀI**. Thủ phạm: `JsonPreviewPanel` đặt
`maxHeight: calc(100vh - 220px)` (=740px) + tiêu đề 24px + padding > chỗ trống thật. Cuộn trúng thanh ngoài →
rail tab trái trôi mất tab "Cơ bản", thanh **"Proxy xoay / Proxy tĩnh" biến mất** (đang sửa xoay hay tĩnh cũng
không biết), tiêu đề JSON trôi. Thêm nữa: paper dùng `minHeight` → mỗi tab một chiều cao, đổi tab là modal
nhảy ~19px và cột form đổi độ rộng đột ngột. Cột form `maxHeight: calc(100vh - 240px)` không có đệm dưới →
card cuối bị cắt ngang thân.
**Sửa (chỉ CSS layout, KHÔNG đụng logic form):**
- Dialog paper: `height`/`maxHeight` CỐ ĐỊNH `calc(100vh - 100px)` (thay `minHeight`) → 8 tab cùng chiều cao.
  Giữ `overflow: visible` vì nút X được đẩy ra ngoài mép paper 9-10px.
- `DialogContent`: `overflow: hidden` + `display: flex` ở md+ (xs vẫn cuộn bình thường) → **hết thanh cuộn ngoài**.
- 3 cột đều `height: 100%` + `minHeight: 0`; rail tab tự cuộn riêng nên **không bao giờ trôi mất**; cột giữa
  `flex: 1 + overflowY: auto + pb: 4` (đệm dưới → hết cắt cụt card cuối). `<form>` đổi thành `Box component='form'`
  để nhận flex, và ẩn hẳn khi đang ở tab Kiểm tra (không chiếm chỗ flex).
- `JsonPreviewPanel`: bỏ `position: sticky` + bỏ `maxHeight` theo 100vh; khối JSON `maxHeight: 100%` (KHÔNG `flex: 1`)
  → config dài thì cuộn trong khung, config ngắn (thêm mới NCC) thì khối đen co lại 1 dòng thay vì đen cả cột.
- `BuyConfigSection`: thanh "Proxy xoay / Proxy tĩnh" **sticky top** trong vùng cuộn → cuộn sâu vẫn biết đang sửa loại nào.
**Verify (Playwright, 1600×960 và 1366×768 laptop):** cả 8 tab `paperH` không đổi (860 / 668), `DialogContent`
dư 0px, **đúng 1 vùng cuộn**; cuộn sâu 900–1400px: rail tab + thanh xoay/tĩnh + tiêu đề JSON vẫn đứng yên;
chế độ Thêm mới: không có tab Kiểm tra, khối JSON co đúng 1 dòng.
**Files:** `src/views/Client/Admin/Provider/ModalAddProvider.tsx`, `components/JsonPreviewPanel.tsx`,
`sections/BuyConfigSection.tsx`

#### 13.N+39 Panel "Kiểm tra cấu hình" tách TAB RIÊNG — hết đè cột config (25/07/2026)

**Vấn đề:** Panel ở 13.N+38 nhét vào cột JSON preview (Grid2 md:4, hẹp) và cùng `position:sticky top:16` với `JsonPreviewPanel` → 2 element sticky cạnh nhau, panel dài → hiển thị lôm côm, ĐÈ lên cột form config.
**Sửa:**
- `ModalAddProvider.tsx` — thêm tab thứ 8 **"Kiểm tra"** (`tabler-checklist`), APPEND cuối (index 7, không chèn giữa vì mọi `activeTab === N` + `tabEnabled[]` dùng chỉ số cứng), CHỈ edit mode. Panel render full-width ở cột giữa, **ngoài `<form>`** (nút Test/dropdown không submit nhầm form), lazy theo `renderedTabs`. Bỏ `<ConfigToolPanel/>` khỏi cột JSON (cột phải giữ nguyên điều kiện `activeTab <= 4` nên tab 7 tự ẩn).
- **Chấm cảnh báo trên nhãn tab**: 🔴 khi có lỗi hoặc thay đổi trọng yếu mức đỏ · 🟡 khi có cảnh báo/thay đổi · 🟢 sạch — để admin THẤY NGAY khi mở modal, không phải bấm vào tab mới biết (nếu không, cảnh báo diff-guard bị giấu sau tab chưa mở). Helper `configLevel()` trong `useConfigTools.ts`; 2 hook dùng chung queryKey với panel → không tốn thêm request.
- `ConfigToolPanel.tsx` — viết lại layout: bỏ sticky, 4 khối Paper có tiêu đề (Đọc nhanh → ⚠️ Thay đổi so lần trước → Kết quả kiểm tra → Test thử). Cảnh báo thay đổi render bằng `<Alert>` từ `card.changes` và **lọc dòng ⚠ trùng khỏi thẻ tóm tắt** (BE nhét vào cả `lines` lẫn `changes` → trước đây hiện 2 lần). Mỗi lỗi có nút **"Sửa ở tab ..."** nhảy thẳng tới tab cần sửa (map path: `buy.`/`response.`/`fetch.`→Mua proxy, `rotate.`→Xoay, `ip.`→IP Whitelist, `renew.`→Gia hạn, `kind|residential`→Residential; path lạ → không hiện nút). Gom N cảnh báo "key top-level ngoài schema" thành 1 thẻ liệt kê đủ tên key (trước hiện 8 thẻ giống hệt lấp hết panel).
**Verify:** chạy FE dev + BE local, mở modal Sửa NCC bằng Playwright: tab Kiểm tra full-width không đè; cuộn tab Mua proxy → cột JSON không tràn sang form; Test dry-run trả buy_request 🟢 (URL + params + token che); ca lỗi (tự tạo tạm trên DemoProxy local rồi khôi phục nguyên trạng): chấm tab đỏ, Alert 🔴 `buy.method` + 🟡 field lạ + ⚠ "Định dạng proxy đổi: key → fields", bấm "Sửa ở tab Mua proxy" nhảy đúng tab.
**Files:** `src/views/Client/Admin/Provider/components/ConfigToolPanel.tsx`, `src/views/Client/Admin/Provider/ModalAddProvider.tsx`, `src/hooks/apis/useConfigTools.ts`

#### 13.N+38 Bộ máy cấu hình Provider — panel Kiểm tra config trong modal Provider (25/07/2026)

**Bối cảnh:** BE có bộ máy cấu hình (schema/validator/harness/thẻ tóm tắt/diff-guard — changelog BE 15.N+33/34/35). Panel chạm nhẹ UI để admin dùng. (Trước đánh nhầm số 13.N+24 — đã sửa.)
**Thêm:**
- `useConfigTools.ts` — 3 hook (useAxiosAuth + TanStack): `useValidateConfig` (GET validate), `useConfigCard` (GET thẻ tóm tắt), `useTestConfig` (POST test harness).
- `ConfigToolPanel.tsx` — panel cột phải modal Provider (CHỈ edit mode): validate 🔴/🟡/🟢, thẻ tóm tắt tiếng người (dòng ⚠ thay đổi so version trước tô đỏ), nút "Test" **chọn sản phẩm bằng DROPDOWN** (`useServiceTypes` lọc theo `provider_id`, hiện tên sp) + tick "gọi thật" → dry-run mua an toàn $0 / gọi endpoint đọc. Màu theme MUI (không hardcode), inline feedback (KHÔNG toast.success).
**Cắm vào:** `ModalAddProvider.tsx` — dưới JSON preview: `isEditMode && <ConfigToolPanel code=... providerId={providerData?.id} />`.
**API:** `GET admin/config-tool/{code}/validate|doc`, `POST admin/config-tool/{code}/test` (body product_id, live). Quyền admin ở BE controller.
**Files:** `src/hooks/apis/useConfigTools.ts` (mới), `src/views/Client/Admin/Provider/components/ConfigToolPanel.tsx` (mới), `src/views/Client/Admin/Provider/ModalAddProvider.tsx`

### 17/04/2026

#### 13.N+37 Site con tier chiết khấu riêng (child_quantity_tiers) — admin tự quản tier cho user của mình

**Vấn đề:** Admin con trước chỉ nhập được giá bán cho tier mẹ đã set, không thêm/xóa/sửa tier riêng. Không minh bạch giữa "chính sách mẹ áp với con" và "con đặt giá cho user con".

**Sửa UI ChildServiceFormModal (2 khu):**

**Khu A — Chính sách chiết khấu từ site mẹ (chỉ tham khảo, readonly):**
- Gỡ hết input giá bán, hiển thị thuần tuý
- Đổi tiêu đề + cột: "Giá mẹ bán" (readonly), "Lợi nhuận mẹ gợi ý"
- Giải thích: "Đây là chính sách site mẹ đang áp với bạn"

**Khu B — Chiết khấu riêng của bạn (MỚI):**
- Per mốc thời gian, admin con thêm/sửa/xóa tier: `{min, max?, price}` (max optional = "10+")
- Preview ngay với mỗi tier:
  - Vốn mẹ tại SL min (lookup từ tier mẹ phù hợp)
  - Lãi/proxy
  - Tại SL = min & SL = max: tổng tiền khách trả, tổng vốn, tổng lãi
- Tier lưu vào `metadata.child_quantity_tiers[durationKey]`

**Sửa FE ProxyCard (áp tier con cho user con):**
- `priceOptions` override `quantity_tiers` bằng `metadata.child_quantity_tiers[key]` khi có
- CheckoutModal tự động render card tier con (không cần sửa CheckoutModal)
- `minPricePerUnit` + `maxDiscount` tự xét tier con

**Sửa BE** (xem `../BE/DEVELOPER-GUIDE.md` 15.N+2): `PricingService::getPrice()` fixed mode ưu tiên tier con trước fallback tier mẹ.

**Đồng thời cải tiến UX price_display_unit (13.N+36):** Dropdown → radio + preview giá tính sẵn, áp cho cả Fixed + Per_unit mode (không chỉ per_unit).

**Files:**
- `src/views/Client/Admin/ServiceType/ChildServiceFormModal.tsx`
- `src/views/Client/Admin/ServiceType/ServiceFormModal.tsx`
- `src/app/[lang]/(private)/(client)/components/proxy-card/ProxyCard.tsx`

**Backward compat:** `child_quantity_tiers` null → logic cũ nguyên vẹn. Admin con không set tier riêng = y như trước.

#### 13.N+36 price_display_unit — đơn vị hiển thị giá ProxyCard

**Vấn đề:** Anh Long muốn admin linh hoạt chọn đơn vị hiển thị giá ở trang danh sách, tách khỏi đơn vị bán. VD sản phẩm bán theo ngày 500đ → hiển thị "15.000đ/tháng" (× 30) cho nhìn marketing đẹp hơn.

**Thêm:**
- `ServiceFormModal` (site mẹ): dropdown **"Đơn vị hiển thị giá"** (Mặc định / Ngày / Tháng) cạnh dropdown "Đơn vị bán", trong block per_unit
- `ChildServiceFormModal` (site con): dropdown **"Hiển thị giá theo"** trong header block giá per_unit — site con tự chọn, không ép theo mẹ
- `ProxyCard`: tính `displayUnit = provider.price_display_unit || sellUnit`, convert giá theo công thức `price × (displayFactor / sellFactor)` với day=1, month=30; đổi suffix "/ngày" ↔ "/tháng" theo `displayUnit`

**Công thức convert:**
- sellUnit=day, displayUnit=month: giá × 30 (VD 500 → 15.000)
- sellUnit=month, displayUnit=day: giá / 30 (VD 30.000 → 1.000)
- Cùng đơn vị: giá giữ nguyên

**Không đụng:**
- CheckoutModal (khách chọn mốc bán thật theo đơn vị bán)
- `getDurationLabel` ProxyCard (label mốc thời gian vẫn theo `time_unit` bán, đã fix ở 13.N+35)
- Pricing logic (BE không đổi cách tính tiền)

**Files:**
- `src/views/Client/Admin/ServiceType/ServiceFormModal.tsx`
- `src/views/Client/Admin/ServiceType/ChildServiceFormModal.tsx`
- `src/app/[lang]/(private)/(client)/components/proxy-card/ProxyCard.tsx`

**Backward compat:** Sản phẩm cũ (`price_display_unit = NULL`) → FE fallback về `time_unit` → hiển thị y như trước. `displayRatio = 1`, giá không đổi.

**BE liên quan:** BE cần chạy migration `2026_04_17_000001_add_price_display_unit_to_type_services` + deploy cùng đợt — xem `BE/DEVELOPER-GUIDE.md` section 15.N+1.

#### 13.N+35 Fix label thời gian theo time_unit (sản phẩm bán theo tháng)

**Vấn đề:** Sản phẩm `time_unit=month` vẫn hiển thị label "ngày" / "Tuần" / "Tháng" theo logic hardcode của đơn vị ngày → sai nghĩa (7 tháng hiện "Tuần", "Gia hạn N ngày" khi renew tháng).

**Sửa (scope hẹp — 3 file):**
- `ProxyCard.getDurationLabel`: branch theo `provider.time_unit`. `month` → trả "Tháng"/"Năm"/"N tháng"; `day` giữ nguyên mapping cũ
- `OrderDetail`: renewal label "Gia hạn X ngày" (dòng 1074) + "Số ngày:" (dòng 1124) → dùng biến `unitLabel` đã có sẵn từ `perUnit?.time_unit`
- `CustomPriceModal`: label `${d} ngày` → `${d} ${serviceType?.time_unit === 'month' ? 'tháng' : 'ngày'}`

**Files:**
- `src/app/[lang]/(private)/(client)/components/proxy-card/ProxyCard.tsx`
- `src/views/Client/HistoryOrder/OrderDetail.tsx`
- `src/views/Client/Admin/ServiceType/CustomPriceModal.tsx`

**Backward compat:** `time_unit=day` hoặc null → giữ hành vi cũ, zero regression.

**Chưa fix (sẽ làm đợt khác khi anh báo):** RotatingProxyPage.getDurationLabel (plan đã có time_unit, chỉ cần truyền vào); Admin OrderDetailModal dòng 781/888/1279/1531 + OrderDetail:827 renewal history — cần BE bổ sung `time_unit` trong response `orders` / `order_histories`.

### 28/03/2026

#### 13.N+34 Response Mapping + Bảng mapping biến + Data Visibility cho admin

**Thêm:**
- `ModalAddProvider`:
  - ResponseMappingTable — bảng dynamic rows cho admin lưu thêm field custom từ NCC response
  - **Bảng mapping biến** (SavePreviewBox) — tự động build từ config, hiện rõ từng dòng: `Hệ thống (OrderItem) ← NCC (response)`. Admin nhìn 1 phát biết biến nào của mình lấy từ biến nào của NCC, theo từng loại proxy format (key/string/fields) + response_mapping custom.
- `OrderDetailModal`:
  - OrderRawDataPanel — expandable panel hiện toàn bộ Order data nội bộ (tài chính, chi tiết, timestamps, note, metadata)
  - ExpandableItemRow — click proxy row → expand chi tiết: proxy object, metadata, provider fields, thông tin chung
  - Cột Metadata trong bảng proxy

**Files:** `ModalAddProvider.tsx`, `OrderDetailModal.tsx`, `ServiceFormModal.tsx`

**Chi tiết ngôn ngữ:**
- Bỏ thuật ngữ: "response" → "kết quả trả về", "metadata" → "dữ liệu bổ sung", "proxy object" → "thông tin proxy", "NCC" → "nhà cung cấp"
- Bảng tóm tắt mapping: 4 cột tiếng Việt (Thông tin lưu / Mô tả / Lấy từ nhà cung cấp / Lưu vào đâu)
- OrderDetailModal: tất cả label tiếng Việt (Mã đơn nội bộ, Giá vốn/đơn vị, Đã gọi NCC → Rồi/Chưa...)
- ServiceFormModal: thêm section "Lưu thêm dữ liệu từ nhà cung cấp" per sản phẩm, override mặc định NCC

#### 13.N+23 SessionSync so sánh chính xác sodu/role

**Sửa:** SessionSync so sánh theo giá trị `sodu` và `role` cụ thể thay vì object reference — tránh re-render vô hạn khi object mới nhưng data giống.

**Files:** `StoreProvider.tsx`

#### 13.N+24 User status FAILED hiện "Đang xử lý" + ORDER_STATUS_COLORS_ADMIN

**Sửa:** Order status FAILED phía user hiện "Đang xử lý" (cam) thay vì "Thất bại". Admin vẫn giữ "Thất bại" (đỏ). Thêm `ORDER_STATUS_COLORS_ADMIN` map riêng cho admin views.

**Files:** `orderStatus.ts`, `OrderDetailModal.tsx`, `ResolveTicketDialog.tsx`

#### 13.N+25 Admin OrderDetail — tab Lịch sử gia hạn + log panel

**Thêm:**
- Tab "Lịch sử gia hạn" trong OrderDetailModal admin
- Log panel bên phải hiện request/response/headers chi tiết
- `CodeBlock` component: nút copy + resize tự do (draggable)
- Modal mở rộng `lg` khi log panel active

**Files:** `OrderDetailModal.tsx`

#### 13.N+26 Provider form — renew config visual tables

**Sửa:** Renew config trong provider form chuyển từ JSON thô sang visual tables (`RenewParamsTable`, `DurationMapSection`). Labels dễ hiểu cho admin. Inherit params thêm dropdown `proxy.loaiproxy`. Fix TDZ lỗi `ORDER_STATUS_COLORS_ADMIN`.

**Files:** `ModalAddProvider.tsx`

#### 13.N+27 Bảng đơn hàng user/admin — gộp cột + UX

**Sửa:** Gộp cột bảng đơn hàng cho gọn. Thêm hover highlight row, nút "Xem sản phẩm" truy cập nhanh.

**Files:** `OrderDetailModal.tsx`, `AdminOrdersPage.tsx`

#### 13.N+28 HistoryLogItem — thêm request/response fields

**Thêm:** Interface `HistoryLogItem` bổ sung fields `request` và `response` để hiển thị trong log panel.

**Files:** `useRenewal.ts`

---

### 26/03/2026

#### 13.N+20 Fix UX gia hạn + toast bị modal đè + export proxy format

**Sửa:**
- Toast bị modal đè: chuyển ToastContainer ra `createPortal(_, document.body)` — thoát stacking context `div.relative.z-10`
- confirm() → MUI Dialog cho renewal retry/dismiss. Tất cả dialog: đóng trước rồi toast sau
- Status order_histories đúng ý nghĩa: 4=Đang sử dụng, 5=Hết hạn (không còn status 2 refund)
- Text "Tiền đã được hoàn lại" → "Liên hệ admin" (không tự hoàn nữa)
- User không thấy lỗi kỹ thuật ("Provider returned error") → thấy "Liên hệ admin"

**Thêm:**
- Tab Gia hạn trong OrderDetail user — bảng chi tiết: lần, ngày, thời hạn, tiền, hết hạn cũ→mới, trạng thái
- Section Gia hạn trong OrderDetail admin — hiện giữa info cards và tabs
- Export proxy chọn format: protocol (HTTP/SOCKS5) + file (TXT/CSV/JSON)
- Badge RENEWAL + REFUND_RENEWAL trong trang dòng tiền + filter dropdown
- Debug chi tiết trong log tab (auth_type, auth_param, headers)
- Field auth_param riêng cho renew config khi không dùng inherit

**Files:** `OrderDetail.tsx`, `OrderDetailModal.tsx`, `ToastProvider.tsx`, `LayoutProvider.tsx`, `layout.tsx`, `AdminOrdersPage.tsx`, `TableTransactionHistory.tsx`, `ModalAddProvider.tsx`, `useOrderHistories.ts`

---

### 26/03/2026

#### 13.N+20 Admin Queue Monitor — real-time worker visibility

**Thêm:**
- `useQueueStatus.ts` — hook GET /admin/queue-status (refetch 5s) + mutation clear circuit breaker
- `QueueMonitorPage.tsx` — queue lengths, worker heartbeat (đang xử lý order nào, item nào, progress), circuit breakers (nút Mở lại), activity log table (100 entries)
- Menu "Queue Monitor" trong sidebar admin (chỉ site mẹ)

**Files:** `useQueueStatus.ts`, `QueueMonitorPage.tsx`, `VerticalMenu.tsx`, route `admin/queue-monitor/page.tsx`

#### 13.N+21 Admin hoàn tiền gia hạn + History Log panel

**Thêm:**
- `useRenewalRefund()` — mutation POST /admin/renewal-refund (history_id + reason)
- `useOrderHistoryLogs()` — query GET /admin/order-history-logs/{history_id}
- `RenewalHistory` component: status 6 (Hoàn thành 1 phần, cam) + status 7 (Đã hoàn tiền, tím), nút "Hoàn" cho admin (FAILED/IN_USE/PARTIAL), số tiền gạch ngang khi refunded
- `HistoryLogPanel` — expandable row (click lần gia hạn → xem log API calls: time, action, message, HTTP status, ms, item key)
- Admin click row → expand log, click lại → collapse

**Files:** `useRenewal.ts`, `OrderDetail.tsx`, `useOrderHistories.ts`

#### 13.N+22 Admin xác nhận thành công + Fix provider form deferred

**Thêm:**
- `useRenewalConfirm()` — xác nhận gia hạn thành công (history FAILED → IN_USE)
- `useOrderConfirm()` — xác nhận mua hàng thành công (3 case: có proxy / có mã NCC / chưa có)
- OrderDetail: nút "OK" cạnh nút "Hoàn" cho history FAILED/PARTIAL
- AdminOrdersPage: nút ✓ + dialog cho order processing+max_retry, có ô nhập mã đơn NCC

**Sửa:**
- Provider form: load deferred mode bị mất `order_id_field` → fallback `data.proxies` sai. Fix: đọc `order_id_field` khi deferred

**Files:** `useRenewal.ts`, `OrderDetail.tsx`, `AdminOrdersPage.tsx`, `ModalAddProvider.tsx`

---

### 25/03/2026

#### 13.N+19 Hệ thống Gia hạn Proxy — UI + status mới

**Thêm:**
- `useRenewal.ts` — hook POST /renew
- `RenewalDialog.tsx` — dialog chọn thời hạn gia hạn, gradient xanh phân biệt với mua mới
- `OrderDetail.tsx` — nút "Gia hạn tất cả" / "Gia hạn N proxy đã chọn". Message cho status 11 (đang gia hạn) + 12 (gia hạn lỗi)
- `orderStatus.ts` — labels/colors: AWAITING_RENEWAL, RENEWAL_FAILED. Transaction types: RENEWAL, REFUND_RENEWAL
- `ModalAddProvider.tsx` — admin config deferred + fetch_proxies + pagination + renew section

**Files:** `useRenewal.ts`, `RenewalDialog.tsx`, `OrderDetail.tsx`, `orderStatus.ts`, `ModalAddProvider.tsx`

---

### 24/03/2026

#### 13.N+18 Fix hiển thị +/- trước % chiết khấu nhà cung cấp

**Vấn đề:** ProviderPricingModal và CustomPriceModal hardcode dấu `+` trước `markup_percent` → markup âm (giảm giá) hiện sai (`+-5%`).

**Sửa:**
- `ProviderPricingModal.tsx`: hiện `+` khi >0, `-` khi <0, không dấu khi =0. Màu xanh cho giảm giá, vàng cho tăng giá.
- `CustomPriceModal.tsx`: tương tự cho Chip label `vốn+X%` → `vốn-5%` nếu âm.

**Files:** `ProviderPricingModal.tsx`, `CustomPriceModal.tsx`

### 23/03/2026

#### 13.N+17 Drag-and-drop + arrow reorder cho bảng dịch vụ

**Vấn đề:** Admin không thể sắp xếp lại thứ tự hiển thị dịch vụ (ServiceType).

**Sửa:**
- Thêm drag handle column (GripVertical) làm cột đầu tiên — kéo thả để đổi thứ tự
- Thêm nút ChevronUp/ChevronDown trong cột Action — click để di chuyển lên/xuống
- Khi filter/search đang active → ẩn drag handle + arrow buttons (chỉ reorder full list)
- Reorder optimistic: cập nhật local state ngay, gọi API `POST /reorder-service-types` debounced 500ms
- Invalidate query `orderProxyStatic` sau khi API thành công/thất bại
- Dùng `@dnd-kit/core`, `@dnd-kit/sortable`, `@dnd-kit/utilities` (đã cài)

**Files:** `TableServiceType.tsx`

### 22/03/2026

#### 13.N+16 Params 3 lớp — tách key/param_name, hỗ trợ text/number

**Vấn đề:** Purchase options chỉ có `param` (lộ param gốc đối tác), chỉ hỗ trợ type `select`.

**Sửa:**
- ServiceFormModal: tách `key` (nội bộ) + `param_name` (param gốc ẩn), thêm chọn type (select/text/number), đổi label "Body API" → "Params mặc định (JSON)" + helperText giải thích
- ChildServiceFormModal: đồng bộ format key/param_name/type với site mẹ
- CheckoutModal: dùng `key` thay `param`, render text/number input cho field type tương ứng
- ProxyCard: backward compat `field.key || field.param`, hiện "Tự nhập" cho text/number type
- proxy-xoay/page: thêm `metadata`, `pricing_mode`, `time_unit`, `price_per_unit` vào data mapping (thiếu → ProxyCard không nhận được custom_fields)

**Files:** `ServiceFormModal.tsx`, `ChildServiceFormModal.tsx`, `CheckoutModal.tsx`, `ProxyCard.tsx`, `proxy-xoay/page.tsx`

**Cross-ref:** BE thay đổi tương ứng → `BE/DEVELOPER-GUIDE.md` section 15

### 19/03/2026

#### 13.N+15 Dual-write fallback — hỗ trợ field names mới từ MongoDB order_items

**Vấn đề:** BE chuyển đổi field names trong MongoDB order_items (api_key→key, proxys→proxy, api_key_provider→provider_key, plan_type→type, supplier_order_code→provider_order_code). Trong giai đoạn dual-write, API trả về cả format cũ và mới.

**Sửa:** Thêm fallback pattern `item.key || item.api_key` ở tất cả FE files đọc order item fields. Proxy field: `item.proxy || item.proxys`. Provider key: `item.provider_key || item.api_key_provider || item.parent_api_mapping?.supplier_api_key`. Plan type: `item.type || item.plan_type`. Supplier order code: `item.provider_order_code || item.supplier_order_code`.

**Files:** `OrderDetailModal.tsx`, `AdminOrdersPage.tsx`, `OrderDetail.tsx`, `OrderRotatingProxyPage.tsx`

### 17/03/2026

#### 13.N+9 Product Code — hiện id#code, search theo code

**Sửa:** TableServiceType hiện cột `ID#Code`, search theo code. ServiceFormModal thêm input "Mã sản phẩm (Code)". ChildServiceFormModal auto-fill code từ supplier. ProxyCard + PlanCard hiện `id#code`. apiDocsConfig dùng `product_code`.

**Files:** `TableServiceType.tsx`, `ServiceFormModal.tsx`, `ChildServiceFormModal.tsx`, `ProxyCard.tsx`, `RotatingProxyPage.tsx`, `apiDocsConfig.ts`, `useSupplierProducts.ts`

#### 13.N+10 Env vars tối giản + branding từ DB

**Sửa:** Bỏ `NEXT_PUBLIC_APP_URL/APP_NAME/LOGO_PATH/FAVICON_PATH/SITE_DESCRIPTION` → branding 100% từ DB. `.env.production` chỉ cần 4 biến. `siteConfig.ts` chỉ giữ URL + default colors. Bỏ fallback env cho branding.

**Files:** `siteConfig.ts`, `.env.example`, `layout.tsx`, `BrandingContext.tsx`, `getServerBranding.ts`, `generatePageMetadata.ts`, `sitemap.ts`

#### 13.N+11 Upload ảnh SEO-friendly + resolve URL linh hoạt

**Sửa:** FE gửi `field` khi upload (logo/favicon/og-image). Helper `resolveAssetUrl()` ghép domain API tự động — local dùng HTTP, production dùng HTTPS.

**Files:** `SiteSettingsForm.tsx`, `BrandingContext.tsx`, `getServerBranding.ts`

#### 13.N+12 Admin cộng tiền lệnh nạp hết hạn

**Sửa:** Nút $ trên lệnh expired/pending → confirm dialog (thông tin khách, số tiền, ghi chú). Note mặc định cho expired. Hook `useAdminCreditDeposit`.

**Files:** `TabDepositRequests.tsx`, `useDepositManagement.ts`

#### 13.N+13 Fix login button xoay mãi + docs-api reload loop

**Sửa:** LoginForm: `setLoading(false)` cho mọi error type. ApiUsage: `useMyCredentials(isAuth)` — chỉ gọi khi authenticated, tránh 401 → signOut loop.

**Files:** `LoginForm.tsx`, `ApiUsage.tsx`, `useMyCredentials.ts`

### 18/03/2026

#### 13.N+14 API Docs — editable params cho test proxy APIs

**Vấn đề:** Trang API docs có nút "Chạy thử" nhưng dùng giá trị example cố định. User không nhập được proxy key thật để test /proxies/new, /proxies/current, /proxies/rotate-ip.

**Sửa:** Thêm editable input fields cho tham số trước nút "Chạy thử". User nhập key proxy thật → gọi API → xem response. Param values cũng sync vào code examples. `buildUrl()` + `genCode()` nhận `overrides`.

**Files:** `ApiUsage.tsx`

### 15/03/2026

#### 13.N+8 ChildServiceFormModal — thêm fields & cải thiện UX

**Vấn đề:** Form thiếu `proxy_type`, country là text input thay vì dropdown, giá bán không format thousands separator, tag không có preset chips, submitData dùng `api_partner` (đã rename thành `api_provider`).

**Sửa:**
- Thêm field `proxy_type` (select: residential/datacenter) vào form + defaultValues + submitData
- Thêm `proxy_type` và `country` vào submitData
- Country: đổi text input thành Select dropdown với flag icons (dùng `useCountries` hook + flagcdn.com)
- Price: format display với `toLocaleString('vi-VN')` (50.000), lưu raw number
- Tag: thêm preset chips (Hot, New, Cheap, Premium, Best Seller) toggle được, giữ custom input
- Đổi `api_partner` thành `api_provider` trong submitData

**Files:** ChildServiceFormModal.tsx

---

#### 13.N+7 PlanCard layout: tags inline header, price in footer

**Vấn đề:** PlanCard (Rotating Proxy) có tags float absolute trên viền card, giá nằm ở header, footer chỉ có nút mua full-width — không match layout mới của ProxyCard.

**Sửa:**
- Tags: bỏ absolute positioned div, chuyển inline vào header (right side) với compact chip style (padding 3px 10px, fontSize 10.5px, borderRadius 6px)
- Header: bỏ giá, chỉ còn title + tags
- Footer: flex row — giá bên trái ("Giá từ" label + số tiền), nút mua bên phải (compact)
- CSS `styles.css`: thay hardcoded `#f0944e` / `rgba(224,124,80,...)` / `rgba(240,148,78,...)` bằng CSS variables
- ServiceFormModal preview: cập nhật tương tự — tags inline header, price+button footer

**Files:** RotatingProxyPage.tsx, styles.css (RotatingProxy), ServiceFormModal.tsx

---

#### 13.N+6 Fix hardcoded branding trong Cooperate page + border colors toàn codebase

**Vấn đề:** Cooperate components dùng `process.env.NEXT_PUBLIC_APP_NAME` thay vì `useBranding().name`. Nhiều file CSS/TSX dùng hardcoded `#ef4444` / `#f97316` cho border-color thay vì CSS variable.

**Sửa:**
- Cooperate Hero/Services/About: thay `process.env.NEXT_PUBLIC_APP_NAME` bằng `useBranding().name`
- About.tsx: thay `text-red-600` bằng inline style `var(--primary-hover)` cho brand name
- `(public)/main.css`: 5 chỗ border-color `#ef4444` → `var(--primary-hover, #ef4444)`
- `modals/styles.css`: input focus + checkbox checked → `var(--primary-hover, #ef4444)`
- `DailyStats.tsx`, `DateRangePicker.tsx`: `border-[#f97316]` → inline style `var(--primary-hover)`
- `KPICard.tsx`: hover border/text → CSS class `.kpi-card` trong shared-layout.css
- `shared-layout.css`: thêm `.kpi-card:hover` rules dùng CSS variable

**Files:** Hero.tsx, Services.tsx, About.tsx (cooperate), main.css (public), styles.css (modals), DailyStats.tsx, DateRangePicker.tsx, KPICard.tsx, shared-layout.css

---

#### 13.N+5 Fix hardcoded brand names & colors trong About / Hotline pages

**Vấn đề:** Các trang About và Hotline (landing page) dùng `process.env.NEXT_PUBLIC_APP_NAME` trực tiếp và hardcode Tailwind brand colors (`text-red-500`, `text-orange-500`, `bg-red-500`, `from-red-500 to-orange-500`, `from-orange-500 to-red-600`), khiến sub-site không đổi được brand.

**Sửa:**
- About components (AboutHero, CompanyInfo, TeamSection): thay `process.env.NEXT_PUBLIC_APP_NAME` bằng `useBranding().name`
- About components (CompanyInfo, TeamSection, MissionVision): thay hardcoded Tailwind brand colors bằng inline `style` dùng CSS variables `var(--primary-hover)` / `var(--primary-gradient)`
- Hotline ContactInfo: thay `process.env.NEXT_PUBLIC_APP_NAME` bằng `useBranding().name`; dùng `branding.organization_phone` / `branding.organization_email` với fallback translation
- Hotline ContactInfo: thay `text-red-500`, `bg-red-500` bằng inline style `var(--primary-hover)`; thêm class `input-brand-focus` cho form inputs
- Hotline style.css: thêm `.input-brand-focus:focus` class dùng CSS variable

**Files:** AboutHero.tsx, CompanyInfo.tsx, TeamSection.tsx, MissionVision.tsx, ContactInfo.tsx (hotline), hotline/style.css

---

### 13/03/2026

#### 13.N+4 Reseller xem/đổi API Key — tích hợp vào Profile

**Vấn đề:** Reseller không có chỗ xem/đổi API key. Gộp api_key + api_secret thành 1 key duy nhất.

**Sửa:**
- `useRole.tsx`: thêm role `reseller` + permission `reseller.credentials` + helper `isReseller`/`useIsReseller`
- `useMyCredentials.ts`: hook `GET /my-credentials` + `useRegenerateMyCredentials` cho reseller tự đổi key
- `CredentialsPanel.tsx`: tab Profile — hiển thị api_key (copy) + nút "Tạo lại API Key"
- `ProfilePage.tsx`: thêm tab "API Credentials" chỉ hiện cho role=reseller
- `ModalCredentials.tsx`: bỏ field API Secret, chỉ hiện API Key
- `SiteSettingsForm.tsx`: bỏ field API Secret, chỉ cần URL + API Key
- `useSupplierSettings.ts`, `useAdminResellers.ts`: bỏ `api_secret` khỏi interfaces
- `userSlice.ts`: thêm `role` vào Redux store, sync từ `/me` mỗi 30s
- `useRole.tsx`: ưu tiên Redux role (realtime) > session role
- `auth.ts`: refresh token gọi `/me` sync role + userData

**Files:** useRole.tsx, useMyCredentials.ts, CredentialsPanel.tsx, ProfilePage.tsx, ModalCredentials.tsx, SiteSettingsForm.tsx, useSupplierSettings.ts, useAdminResellers.ts, userSlice.ts, auth.ts

---

### 15/03/2026

#### 13.N+4 ServiceFormModal — Tag chips + Country dropdown with flags

**Vấn đề:** Tag dùng multi-select dropdown, country dùng danh sách tĩnh từ serviceTypes — không đồng bộ UI với ChildServiceFormModal.

**Sửa:**
- Tag: thay multi-select dropdown bằng colored preset chips (click toggle), dùng `PREDEFINED_TAGS` + `getTagStyle` từ `tagConfig`
- Country: thay danh sách tĩnh `countryOptions` bằng `useCountries()` hook + flag icons từ flagcdn
- Xóa `countryOptions` useMemo (không còn dùng)

**Files:** `FE/src/views/Client/Admin/ServiceType/ServiceFormModal.tsx`

---

### 12/03/2026

#### 13.N+3 Fix sidebar collapsed — labels/section headers vẫn hiển thị

**Vấn đề:** Khi co lại sidebar (collapsed), text labels của menu items và section headers vẫn hiển thị bị cắt ngắn thay vì ẩn đi. Nguyên nhân: custom `rootStyles` (static, có `display: 'inline'` trên label) có CSS priority cao hơn theme styles, ghi đè `opacity: 0` / `display: none` của theme.

**Sửa:**
- Chuyển `baseMenuItemStyles`, `mergedActiveStyles`, `menuSectionHeaderStyles` từ hằng số tĩnh → `useMemo` reactive theo `collapsedNotHovered`
- Khi collapsed: label có `opacity: 0, width: 0, overflow: 'hidden'`; section header giảm margin
- Bỏ `display: 'inline'` trên label (gây xung đột CSS specificity)
- Tách phần button styles ra `baseButtonStyles` (static, không cần reactive)

**Files:** `FE/src/components/layout/vertical/VerticalMenu.tsx`

---

#### 13.N+1 HistoryOrderPage — Search button + Deferred search

**Vấn đề:** Tìm kiếm live-filter không có nút, UX chưa rõ ràng.

**Sửa:**
- Thêm state `appliedSearch` (tách khỏi `searchText` đang nhập)
- Lọc `filteredOrders` dùng `appliedSearch` thay vì `searchText`
- Thêm nút **"Tìm kiếm"** (MUI Button), Enter key → `handleSearch()`
- X clear button → reset cả 2 states

**Files:** `FE/src/views/Client/HistoryOrder/HistoryOrderPage.tsx`

---

#### 13.N+2 Fix cờ quốc gia proxy — Normalize country code

**Vấn đề:** Country code từ service type có thể khác case/whitespace → flag URL hoặc lookup sai.

**Sửa:**
- Normalize country code: `.trim().toUpperCase()` khi build `countryOptions`
- `countries.find` dùng case-insensitive so sánh
- Filter `selectedCountry` comparison cũng normalize
- Áp dụng cho cả `StaticProxyPage`, `RotatingProxyPage`, `ProxyCard`

**Files:** `StaticProxyPage.tsx`, `RotatingProxyPage.tsx`, `ProxyCard.tsx`

---

### 11/03/2026

#### 13.N Redesign admin xử lý đơn thiếu proxy — Fill Proxies thủ công

**Vấn đề:** Tab "Đơn thiếu proxy" riêng biệt gây phân mảnh UI. Admin cần cơ chế thêm proxy từ đối tác trả về (tĩnh/xoay) để bù đơn partial.

**Sửa:**
- **Bỏ Tab** — xóa Tab 1 "Đơn thiếu proxy", xóa imports `Tabs/Tab/Badge/AlertTriangle/usePartialOrders`
- **Trạng thái trong bảng chính** — status 3 hiện chip "Thiếu proxy" màu vàng, actions column có 3 nút: Mua bù (RefreshCw), Hoàn tiền (DollarSign), Thêm proxy thủ công (PlusCircle)
- **FillProxiesDialog** mới: nhập nhiều proxy một lúc qua textarea hoặc upload .txt; tự nhận dạng format tĩnh (`ip:port` / `ip:port:user:pass`) hay xoay (`key` / `key ip:port`)
- Hook `useFillProxies` gọi `POST /admin/fill-proxies/{order_id}`
- BE `FillProxiesController`: parse lines, tìm slot trống, update `delivered_quantity`, set `in_use` hoặc giữ `in_use_partial`, ghi OrderLog
- **FE liên quan** → `BE/DEVELOPER-GUIDE.md` entry 15.14

**Files:**
- `src/views/Client/Admin/Orders/AdminOrdersPage.tsx` (bỏ tab, thêm 3 buttons status 3)
- `src/views/Client/Admin/Orders/FillProxiesDialog.tsx` (mới)
- `src/hooks/apis/useOrders.ts` (thêm `useFillProxies`)

#### 13.M Summary cards dùng BE aggregate + search-aware

**Vấn đề:** Summary tính từ allOrders (bị giới hạn per_page) → sai khi có nhiều đơn hơn limit. Khi tìm kiếm, summary không cập nhật theo kết quả search.

**Sửa:**
- BE `OrderReportController::detail()`: thêm aggregate query (`COUNT/SUM`) trả về `summary: {total_orders, total_amount, total_cost, profit}` song song với pagination query
- FE: khi không có search → dùng `ordersData?.summary` từ BE; khi có search → tính client-side từ `orders` đã filter

**Files:**
- `src/views/Client/Admin/Orders/AdminOrdersPage.tsx` (summary useMemo)
- BE: `OrderReportController.php`

#### 13.L OrderStatusReport — tính báo cáo client-side

**Vấn đề:** 2 API call (summary + detail) dư thừa; statusBreakdown/dailyTrend tính sai khi per_page < tổng đơn.

**Sửa:** Bỏ `useOrderReportSummary`, dùng `per_page: 5000` để lấy đủ data, tính `statusBreakdown` + `dailyTrend` bằng `useMemo` client-side. `STATUS_KEY` constant ra ngoài component.

**Files:** `src/views/Client/Admin/Dashboard/OrderStatusReport.tsx`, `src/hooks/apis/useOrderReport.ts`

---

### 28/02/2026

#### 13.1 Fix CORS — Dashboard fetch sai URL

**Vấn đề:** `useDashboard.ts` dùng `fetch()` với `NEXT_PUBLIC_APP_URL` (https://mktproxy.com) → CORS error vì gọi frontend URL thay vì API URL.

**Sửa:** Chuyển cả `useDashboard` và `useDashboardMonthly` sang dùng `useAxiosAuth()`.

**Files:** `src/hooks/apis/useDashboard.ts`

---

#### 13.2 Tập trung API URL config

**Vấn đề:** Hardcoded fallback `https://api.minhan.online/api` rải rác nhiều file → production có thể dùng URL cũ sai.

**Sửa:** Tạo `src/config/api.ts` export `PUBLIC_API_URL` và `SERVER_API_URL`. Tất cả file import từ đây.

**Files:** `src/config/api.ts` (mới), `src/libs/axios.ts`, `src/utils/serverSessionValidation.ts`, `src/app/[lang]/(private)/(client)/overview/page.tsx`

---

#### 13.3 Admin Transaction History — Server-side pagination

**Vấn đề:** Trang admin dùng `useOrders()` không truyền params → không phân trang, không filter, thiếu cột thông tin.

**Sửa:**
- Tạo hook `useAdminTransactionHistory` với params: `page`, `per_page`, `search`, `status`, `date`
- Table dùng `manualPagination: true`
- Thêm cột: Số trước (`sotientruoc`), Số sau (`sotiensau`)
- Page size mặc định 100, options: 50/100/200/500
- Search debounce 400ms

**Files:** `src/hooks/apis/useAdminTransactionHistory.ts` (mới), `src/views/Client/Admin/TransactionHistory/TableTransactionHistory.tsx`

**Lưu ý:** Backend cần hỗ trợ params `page`, `per_page`, `search`, `status`, `date` trên `GET /transaction-history` và trả format Laravel paginate.

---

#### 13.4 Fix page đơ cứng (freeze)

**Vấn đề:** `NextAuthProvider refetchInterval={10}` (10 giây) → session refetch liên tục → re-render toàn app.

**Sửa:** `refetchInterval={5 * 60}` (5 phút).

**Files:** `src/app/[lang]/layout.tsx`

---

#### 13.5 Loại bỏ session check trùng lặp

**Vấn đề:** 4 nơi cùng validate session (middleware, NextAuth refetch, GlobalSessionCleanup, useClientAuthGuard) → mỗi 10 giây bắn 2-3 request `/api/me` thừa.

**Sửa:**
- **Bỏ** `GlobalSessionCleanup` khỏi `Providers.tsx` (trùng chức năng với axios interceptor 401)
- **Sửa** `useClientAuthGuard`: bỏ `fetch('/api/me')`, chỉ check `status` từ NextAuth. Dependency `[status]` thay vì `[session, status, router, pathname]`

**Giữ lại 2 layer đủ dùng:**
- `middleware.ts` → bảo vệ route server-side
- `useAxiosAuth` interceptor → auto-logout khi API trả 401

**Files:** `src/components/Providers.tsx`, `src/hooks/useClientAuthGuard.tsx`

---

#### 13.6 Deposit History — Gộp 1 API, phân quyền + xóa đơn/nhiều

**Vấn đề:** Trang deposit-history dùng API riêng cho admin và user, admin không có tính năng xóa.

**Sửa:**
- **BE:** Sửa `UserController::deponsitHistory()` thành 1 API chung:
  - Admin (role == 0): thấy tất cả bản ghi (kể cả đã xóa)
  - User: chỉ thấy của mình, is_deleted = 0
  - Server-side pagination, mặc định 100, **tối đa 100** bản ghi
  - Params: `page`, `per_page`, `status`
- **BE:** Thêm `DELETE /admin/bank-auto/delete` cho admin xóa đơn/nhiều (soft-delete)
- **FE:** Cập nhật `useDepositHistory` hỗ trợ params pagination + tạo `useDeleteDeposit` mutation
- **FE:** Cập nhật `TableDepositHistory.tsx`: server-side pagination, checkbox, xóa đơn/nhiều, cột User

**Files:**
- BE: `app/Http/Controllers/Api/UserController.php`, `app/Http/Controllers/Api/BankQrController.php`, `routes/api.php`
- FE: `src/hooks/apis/useDeponsitHistory.ts`, `src/views/Client/Admin/DepositHistory/TableDepositHistory.tsx`

---

#### 13.7 Fix Transaction History crash trình duyệt — BE pagination + FE tối ưu

**Vấn đề:** `GET /transaction-history` dùng `->get()` lấy **tất cả** records không phân trang → JSON response cực lớn → browser crash ("Ôi hỏng"). FE gửi params `page`, `per_page` nhưng BE bỏ qua hoàn toàn.

**Sửa BE:**
- `TransactionHistoryController::getTransactionHistory()`: thay `->get()` bằng `->paginate()`. Mặc định 50, tối đa 100.
- Thêm filter server-side: `search` (tên/email user, nội dung), `status` (order status), `type` (loại giao dịch)
- Eager load chỉ cột cần thiết: `User:id,name,email`, `order:id,order_code,status,total_amount,note`
- Cũng sửa `getDepositHistory()` tương tự (cùng vấn đề `->get()`)

**Sửa FE:**
- Bỏ debounce tự động → chuyển sang **bấm nút Search / Enter** để tìm (tránh gọi API khi gõ)
- Giảm page size options: 20/50/100 (bỏ 200/500 — vô nghĩa khi BE cap 100)
- `staleTime: 30s` thay vì `0` — tránh re-fetch không cần thiết
- `refetchOnWindowFocus: false` — không re-fetch khi quay lại tab
- Bỏ unused imports, đơn giản hóa table (bỏ client-side filter/sort không dùng)
- UX: placeholder "Tên hoặc email user..." thay vì "Nhập user...", label "Tất cả trạng thái" thay vì "Chọn trạng thái"

**Files:**
- BE: `app/Http/Controllers/Api/TransactionHistoryController.php`
- FE: `src/hooks/apis/useAdminTransactionHistory.ts`, `src/views/Client/Admin/TransactionHistory/TableTransactionHistory.tsx`

---

### 08/03/2026

#### 13.8 Tối ưu Admin — Table search/filter + Polish form modal

**Vấn đề:**
1. Table Service List: giá ẩn trong hover, không có tìm kiếm/lọc
2. ServiceFormModal: UI flat, section headers plain text, thiếu visual grouping

**Sửa Table:**
- Bỏ `getRowTooltipContent()` và `<Tooltip>` wrapper trên rows
- Thêm cột **Giá bán** (Ngày/Tuần/Tháng) + cột **Tag** (pill style)
- Thêm **Search bar** + **Filter chips** (Tĩnh/Xoay, Active/Inactive)

**Sửa Form Modal:**
- Wrap sections trong card containers (bg #fafbfc, rounded, border)
- Section headers thêm icon badge màu (Info, Zap, Tag)
- Toggle switches trong white card, submit button brand gradient
- Di chuyển Tags từ section riêng vào Section 1 (cùng protocols)
- Bỏ RichTextEditor → thay bằng plain textarea (maxLength 500 ký tự) gộp vào Section 1
- Xóa Section "Mô tả sản phẩm" (không cần thiết)
- Bỏ `renderNote()` expandable trong preview, giữ `renderNotePreview()` ngắn dưới tên

**Sửa Client Cards:**
- Bỏ expandable "Ghi chú sản phẩm" (note-info-box) khỏi ProxyCard + PlanCard
- Giữ note preview text ngắn dưới tên sản phẩm
- Xóa unused imports: `ChevronDown`, `Info`, `sanitizeHtml`

**Files:**
- `src/views/Client/Admin/ServiceType/TableServiceType.tsx`
- `src/views/Client/Admin/ServiceType/ServiceFormModal.tsx`
- `src/app/[lang]/(private)/(client)/components/proxy-card/ProxyCard.tsx`
- `src/views/Client/RotatingProxy/RotatingProxyPage.tsx`

#### 13.8 Bỏ pagination, tối ưu query + polling + redesign search UI

**Vấn đề 1:** BE dùng `->paginate()` chạy `COUNT(*)` toàn bộ bảng chỉ để phân trang. Với mặc định 100 records, không cần đếm tổng — chỉ lấy 100 giao dịch gần nhất là đủ.

**Sửa BE:** Thay `->paginate($perPage)` bằng `->take($limit)->get()` cho:
- `TransactionHistoryController::getTransactionHistory()` — response chỉ còn `{ success, data }`
- `TransactionHistoryController::getDepositHistory()` — tương tự
- `UserController::deponsitHistory()` — tương tự
- Tham số đổi từ `per_page` sang `limit`, mặc định 100, tối đa 100

**Vấn đề 2:** `usePendingBankQr` poll mỗi 5s trên **mọi trang** (qua NavbarContent). 100 users = 1200 request/phút lãng phí.

**Sửa FE:** Smart conditional polling trong `useBankQr.ts`:
- Thêm param `activePolling` (mặc định `false`)
- `activePolling=true` (trang nạp tiền): poll 5s khi có pending, 60s khi không
- `activePolling=false` (navbar): poll 30s khi có pending, 60s khi không
- `staleTime: 10s` thay vì `0` — tránh duplicate request

**Vấn đề 3:** Search UI chật, thiếu trực quan.

**Sửa FE:** Redesign search bar:
- Tách search/filter ra dòng riêng bên dưới title (không ép chung header)
- Search input rộng hơn, placeholder rõ: "Tìm theo tên, email hoặc nội dung..."
- Nút "Tìm" có label text thay vì chỉ icon
- Nút "Xóa bộ lọc" hiện khi có filter active
- Bỏ hoàn toàn pagination — footer chỉ hiển thị "Hiển thị X giao dịch gần nhất"
- Khi search không có kết quả: "Không tìm thấy giao dịch phù hợp"

**Files:**
- BE: `TransactionHistoryController.php`, `UserController.php`
- FE: `useAdminTransactionHistory.ts`, `useDeponsitHistory.ts`, `useBankQr.ts`
- FE: `TableTransactionHistory.tsx`, `TableDepositHistory.tsx`, `NavbarContent.tsx` (không đổi, dùng default passive polling)

---

### 02/03/2026

#### 13.9 Fix bảo mật & data integrity cho flow mua proxy

**Vấn đề:**
1. Response 500 lộ stacktrace (file, line, trace) → lỗ hổng bảo mật
2. Race condition trừ tiền: 2 request đồng thời có thể vượt quá số dư
3. Order/ApiKey/Dongtien tạo ngoài transaction → nếu lỗi giữa chừng, data bất nhất
4. MktProxyPartner: `cost_price = $setupTime` (số ngày thay vì giá vốn)
5. Thiếu `exists` validation cho `serviceTypeId` trong buyProxyRotate

**Sửa:**
- Xóa stacktrace khỏi 4 catch blocks trong ProxyController, chỉ trả "Internal Server Error"
- Wrap toàn bộ (lockForUpdate → check balance → Order → ApiKey → debit → Dongtien) trong 1 DB::transaction với pessimistic lock theo pattern DepositService
- Fix `cost_price => $priceCost` ở MktProxyPartner
- Thêm `exists:type_services,id` validation cho serviceTypeId
- Telegram/Redis giữ ngoài transaction (tránh giữ DB lock lâu)

**Files:**
- `BE/app/Http/Controllers/Api/ProxyController.php`
- `BE/app/Services/Partners/ProxyVn/ProxyVNPartner.php`
- `BE/app/Services/Partners/HomeProxy/HomeProxyPartner.php`
- `BE/app/Services/Partners/MktProxy/MktProxyPartner.php`
- `BE/app/Services/Partners/ZingProxy/ZingProxyPartner.php`
- `BE/app/Services/Partners/ProxyVn/ProxyVNStaticPartner.php`
- `BE/app/Services/Partners/HomeProxy/HomeProxyStaticPartner.php`
- `BE/app/Services/Partners/Upproxy/UpproxyStaticPartner.php`
- `BE/app/Services/Partners/Upproxy/UpproxyPartner.php`

### 02/03/2026

#### 13.10 Chuyển Telegram notification sang queue (async)

**Vấn đề:**
- Gọi Telegram API đồng bộ trong API mua proxy → chậm response, nếu Telegram timeout thì ảnh hưởng UX

**Sửa:**
- Tạo job `SendTelegramNotification` (queue: `notifications`, tries: 3, backoff: 10s)
- Thay toàn bộ `TelegramHelper` bằng `SendTelegramNotification::dispatch()` trong 14 files (8 partner buy + BasePartner + 5 OrderProcessors)
- Job hỗ trợ 3 method: `system`, `naptien`, `error` (map sang 3 hàm TelegramHelper)
- Partner buy files: dispatch trong try-catch (non-critical, không block response)
- BasePartner/OrderProcessors: dispatch giữ nguyên vị trí trong catch blocks hiện có
- Cần cấu hình `.env`: `QUEUE_DRIVER=redis` và chạy supervisor worker cho queue `notifications`
- File supervisor config: `BE/supervisors/notifications-worker.conf`

**Files:**
- `BE/app/Jobs/SendTelegramNotification.php` (mới)
- `BE/supervisors/notifications-worker.conf` (mới)
- `BE/app/Services/Partners/ProxyVn/ProxyVNPartner.php`
- `BE/app/Services/Partners/HomeProxy/HomeProxyPartner.php`
- `BE/app/Services/Partners/MktProxy/MktProxyPartner.php`
- `BE/app/Services/Partners/ZingProxy/ZingProxyPartner.php`
- `BE/app/Services/Partners/ProxyVn/ProxyVNStaticPartner.php`
- `BE/app/Services/Partners/HomeProxy/HomeProxyStaticPartner.php`
- `BE/app/Services/Partners/Upproxy/UpproxyStaticPartner.php`
- `BE/app/Services/Partners/Upproxy/UpproxyPartner.php`
- `BE/app/Services/Partners/BasePartner.php`
- `BE/app/Services/Partners/OrderProcessors/HomeProxyStaticProcessor.php`
- `BE/app/Services/Partners/OrderProcessors/MktProxyRotatingProcessor.php`
- `BE/app/Services/Partners/OrderProcessors/ZingProxyRotatingProcessor.php`
- `BE/app/Services/Partners/OrderProcessors/ProxyVnRotatingProcessor.php`
- `BE/app/Services/Partners/OrderProcessors/UpProxyStaticProcessor.php`

#### 13.11 Fix bug logic hàm buy() partner + validation controller

**Vấn đề:**
- `$pricePerUnit = null` khi không tìm thấy giá trong `price_by_duration` → `$total = 0` → đơn hàng miễn phí
- `$setupTime` undefined variable nếu `$dataBody['time']` không tồn tại (MktProxy, ZingProxy, HomeProxy, ProxyVN)
- Thiếu `max` validation cho `quantity` → có thể gửi quantity rất lớn, lock DB lâu
- ProxyVN & Upproxy rotating: ApiKey `quantity` = tổng đơn hàng thay vì 1, thiếu field `api_key`
- `$priceCost` null gây warning khi nhân với quantity

**Sửa:**
- Thêm check `$pricePerUnit === null || $pricePerUnit <= 0` trước khi tính `$total` (7 partner files)
- Khởi tạo `$setupTime = $dataBody['time'] ?? null` + check early return (4 rotating partners)
- Thêm `max:2000` vào validation `quantity` (4 methods trong controller)
- Fix `quantity => 1` + thêm `api_key` cho ProxyVN & Upproxy rotating
- Dùng `($priceCost ?? 0)` để tránh null warning

**Files:**
- `BE/app/Http/Controllers/Api/ProxyController.php`
- `BE/app/Services/Partners/ProxyVn/ProxyVNPartner.php`
- `BE/app/Services/Partners/HomeProxy/HomeProxyPartner.php`
- `BE/app/Services/Partners/MktProxy/MktProxyPartner.php`
- `BE/app/Services/Partners/ZingProxy/ZingProxyPartner.php`
- `BE/app/Services/Partners/ProxyVn/ProxyVNStaticPartner.php`
- `BE/app/Services/Partners/HomeProxy/HomeProxyStaticPartner.php`
- `BE/app/Services/Partners/Upproxy/UpproxyStaticPartner.php`
- `BE/app/Services/Partners/Upproxy/UpproxyPartner.php`

#### 13.12 Chuyển API response messages sang tiếng Anh

**Vấn đề:** Các message trả về cho user đang bằng tiếng Việt, không phù hợp với API public.

**Sửa:** Chuyển toàn bộ `'message'` trong response array sang tiếng Anh:
- Partners (8 files): "Số dư không đủ" → "Insufficient balance. Please top up.", "Token không tồn tại" → "Token not found.", etc.
- ProxyController: "Lấy dữ liệu thành công" → "Data retrieved successfully.", cooldown messages, validation messages
- OrderProcessors (6 files): "Template body không hợp lệ" → "Invalid template body", "Thiếu ApiKey" → "Missing ApiKey", etc.

**Lưu ý:** Chỉ đổi message trong response trả về client. Log nội bộ và Telegram vẫn giữ tiếng Việt.

**Files:**
- `BE/app/Http/Controllers/Api/ProxyController.php`
- `BE/app/Services/Partners/` (8 partner files)
- `BE/app/Services/Partners/OrderProcessors/` (6 processor files)

#### 13.13 Refactor Order Queue: Anti-duplicate + Retry + Multi-worker

**Vấn đề:**
- `OrderHelper::saveOrderToRedis` push full JSON → duplicate processing
- Retry logic dead code (`$newRetry < 1` luôn FALSE)
- 2 hàm `failOrderWithRefund` xung đột (PlaceOrder vs BasePartner)
- Latency 5 phút (FetchPendingOrders cron)
- Không có processing lock → nguy hiểm khi numprocs > 1
- Processors: thiếu DB::transaction, markOrderSuccess sai vị trí, JSON validation bug

**Sửa:**
- **3 lớp lock**: Enqueue lock (TTL 90s) + Processing lock (TTL 600s) + Status check (DB WHERE status=PENDING)
- **OrderHelper**: Push chỉ order ID, thêm enqueue lock chống duplicate
- **FetchPendingOrders**: Cron 1 phút, recover order kẹt PROCESSING > 10 phút, filter retry < 3
- **PlaceOrder**: Thêm processing lock, bỏ failOrderWithRefund riêng, thêm safety net handleProcessorFailure, bỏ emitSocketUpdate
- **BasePartner**: Fix retry 3 lần (was dead code), thêm Telegram khi FAILED, bỏ methods thừa
- **6 Processors**: Thống nhất error handling (failOrderWithRefund), wrap DB::transaction, fix markOrderSuccess position, fix JSON validation bug
- **Supervisor**: numprocs=3 (an toàn nhờ processing lock)

**Files:**
- `BE/app/Helpers/OrderHelper.php`
- `BE/app/Console/Commands/FetchPendingOrders.php`
- `BE/app/Console/Commands/PlaceOrder.php`
- `BE/app/Console/Kernel.php`
- `BE/app/Services/Partners/BasePartner.php`
- `BE/app/Services/Partners/OrderProcessors/` (6 processor files)
- `BE/supervisors/orders-partner.conf`

#### 13.14 Fix bugs tiềm ẩn trong order flow (review lần 2)

**Vấn đề:**
1. **CRITICAL**: FetchPendingOrders race condition — ghi đè IN_USE thành PENDING khi recover
2. **CRITICAL**: HomeProxy double order ở đối tác khi retry (2-step flow không idempotent)
3. **HIGH**: ProxyVn sleep() trong DB::transaction giữ lock hàng chục giây
4. **HIGH**: HomeProxyRotating thiếu DB::transaction, partial update khi crash
5. **HIGH**: HomeProxyStatic config error throw → retry vô nghĩa 3 lần
6. **MEDIUM**: HomeProxyRotating $dataKey undefined nếu time không phải 1/7/30
7. **MEDIUM**: UpProxy null access nếu JSON decode fail
8. **MEDIUM**: Telegram exception chặn Redis push trong 7 buy() methods
9. **MEDIUM**: HomeProxyRotating getOrderByOrderId không retry

**Sửa:**
- FetchPendingOrders: thêm `WHERE status=PROCESSING` vào update tránh race condition
- HomeProxy processors: lưu `id_order_partner` ngay sau step 1, skip step 1 khi retry (idempotency)
- BasePartner: thêm `getExistingPartnerOrderId()` helper
- ProxyVn: bỏ sleep(1) trong transaction
- HomeProxyRotating: wrap loop trong DB::transaction, dùng match() + validation cho time, thêm retry 5 lần cho getOrderByOrderId
- HomeProxyStatic: đổi throw → return cho config error, bỏ dead code
- UpProxy: thêm null check trước access `$data['statusCode']`
- 7 buy() files: tách Redis push và Telegram thành try-catch riêng, Redis push trước

**Files:**
- `BE/app/Console/Commands/FetchPendingOrders.php`
- `BE/app/Services/Partners/BasePartner.php`
- `BE/app/Services/Partners/OrderProcessors/HomeProxyStaticProcessor.php`
- `BE/app/Services/Partners/OrderProcessors/HomeProxyRotatingProcessor.php`
- `BE/app/Services/Partners/OrderProcessors/ProxyVnRotatingProcessor.php`
- `BE/app/Services/Partners/OrderProcessors/UpProxyStaticProcessor.php`
- `BE/app/Services/Partners/*/` (7 buy partner files)

#### 13.15 Redesign Order Status System + delivered_quantity

**Vấn đề:**
- `partial_completed` (3) dùng sai nghĩa — thực chất là "mua thiếu" chứ không phải "hoàn 1 phần"
- `completed` (4) thực chất là "hết hạn" → tên sai
- Thiếu trạng thái: `waiting_refund`, `refunded_all`, `partial_refunded`
- Cột `status` là VARCHAR(20) → nặng index
- Không track được số proxy thực tế nhận vs đặt

**Sửa:**
- **9 trạng thái mới** (giá trị integer giữ nguyên, FE không ảnh hưởng):
  - 0=pending, 1=processing, 2=in_use, 3=in_use_partial (mua thiếu), 4=expired (hết hạn), 5=failed, 6=partial_refunded, 7=waiting_refund, 8=refunded_all
- **STATUS_TEXT_MAP** giữ tên cũ cho API backward compatibility (3→'partial_completed', 4→'completed')
- **delivered_quantity** (SMALLINT UNSIGNED nullable): track số proxy thực tế nhận được
- **Migration**: data migrate status 6→4, string→int, thêm delivered_quantity, backfill, drop redundant index, VARCHAR→TINYINT
- **BasePartner**: `finalizeOrder()` set `in_use_partial` + `delivered_quantity`, `markOrderSuccess()` set `delivered_quantity = quantity`
- **CheckProxyStatus**: fix BUG — check cả `in_use` VÀ `in_use_partial` cho expiry
- **Đổi tên references**: `completed→expired`, `canceled→waiting_refund`, `partial_completed→in_use_partial` toàn bộ BE
- Xóa 2 relationship sai trong Order model (`type_service`, `api_key`)

**Files:**
- `BE/database/migrations/2026_03_03_000000_change_orders_status_to_tinyint.php`
- `BE/app/Models/MySql/Order.php`
- `BE/app/Services/Partners/BasePartner.php`
- `BE/app/Console/Commands/CheckProxyStatus.php`
- `BE/app/Models/Mongo/OrderLog.php`
- `BE/app/Http/Controllers/Api/TransactionHistoryController.php`
- `BE/app/Http/Controllers/Api/DashboardController.php`
- `BE/app/Http/Controllers/Api/AffiliateController.php`
- `BE/app/Http/Controllers/Admin/AffiliateController.php`
- `BE/app/Console/Commands/OrderStatistics.php`
- `BE/app/Console/Commands/RealtimeStatistics.php`
- `BE/app/Console/Commands/PlaceOrderTest.php`
- `BE/app/Services/StatisticsService.php`
- `BE/resources/views/admin/order_v6/index.blade.php`

#### 13.16 Tạo BE/DEVELOPER-GUIDE.md

**Mô tả:** Tạo developer guide riêng cho BE, ghi lại toàn bộ quy trình nghiệp vụ, domain knowledge (resell proxy vs sell proxy), order status system, partner system, payment flow, affiliate, thống kê. Liên kết với FE guide.

**Files:** `BE/DEVELOPER-GUIDE.md`

#### 13.17 Bug #9: Hệ thống ticket hỗ trợ + Xử lý đơn thiếu proxy

**Vấn đề:** Order `in_use_partial` có proxy thiếu nhưng không có cơ chế mua bù, báo admin, hoặc hoàn tiền phần thiếu.

**Sửa:**
- Tạo bảng `support_tickets` + model `SupportTicket` (auto ticket_code)
- `BasePartner::finalizeOrder()` tự tạo ticket khi `in_use_partial`
- Admin endpoints: xem ticket, xem partial orders, retry mua bù, hoàn tiền phần thiếu
- User endpoints: tạo ticket, xem ticket của mình
- Status `partial_refunded` (6) = order vẫn active, proxy vẫn chạy, đã hoàn phần thiếu
- `CheckProxyStatus` thêm `partial_refunded` vào check hết hạn
- 6 processors: skip filled ApiKeys khi retry, chỉ mua cho ApiKey chưa có proxy
- Hoàn tiền tạo Dongtien type=REFUND, auto-resolve ticket liên quan

**Files:**
- `BE/database/migrations/2026_03_03_000001_create_support_tickets_table.php` (mới)
- `BE/app/Models/MySql/SupportTicket.php` (mới)
- `BE/app/Http/Controllers/Api/SupportTicketController.php` (mới)
- `BE/routes/api.php`
- `BE/app/Services/Partners/BasePartner.php`
- `BE/app/Console/Commands/CheckProxyStatus.php`
- 6 processors: MktProxy, HomeProxyRotating/Static, ProxyVn, UpProxy, ZingProxy

### 03/03/2026

#### 13.18 Fix token refresh logic — tránh logout bất ngờ

**Vấn đề:**
- Axios gặp 401 → signOut ngay, không thử refresh trước → user bị logout bất ngờ
- Error string mismatch: `auth.ts` set `'RefreshAccessTokenError'` nhưng client check `'TokenExpiredError'` → refresh failure không bao giờ được detect
- Không có buffer time → token hết hạn giữa chừng gây request fail
- `refetchInterval=15min` quá dài so với token TTL
- 2 file `SessionCleanup` orphaned (không mount ở đâu)

**Sửa:**
- `auth.ts`: đổi error string → `'TokenExpiredError'`, thêm buffer 60s trước khi hết hạn
- `axios.ts`: gặp 401 → gọi `_onRefresh()` (NextAuth update) → retry 1 lần → fail mới signOut. Dedup bằng `_isRefreshing` flag
- `useAxiosAuth.tsx`: wire `setOnRefresh()` dùng NextAuth `update()` để trigger server-side JWT refresh
- `layout.tsx`: giảm `refetchInterval` từ 15 phút → 4 phút
- Xóa `GlobalSessionCleanup.tsx` + `SessionCleanup.tsx` (orphaned)

**Files:**
- `FE/src/libs/auth.ts`
- `FE/src/libs/axios.ts`
- `FE/src/hocs/useAxiosAuth.tsx`
- `FE/src/app/[lang]/layout.tsx`
- `FE/src/components/GlobalSessionCleanup.tsx` (xóa)
- `FE/src/app/[lang]/(private)/(client)/components/SessionCleanup.tsx` (xóa)

### 04/03/2026

#### 13.19 FE: Giao diện Ticket hỗ trợ + Quản lý đơn thiếu proxy

**Mô tả:** Tạo giao diện FE cho hệ thống support ticket (user tạo ticket, xem trạng thái) và admin quản lý (resolve ticket, xem đơn thiếu proxy, retry/refund).

**Sửa:**
- Constants: `TICKET_STATUS`, `TICKET_STATUS_LABELS`, `TICKET_STATUS_COLORS`, `TICKET_TYPES`, `TICKET_TYPE_LABELS`
- 7 API hooks: `useMyTickets`, `useCreateTicket`, `useAdminTickets`, `usePartialOrders`, `useRetryPartial`, `useRefundPartial`, `useResolveTicket`
- User: trang "Hỗ trợ" — danh sách ticket (TanStack table), tạo ticket (Dialog + form), xem chi tiết (admin note, ai xử lý, khi nào)
- Admin: trang "Tickets hỗ trợ" — filters (status, type), resolve ticket (nhập note, đổi status)
- Admin: trang "Đơn thiếu proxy" — danh sách partial orders, retry mua bù, refund hoàn tiền
- Menu: thêm "Hỗ trợ" (user) + "Tickets hỗ trợ" + "Đơn thiếu proxy" (admin)

**Files:**
- `FE/src/constants/ticketStatus.ts` (mới)
- `FE/src/hooks/apis/useTickets.ts` (mới)
- `FE/src/views/Client/SupportTickets/TicketsPage.tsx` (mới)
- `FE/src/views/Client/SupportTickets/CreateTicketDialog.tsx` (mới)
- `FE/src/views/Client/SupportTickets/TicketDetailDialog.tsx` (mới)
- `FE/src/views/Client/Admin/SupportTickets/AdminTicketsPage.tsx` (mới)
- `FE/src/views/Client/Admin/SupportTickets/ResolveTicketDialog.tsx` (mới)
- `FE/src/views/Client/Admin/PartialOrders/PartialOrdersPage.tsx` (mới)
- `FE/src/app/[lang]/(private)/(client)/support-tickets/page.tsx` (mới)
- `FE/src/app/[lang]/(private)/(client)/admin/support-tickets/page.tsx` (mới)
- `FE/src/app/[lang]/(private)/(client)/admin/partial-orders/page.tsx` (mới)
- `FE/src/constants/index.ts` (sửa — export ticketStatus)
- `FE/src/components/layout/vertical/VerticalMenu.tsx` (sửa — thêm menu items)

#### 13.20 Fix dropdown đơn hàng trong CreateTicketDialog

**Vấn đề:** Dropdown chọn đơn hàng khi tạo ticket hiển thị quá ít thông tin, value type mismatch (number vs string) khiến không chọn được.

**Sửa:**
- Fix value type: dùng `String(order.id)` thống nhất
- Dropdown hiện chi tiết: order_code, số lượng, ngày mua, trạng thái (Chip màu)
- Thêm card chi tiết đơn hàng đã chọn: hiển thị thiếu bao nhiêu proxy, giá, thời hạn
- TicketDetailDialog + ResolveTicketDialog: thêm Chip trạng thái đơn, hiển thị proxy thiếu

**Files:**
- `FE/src/views/Client/SupportTickets/CreateTicketDialog.tsx`
- `FE/src/views/Client/SupportTickets/TicketDetailDialog.tsx`
- `FE/src/views/Client/Admin/SupportTickets/ResolveTicketDialog.tsx`

#### 13.21 Nâng cấp hệ thống Ticket — Phase 2 (Tracking + Telegram + Overdue)

**Vấn đề:** Thiếu tracking ai xử lý/giao cho ai, admin detail view bị hỏng (`open={false}`), không có thông báo Telegram khi tạo/resolve ticket, không cảnh báo ticket quá hạn.

**Sửa:**
- **BE:** Migration thêm 4 cột tracking (`assigned_to`, `processing_by`, `processing_at`, `overdue_notified_at`)
- **BE:** Model thêm 3 relationships (`resolvedByUser`, `assignedToUser`, `processingByUser`)
- **BE:** Controller: eager-load tracking relations, Telegram khi tạo/resolve, 2 endpoints mới (`updateStatus`, `assignTicket`), fix `refundPartialOrder` thiếu `resolved_by`
- **BE:** Command `ticket:check-overdue` — cảnh báo Telegram ticket >2h chưa xử lý, schedule 30 phút/lần
- **FE:** 2 hooks mới (`useUpdateTicketStatus`, `useAssignTicket`)
- **FE:** Fix admin detail view: dùng `TicketDetailDialog` thay `ResolveTicketDialog open={false}`
- **FE:** AdminTicketsPage: thêm cột "Phụ trách", nút "Nhận xử lý" cho ticket OPEN
- **FE:** TicketDetailDialog + ResolveTicketDialog: hiện tracking info (xử lý bởi, phụ trách, nhận xử lý)

**Files:**
- `BE/database/migrations/2026_03_04_000001_add_tracking_fields_to_support_tickets.php` (mới)
- `BE/app/Console/Commands/CheckTicketOverdue.php` (mới)
- `BE/app/Models/MySql/SupportTicket.php` (sửa)
- `BE/app/Http/Controllers/Api/SupportTicketController.php` (sửa)
- `BE/routes/api.php` (sửa)
- `BE/app/Console/Kernel.php` (sửa)
- `FE/src/hooks/apis/useTickets.ts` (sửa)
- `FE/src/views/Client/Admin/SupportTickets/AdminTicketsPage.tsx` (sửa)
- `FE/src/views/Client/SupportTickets/TicketDetailDialog.tsx` (sửa)
- `FE/src/views/Client/Admin/SupportTickets/ResolveTicketDialog.tsx` (sửa)

#### 13.22 Auto-track "Đã xem bởi ai" cho Ticket

**Vấn đề:** Cần tracking admin nào đã xem ticket, nhưng không thể bấm nút — phải tự động.

**Sửa:**
- **BE:** Migration thêm `viewed_by` + `viewed_at`, endpoint `POST /admin/support-tickets/{id}/view`
- **FE:** Khi admin mở TicketDetailDialog, sau 3 giây tự gọi API `markViewed` (useEffect + setTimeout)
- **FE:** AdminTicketsPage hiện cột "Đã xem" với tên admin

**Files:**
- `BE/database/migrations/2026_03_04_000002_add_viewed_fields_to_support_tickets.php` (mới)
- `BE/app/Models/MySql/SupportTicket.php` (sửa)
- `BE/app/Http/Controllers/Api/SupportTicketController.php` (sửa)
- `BE/routes/api.php` (sửa)
- `FE/src/hooks/apis/useTickets.ts` (sửa)
- `FE/src/views/Client/Admin/SupportTickets/AdminTicketsPage.tsx` (sửa)

#### 13.23 Fix toast không tự tắt

**Vấn đề:** Toast notification hiển thị nhưng không tự đóng sau 3 giây — thiếu CSS của react-toastify.

**Sửa:** Thêm `import 'react-toastify/dist/ReactToastify.css'` vào `LayoutProvider.tsx` và `landing-page/layout.tsx`.

**Files:**
- `FE/src/components/LayoutProvider.tsx` (sửa)
- `FE/src/app/[lang]/(landing-page)/layout.tsx` (sửa)

---

### 04/03/2026

#### 13.24 Thêm trạng thái "Đang mua bù" (status 9) + Fix mapping order status

**Vấn đề:**
- Admin bấm "Mua bù" → đơn chuyển status 1 (processing) giống đơn mới, không phân biệt được
- `retryPartialOrder()` set status=1 nhưng `PlaceOrder` chỉ chấp nhận status=0 → đơn kẹt ~10 phút
- FE `orderStatus.ts` mapping sai (status 3=FAILED, 4=CANCEL, 5=EXPIRED — không khớp BE)

**Sửa:**
- BE: Thêm `retry_processing_partial => 9` vào `Order::STATUS_KEY` và `STATUS_TEXT_MAP`
- BE: `retryPartialOrder()` dùng status 9 thay vì 1
- BE: `PlaceOrder.findPendingOrder()` chấp nhận status 0 + 9
- BE: `FetchPendingOrders` gom status 9 vào nhóm pending
- FE: Sửa toàn bộ `orderStatus.ts` cho đúng mapping BE (0-9)
- FE: Thêm `ORDER_STATUS_LABELS_ADMIN` — admin thấy "Đang mua bù", user thấy "Đang xử lý"
- FE: Admin views dùng `ORDER_STATUS_LABELS_ADMIN`, fix switch case icons

**Files:**
- `BE/app/Models/MySql/Order.php` (sửa)
- `BE/app/Http/Controllers/Api/SupportTicketController.php` (sửa)
- `BE/app/Console/Commands/PlaceOrder.php` (sửa)
- `BE/app/Console/Commands/FetchPendingOrders.php` (sửa)
- `FE/src/constants/orderStatus.ts` (sửa)
- `FE/src/views/Client/Admin/TransactionHistory/TableTransactionHistory.tsx` (sửa)
- `FE/src/views/Client/Admin/TransactionHistory/OrderDetailModal.tsx` (sửa)
- `FE/src/views/Client/Admin/TransactionHistory/LogModal.tsx` (sửa)
- `FE/src/views/Client/Admin/SupportTickets/ResolveTicketDialog.tsx` (sửa)

#### 13.25 Order Log — Hiển thị log xử lý thật từ MongoDB

**Vấn đề:** LogModal admin hiện demo data giả. Không có API endpoint query OrderLog (MongoDB). `retryPartialOrder`, `refundPartialOrder`, `FetchPendingOrders` không ghi log vào OrderLog.

**Sửa:**
- BE: Thêm `getOrderLogs()` endpoint `GET /admin/order-logs/{order_id}` query MongoDB
- BE: Thêm 3 ACTION constants vào OrderLog model (`admin_retry_partial`, `admin_refund_partial`, `auto_recovered`)
- BE: `retryPartialOrder` + `refundPartialOrder` ghi OrderLog::create sau khi update status
- BE: `FetchPendingOrders` ghi OrderLog khi auto-recover order stuck PROCESSING > 10 phút
- FE: Hook `useOrderLogs(orderId)` trong useTickets.ts
- FE: Rewrite `LogModal.tsx` — fetch data thật, hiện timeline với action labels, status transitions, duration_ms, http_status, response body (collapsible)

**Files:**
- `BE/app/Models/Mongo/OrderLog.php` (sửa)
- `BE/app/Http/Controllers/Api/SupportTicketController.php` (sửa)
- `BE/routes/api.php` (sửa)
- `BE/app/Console/Commands/FetchPendingOrders.php` (sửa)
- `FE/src/hooks/apis/useTickets.ts` (sửa)
- `FE/src/views/Client/Admin/TransactionHistory/LogModal.tsx` (sửa)
- `FE/src/views/Client/Admin/TransactionHistory/TableTransactionHistory.tsx` (sửa)

#### 13.26 Đổi format order_code thêm timestamp + user_id

**Vấn đề:** Format cũ `ORD-yymmdd-RANDOM6` thiếu thông tin thời gian chính xác và user.

**Sửa:** Đổi sang `ORD-yymmddHHiiss-{user_id}-RANDOM4`. Ví dụ: `ORD-260304143025-42-ABCD`.

**Files:**
- `BE/app/Models/MySql/Order.php` (sửa)

#### 13.27 Fix bugs: total_price, batch insert ApiKey, dual ApiKeys source

**#8 — Dual ApiKeys source (MktProxyRotatingProcessor):**
- Bỏ `ApiKey::where()` query riêng, dùng duy nhất `$order->apiKeys` — tránh mismatch index giữa 2 nguồn data

**#12 — total_price per ApiKey sai:**
- 8 file Partner lưu `total_price => $total` (tổng đơn hàng) thay vì giá per-unit → sửa thành `$pricePerUnit` (hoặc tương đương)

**#5 — N+1 ApiKey inserts:**
- 8 file Partner dùng loop `ApiKey::create()` → đổi sang `ApiKey::insert($records)` batch 1 query

**Files:**
- `BE/app/Services/Partners/OrderProcessors/MktProxyRotatingProcessor.php` (sửa)
- `BE/app/Services/Partners/MktProxy/MktProxyPartner.php` (sửa)
- `BE/app/Services/Partners/HomeProxy/HomeProxyPartner.php` (sửa)
- `BE/app/Services/Partners/HomeProxy/HomeProxyStaticPartner.php` (sửa)
- `BE/app/Services/Partners/ZingProxy/ZingProxyPartner.php` (sửa)
- `BE/app/Services/Partners/ProxyVn/ProxyVNPartner.php` (sửa)
- `BE/app/Services/Partners/ProxyVn/ProxyVNStaticPartner.php` (sửa)
- `BE/app/Services/Partners/Upproxy/UpproxyPartner.php` (sửa)
- `BE/app/Services/Partners/Upproxy/UpproxyStaticPartner.php` (sửa)

#### 13.28 Fix: enqueue lock TTL, ZingProxy transaction, delivered_quantity default

**#5 — Enqueue lock TTL 90s → 600s:**
- Khớp với processing lock (600s), tránh FetchPendingOrders push trùng order đang xử lý

**#7 — ZingProxy tách API call ra ngoài transaction:**
- Trước: API call trong `DB::transaction` → lock DB khi API chậm
- Sau: Phase 1 gọi API → Phase 2 `DB::transaction` chỉ update DB (giống MktProxy pattern)

**#12 — Default delivered_quantity = quantity:**
- Order.boot: tự set `delivered_quantity = quantity` khi tạo mới
- Migration backfill: set `delivered_quantity = quantity` cho records NULL cũ

**Files:**
- `BE/app/Helpers/OrderHelper.php` (sửa)
- `BE/app/Console/Commands/FetchPendingOrders.php` (sửa)
- `BE/app/Services/Partners/OrderProcessors/ZingProxyRotatingProcessor.php` (sửa)
- `BE/app/Models/MySql/Order.php` (sửa)
- `BE/database/migrations/2026_03_04_000001_set_delivered_quantity_default.php` (mới)

#### 13.29 Document: proxys vs api_key convention + failOrderWithRefund vs handleProcessorFailure

**#11 — Ghi chú `proxys` vs `api_key`:**
- Thêm comment vào 6 processors giải thích tại sao check `proxys` hoặc `api_key` khi retry partial
- Thêm section trong DEVELOPER-GUIDE giải thích convention, bảng so sánh, hướng dẫn khi thêm partner mới

**#6 — Ghi chú `failOrderWithRefund` vs `handleProcessorFailure`:**
- Thêm section trong DEVELOPER-GUIDE giải thích caller context khác nhau và flow chi tiết

**Files:**
- `BE/app/Services/Partners/OrderProcessors/ProxyVnRotatingProcessor.php` (comment)
- `BE/app/Services/Partners/OrderProcessors/HomeProxyRotatingProcessor.php` (comment)
- `BE/app/Services/Partners/OrderProcessors/HomeProxyStaticProcessor.php` (comment)
- `BE/app/Services/Partners/OrderProcessors/ZingProxyRotatingProcessor.php` (comment)
- `BE/app/Services/Partners/OrderProcessors/MktProxyRotatingProcessor.php` (comment)
- `BE/app/Services/Partners/OrderProcessors/UpProxyStaticProcessor.php` (comment)
- `FE/DEVELOPER-GUIDE.md` (thêm 2 sections trong phần 11)

#### 13.30 Fix đối soát tài chính + Báo cáo đơn hàng theo trạng thái

**Vấn đề:**
- `testTotals()` chỉ query `NAPTIEN` + `BUY` → bỏ qua `NAPTIEN_PAY2S`, `NAPTIEN_MANUAL`, `RUT_HOA_HONG_AFFILIATE`, v3/v4 types
- `scanDeposits()` chỉ scan `NAPTIEN` → deposit mới từ Pay2S/Manual không vào report
- Không có báo cáo chi tiết theo 10 trạng thái đơn hàng

**Sửa — Phần A (Đối soát):**
- `testTotals()`: query tất cả deposit types, tách BUY v6 (dương) vs v3/v4 (âm), thêm affiliate
- `scanDeposits()`: `whereIn` 3 deposit types thay vì 1
- Công thức mới: `deposits + affiliate - purchases + refunds = balance`

**Sửa — Phần B (Report đơn hàng):**
- Migration `report_order_status`: aggregate theo (date, partner_id, status)
- Command `report:order-status`: chạy daily 00:15, hỗ trợ backfill `--from` / `--to`
- Controller `OrderReportController`: 2 API (summary + detail)

**Sửa — Phần C (FE Dashboard):**
- Component `OrderStatusReport`: PieChart + BarChart + KPI + Table paginated
- Filter: date range + partner + status (click pie slice)
- Hook `useOrderReport` + proxy routes

**Files:**
- `BE/app/Http/Controllers/Api/DashboardController.php` (fix testTotals)
- `BE/app/Services/StatisticsService.php` (fix scanDeposits)
- `BE/database/migrations/2026_03_04_000003_create_report_order_status_table.php` (mới)
- `BE/app/Models/MySql/ReportOrderStatus.php` (mới)
- `BE/app/Console/Commands/ReportOrderStatus.php` (mới)
- `BE/app/Console/Kernel.php` (schedule 00:15)
- `BE/app/Http/Controllers/Api/OrderReportController.php` (mới)
- `BE/routes/api.php` (thêm 2 routes)
- `FE/src/hooks/apis/useOrderReport.ts` (mới)
- `FE/src/app/api/admin/order-report/summary/route.ts` (mới)
- `FE/src/app/api/admin/order-report/detail/route.ts` (mới)
- `FE/src/views/Client/Admin/Dashboard/OrderStatusReport.tsx` (mới)
- `FE/src/app/[lang]/(private)/(client)/admin/dashboard/page.tsx` (thêm component)

### 05/03/2026

#### 13.31 Gộp deposit types: NAPTIEN + NAPTIEN_PAY2S → NAPTIEN_AUTO

**Vấn đề:**
- 3 type nạp tiền riêng biệt (NAPTIEN, NAPTIEN_PAY2S, NAPTIEN_MANUAL) gây phức tạp khi query
- Phương thức nạp (bank polling, pay2s) là chi tiết implementation, không cần type riêng

**Sửa:**
- Gộp thành 2 type duy nhất: `NAPTIEN_AUTO` (tự động) + `NAPTIEN_MANUAL` (admin cộng tay)
- Phương thức cụ thể ghi trong `datas.deposit_type` (auto, pay2s, manual)
- Thêm constant `Dongtien::DEPOSIT_TYPES` — dùng cho `whereIn` queries toàn codebase
- Migration update data cũ: `NAPTIEN` + `NAPTIEN_PAY2S` → `NAPTIEN_AUTO`

**Files:**
- `BE/app/Models/MySql/Dongtien.php` (constants + getNoiDung)
- `BE/app/Services/DepositService.php` (type mapping)
- `BE/app/Services/NapTien.php` (type)
- `BE/app/Services/StatisticsService.php` (scanDeposits)
- `BE/app/Http/Controllers/Api/DashboardController.php` (testTotals)
- `BE/app/Http/Controllers/Api/DepositController.php` (raw SQL + queries)
- `BE/app/Http/Controllers/Api/TransactionHistoryController.php` (filter)
- `BE/app/Http/Controllers/Admin/HomeController.php` (dashboard)
- `BE/app/Http/Controllers/Admin/UsersController.php` (lịch sử)
- `BE/app/Http/Controllers/AffiliateController.php` (affiliate)
- `BE/app/Console/Commands/RealtimeStatistics.php` (scan deposits)
- `BE/app/Console/Commands/OrderStatistics.php` (user deposit query)
- `BE/database/migrations/2026_03_05_000001_migrate_deposit_types_to_naptien_auto.php` (mới)

#### 13.32 Thêm order_type (BUY/RENEWAL) + Tạo Order cho gia hạn

**Vấn đề:**
- Gia hạn chỉ update `ApiKey.expired_at` + tạo Dongtien (order_id=NULL), không tạo Order
- Báo cáo thiếu doanh thu gia hạn, không phân biệt được mua mới vs gia hạn

**Sửa:**
- Thêm `order_type` (TINYINT: 0=BUY, 1=RENEWAL) + `parent_order_id` vào bảng `orders`
- Order code prefix: `ORD-` (mua mới) vs `RNW-` (gia hạn)
- Tạo helper `createRenewalOrder()` — dùng chung cho 3 methods gia hạn (V3, V4, V6)
- Mỗi lần gia hạn → tạo Order RENEWAL riêng, link `parent_order_id` về đơn gốc
- `NapTien::ThemDongTien` nhận thêm `$order_id` → Dongtien link tới order
- `report_order_status` thêm `order_type` dimension → aggregate tách bạch BUY/RENEWAL
- Command `report:order-status` đổi sang delete+insert (thay vì updateOrCreate) — tránh stale data
- `OrderReportController` thêm filter `order_type` cho summary + detail

**Files:**
- `BE/database/migrations/2026_03_05_000002_add_order_type_to_orders.php` (mới)
- `BE/database/migrations/2026_03_05_000003_add_order_type_to_report_order_status.php` (mới)
- `BE/app/Models/MySql/Order.php` (constants + fillable + boot prefix + relationships)
- `BE/app/Models/MySql/ReportOrderStatus.php` (fillable + casts)
- `BE/app/Http/Controllers/ProxyController.php` (createRenewalOrder helper + refactor 3 methods)
- `BE/app/Services/NapTien.php` (ThemDongTien thêm order_id param)
- `BE/app/Console/Commands/ReportOrderStatus.php` (order_type groupBy + delete+insert)
- `BE/app/Http/Controllers/Api/OrderReportController.php` (filter order_type + detail output)

#### 13.33 Fix scan logic báo cáo — terminal states + order snapshot

**Vấn đề:**
- Scan chỉ bắt `expired` (4) và `failed` (5), bỏ sót status 6 (partial_refunded), 8 (refunded_all)
- Scan reset khi status thay đổi → double-count revenue
- Revenue chỉ hiện khi order expired (trễ 30 ngày)
- Order counts trong report_order không phản ánh trạng thái hiện tại

**Sửa:**
- Bỏ scan reset trong `Order::boot()` — scan=1 là vĩnh viễn
- Thêm `Order::TERMINAL_STATUSES = [4, 6, 8]`
- Revenue scan: chỉ terminal states (expired, partial_refunded, refunded_all)
- Bỏ failed scan (admin xử lý → chuyển sang terminal state)
- `report_order`: chuyển sang snapshot (delete+insert) cho 14 ngày gần nhất mỗi lần chạy
- successful_orders = status IN (2,3,4,6) — đơn đã deliver proxy

**Files:**
- `BE/app/Models/MySql/Order.php` (bỏ scan reset, thêm TERMINAL_STATUSES)
- `BE/app/Console/Commands/RealtimeStatistics.php` (refactor sections 2-5)

### 06/03/2026

#### 13.34 Fix typo total_refunts → total_refunds + cleanup ReportOrder model

- **Vấn đề**: Column `total_refunts` trong bảng `report_transaction` là typo (đúng: `total_refunds`). ReportOrder model có `$casts` sai column (`date` thay vì `date_at`) và dead code scopes.
- **Sửa**:
  - Migration rename column `total_refunts` → `total_refunds`
  - Update tất cả references trong 5 file BE + 1 file FE
  - Fix `$casts['date']` → `$casts['date_at']` trong ReportOrder
  - Xóa dead code: 3 scopes + 2 static methods dùng sai column
- **Files**:
  - `BE/database/migrations/2026_03_06_000001_rename_total_refunts_to_total_refunds_in_report_transaction.php` (mới)
  - `BE/app/Models/MySql/ReportTransaction.php`
  - `BE/app/Models/MySql/ReportOrder.php`
  - `BE/app/Console/Commands/RealtimeStatistics.php`
  - `BE/app/Services/StatisticsService.php`
  - `BE/app/Http/Controllers/Api/DashboardController.php`
  - `FE/src/views/Client/Admin/Dashboard/DailyStats.tsx`

#### 13.35 Fix migration tương thích proxy_api + thêm refunded_amount

- **Vấn đề**: Migration `change_orders_status_to_tinyint` không xử lý `full_completed` (status=7 trên proxy_api). Khi chạy trên production, records status=7 sẽ bị hiểu nhầm thành `waiting_refund`. Order model thiếu `refunded_amount` (proxy_api có).
- **Sửa**:
  - Fix migration cũ: thêm convert status=7 → 8 + string `full_completed` → 8
  - Tạo migration safety net: convert status=7 → 8 (cho trường hợp migration cũ đã chạy)
  - Thêm `refunded_amount` + `final_amount` vào Order (fillable + migration + auto-calculate)
  - `final_amount = total_amount - refunded_amount` — auto-calculate trong boot `saving` event
  - Cập nhật STATUS_TEXT_MAP comments — ghi rõ backward compat với proxy_api
- **Files**:
  - `BE/database/migrations/2026_03_03_000000_change_orders_status_to_tinyint.php` (sửa)
  - `BE/database/migrations/2026_03_06_000002_convert_full_completed_status.php` (mới)
  - `BE/database/migrations/2026_03_06_000003_add_refunded_amount_to_orders.php` (mới)
  - `BE/database/migrations/2026_03_06_000004_add_final_amount_to_orders.php` (mới)
  - `BE/app/Models/MySql/Order.php` (refunded_amount, final_amount, auto-calculate, comments)

#### 13.36 Redesign Admin Financial Dashboard

- **Vấn đề**: Dashboard cũ query từ bảng aggregated (report_transaction, report_order) → số liệu không chính xác. Không có đối soát (testTotals có nhưng không hiện). Layout 2 cột khó đọc.
- **Sửa**:
  - **BE**: Thêm `financialReport()` vào DashboardController — query trực tiếp source tables (dongtien, orders, users). Tái sử dụng logic đối soát từ `testTotals()`. Hỗ trợ filter date range (start/end).
  - **BE**: Route `GET /admin/financial-report?start=dd-mm-yyyy&end=dd-mm-yyyy`
  - **FE**: Hook `useFinancialReport` với typed response
  - **FE**: 4 components mới: `DateRangeFilter` (preset buttons + date picker), `ReconciliationHero` (hero section xanh/đỏ theo kết quả đối soát), `RevenueProfitCards` (4 KPI cards), `OrdersDepositsRow` (2 cột chi tiết đơn hàng + nạp tiền)
  - **FE**: Rewrite `page.tsx` — single column layout: Filter → Đối soát → KPI → Chi tiết → OrderStatusReport
  - API trả 4 sections: `reconciliation` (đối soát), `revenue` (doanh thu/lợi nhuận), `deposits` (nạp tiền), `orders` (đơn hàng)
- **Files**:
  - `BE/app/Http/Controllers/Api/DashboardController.php` (thêm financialReport)
  - `BE/routes/api.php` (thêm route)
  - `FE/src/hooks/apis/useFinancialReport.ts` (mới)
  - `FE/src/views/Client/Admin/Dashboard/DateRangeFilter.tsx` (mới)
  - `FE/src/views/Client/Admin/Dashboard/ReconciliationHero.tsx` (mới)
  - `FE/src/views/Client/Admin/Dashboard/RevenueProfitCards.tsx` (mới)
  - `FE/src/views/Client/Admin/Dashboard/OrdersDepositsRow.tsx` (mới)
  - `FE/src/app/[lang]/(private)/(client)/admin/dashboard/page.tsx` (rewrite)

#### 13.37 Dashboard v2: ProfitHero + Daily Trend Charts + TB/ngày

- **Vấn đề**: Dashboard v1 (12.36) đặt Đối soát ở trên cùng (quá kỹ thuật), thiếu biểu đồ xu hướng, thiếu TB/ngày — finance manager không trả lời được "đang lãi hay lỗ?", "doanh thu đi lên hay xuống?", "mỗi ngày bao nhiêu bill nạp?".
- **Sửa**:
  - **BE**: Thêm `daily_trend` (30 ngày gần nhất, group by date từ orders + dongtien) + `period_days` vào response `financialReport()`
  - **FE**: `ProfitHero` — hero section xanh/đỏ theo lãi/lỗ, hiện lợi nhuận + margin + TB/ngày + breakdown
  - **FE**: `TrendCharts` — 2 biểu đồ: (1) Doanh thu & Lợi nhuận (AreaChart), (2) Nạp tiền hàng ngày (Bar = tiền, Line = số bill)
  - **FE**: `ReconciliationHero` → đơn giản thành card nhỏ ở dưới cùng (KHỚP/CHÊNH LỆCH)
  - **FE**: `RevenueProfitCards` + `OrdersDepositsRow` thêm TB/ngày (tính từ period_days)
  - **FE**: Mock data (`USE_MOCK = true`) với số liệu realistic cho development
  - **Layout mới**: Filter → ProfitHero → TrendCharts → KPI Cards → Chi tiết → Đối soát → OrderStatusReport
- **Files**:
  - `BE/app/Http/Controllers/Api/DashboardController.php` (thêm daily_trend + period_days)
  - `FE/src/hooks/apis/useFinancialReport.ts` (types + mock data)
  - `FE/src/views/Client/Admin/Dashboard/ProfitHero.tsx` (mới)
  - `FE/src/views/Client/Admin/Dashboard/TrendCharts.tsx` (mới)
  - `FE/src/views/Client/Admin/Dashboard/ReconciliationHero.tsx` (simplify → card nhỏ)
  - `FE/src/views/Client/Admin/Dashboard/RevenueProfitCards.tsx` (thêm TB/ngày)
  - `FE/src/views/Client/Admin/Dashboard/OrdersDepositsRow.tsx` (thêm TB/ngày)
  - `FE/src/app/[lang]/(private)/(client)/admin/dashboard/page.tsx` (restructure layout)

#### 13.38 Dashboard v3: Chỉ số chiến lược + OrderStatusReport fix

- **Vấn đề**: Thiếu chỉ số chiến lược (AOV, tỉ lệ gia hạn/thất bại/hoàn tiền). OrderStatusReport có filter ngày riêng không sync với dashboard, KPI row trùng lặp, legend tiếng Anh.
- **Sửa**:
  - **FE**: `OrdersDepositsRow` thêm cột 3 "Chỉ Số Chiến Lược": AOV, tỉ lệ gia hạn, thất bại, hoàn tiền, chi tiêu (có color threshold)
  - **FE**: `OrderStatusReport` — bỏ KPI row trùng, Việt hóa bar chart legend, sync filter ngày từ parent dashboard, bỏ date picker riêng
  - **FE**: `page.tsx` truyền `filterStart`/`filterEnd` xuống OrderStatusReport
- **Files**:
  - `FE/src/views/Client/Admin/Dashboard/OrdersDepositsRow.tsx` (thêm cột chiến lược)
  - `FE/src/views/Client/Admin/Dashboard/OrderStatusReport.tsx` (bỏ KPI trùng, Việt hóa, sync filter)
  - `FE/src/app/[lang]/(private)/(client)/admin/dashboard/page.tsx` (pass filter props)

### 07/03/2026

#### 13.39 Fix Data Integrity — Refund + Cost + Affiliate Commission

- **Vấn đề**:
  - `order.refunded_amount` **không bao giờ được cập nhật** khi tạo Dongtien REFUND → `final_amount` luôn = `total_amount` (sai)
  - Không chặn duplicate refund → admin bấm 2 lần = user nhận tiền 2 lần
  - Refund flow không dùng DB transaction → race condition trên số dư user
  - Renewal order có `total_cost = 0, cost_price = 0` → báo cáo thiếu chi phí
  - `total_cost_final` (chi phí thực tế) chưa được tính khi giao proxy
  - Affiliate commission không tính vào chi phí khi order expired
  - Dongtien dùng `'REFUND'` string trực tiếp, không có constant phân biệt partial/full
- **Sửa**:
  - **Migration**: thêm `total_cost_final` + `affiliate_commission` vào bảng `orders`
  - **Dongtien model**: thêm `TYPE_REFUND_PARTIAL`, `TYPE_REFUND_FULL`, `REFUND_TYPES` array (backward compat: query cả 3 type `REFUND`, `REFUND_PARTIAL`, `REFUND_FULL`)
  - **SupportTicketController.refundPartialOrder()**: DB::beginTransaction + User::lockForUpdate + duplicate refund check + update `refunded_amount` + `total_cost_final` + type = `REFUND_PARTIAL`
  - **TransactionHistoryController.cancelOrder()**: tương tự + type = `REFUND_FULL` + status đổi từ `waiting_refund`(7) → `refunded_all`(8) + bỏ dead code checks
  - **BasePartner**: `markOrderSuccess()` + `finalizeOrder()` set `total_cost_final = cost_price × delivered_quantity`
  - **ProxyController.createRenewalOrder()**: lấy cost từ ServiceType `price_by_duration` (ưu tiên) hoặc `cost_price` (fallback)
  - **CheckProxyStatus**: affiliate_commission sẽ được tính trong command báo cáo (Phase 2), không tính ở đây
  - **BackfillOrderData command**: sync data cũ (total_cost_final, refunded_amount từ dongtien, affiliate_commission cho expired orders). Hỗ trợ `--dry-run`
  - **ApiKey + ApiKey_v4**: chuyển status từ VARCHAR → TINYINT (ACTIVE=0, INACTIVE=1, EXPIRED=2). Override `toArray()` map int→string cho API output (backward compat)
  - **Migration**: convert data in-place bằng raw SQL, rồi ALTER COLUMN type
  - **FE**: sửa typo `EXPRIRED` → `EXPIRED` ở 5 file (OrderProxy, StaticProxy, RotatingProxy, ProxyDetailModal, OrderDetailModal)
  - **ProxyController**: sửa `FIELD(status, ...)` dùng int thay vì string, sửa type hint `int $statusConst`
- **Files**:
  - `BE/database/migrations/2026_03_07_000001_add_cost_final_and_affiliate_to_orders.php` (mới)
  - `BE/database/migrations/2026_03_07_000002_convert_api_keys_status_to_tinyint.php` (mới)
  - `BE/app/Models/MySql/Dongtien.php` (thêm REFUND constants)
  - `BE/app/Models/MySql/Order.php` (thêm fillable + comments)
  - `BE/app/Models/MySql/ApiKey.php` (int constants + STATUS_TEXT_MAP + toArray)
  - `BE/app/Models/MySql/ApiKey_v4.php` (int constants + STATUS_TEXT_MAP + toArray)
  - `BE/app/Http/Controllers/Api/SupportTicketController.php` (rewrite refundPartialOrder)
  - `BE/app/Http/Controllers/Api/TransactionHistoryController.php` (rewrite cancelOrder)
  - `BE/app/Services/Partners/BasePartner.php` (set total_cost_final)
  - `BE/app/Http/Controllers/ProxyController.php` (renewal cost + FIELD int + type hint)
  - `BE/app/Console/Commands/CheckProxyStatus.php` (bỏ affiliate calc)
  - `BE/app/Console/Commands/BackfillOrderData.php` (mới)
  - `FE/src/views/Client/OrderRotatingProxy/OrderRotatingProxyPage.tsx` (EXPRIRED→EXPIRED)
  - `FE/src/views/Client/OrderProxy/OrderProxyPage.tsx` (EXPRIRED→EXPIRED)
  - `FE/src/views/Client/StaticProxy/OrderProxyPage.tsx` (EXPRIRED→EXPIRED)
  - `FE/src/views/Client/OrderRotatingProxy/ProxyDetailModal.tsx` (EXPRIRED→EXPIRED)
  - `FE/src/views/Client/Admin/TransactionHistory/OrderDetailModal.tsx` (EXPRIRED→EXPIRED)

---

#### 13.40 Report Command — report:daily (đơn hàng + dòng tiền)

- **Vấn đề**: 2 command báo cáo riêng rẽ, thiếu data `total_cost_final`, `refunded_amount`, `affiliate_commission`. Dongtien không có cơ chế scan → không báo cáo được dòng tiền thanh toán.
- **Sửa**:
  - **Command `report:daily`** (hourly), 3 phần:
    - **Đơn hàng terminal** (4,6,8): scan=0 → tính affiliate → **cộng dồn N+M** → scan=1
    - **Đơn hàng non-terminal** (còn lại): query lại tổng hiện tại → **thay thế N=M** (không đánh scan — orders chưa kết thúc)
    - **Dòng tiền**: scan=0 từ dongtien → **cộng dồn N+M** → scan=1 (trong DB transaction)
  - **Dòng tiền normalized**: mỗi row = `date_at × type × user_id` (NAPTIEN_AUTO, THANHTOAN, REFUND_PARTIAL, ...)
  - **Migration 000003**: thêm `total_cost_final`, `total_refunded`, `total_affiliate_commission` vào `report_order_status`
  - **Migration 000004**: tạo `report_deposits` normalized (`date_at × type × user_id × total_amount × count`)
  - **Migration 000005**: thêm `scan` vào dongtien + bỏ data cũ (mark scan=1, truncate reports)
  - **Dongtien model**: thêm `PAYMENT_TYPES` constant
  - **Bỏ backfill** (`--from/--to`): data cũ không dùng, tính từ đầu sau deploy
- **Files**:
  - `BE/app/Console/Commands/ReportDaily.php` (mới)
  - `BE/app/Models/MySql/ReportDeposit.php` (mới)
  - `BE/app/Models/MySql/Dongtien.php` (thêm PAYMENT_TYPES)
  - `BE/app/Models/MySql/ReportOrderStatus.php` (thêm fillable + casts)
  - `BE/app/Models/MySql/Order.php` (sửa comment scan)
  - `BE/database/migrations/2026_03_07_000003_add_cost_columns_to_report_order_status.php` (mới)
  - `BE/database/migrations/2026_03_07_000004_create_report_daily_table.php` (mới — `report_deposits`)
  - `BE/database/migrations/2026_03_07_000005_add_scan_to_dongtien_and_reset_reports.php` (mới)
  - `BE/app/Console/Kernel.php` (schedule update)

#### 13.41 Phase 3 — Dashboard tài chính từ bảng report

- **Vấn đề**: `financialReport()` query trực tiếp 20+ queries từ `orders` + `dongtien`. Không phân biệt doanh thu xác nhận vs dự kiến, dùng chi phí dự kiến thay vì thực tế, thiếu hoa hồng affiliate.
- **Sửa**:
  - **BE `financialReport()`**: Chuyển sang query `report_order_status` + `report_deposits` (pre-aggregated)
    - Revenue: `confirmed` (terminal) vs `expected` (in_use), `cost_actual`, `affiliate_cost`
    - Orders: `by_status[]` array thay vì hardcode `active/completed/failed/refunded`
    - Deposits: đầy đủ 5 loại (auto, manual, payment, refund, affiliate)
    - Mới: `partner_breakdown[]` — hiệu suất theo partner
    - Đối soát (`reconciliation`): vẫn query direct tables (real-time)
  - **FE types**: `FinancialReportData` cập nhật revenue/deposits/orders + thêm `OrderStatusItem`, `PartnerBreakdownItem`
  - **ProfitHero**: hiện "Doanh thu xác nhận" + pipeline (expected), breakdown 4 ô (XN, Chi phí TT, Hoàn, Hoa hồng AF)
  - **RevenueProfitCards**: 4 KPI cards — Doanh thu XN, Chi phí TT, Lợi nhuận (margin%), Tổng nạp
  - **OrdersDepositsRow**: Đơn hàng render từ `by_status[]` dynamic, Dòng tiền hiện đủ 5 loại
  - **PartnerBreakdown** (mới): bảng partner_name, đơn hàng, doanh thu, chi phí, lợi nhuận, margin%
  - `USE_MOCK = false` — tắt mock data
  - **Performance**: Gộp ~32 queries → ~8 queries (conditional aggregation)
  - **Lazy-load reconciliation**: Tách đối soát ra endpoint `/admin/reconciliation` + hook `useReconciliation` riêng — dashboard chính render ngay, đối soát load background
  - **Đối soát dùng report_deposits**: `buildReconciliation()` query `report_deposits` (conditional aggregation) thay `dongtien` trực tiếp. Chỉ duy nhất `users.sodu` (số dư live) là query source table.
  - **Command `report:backfill`**: Populate 2 bảng report từ lịch sử (chạy 1 lần sau deploy). Truncate → aggregate orders → aggregate dongtien → mark scan=1.
  - **Index**: Composite index `dongtien(created_at, type, user_id)`
- **Files**:
  - `BE/app/Http/Controllers/Api/DashboardController.php` (rewrite financialReport + reconciliation endpoint + buildReconciliation dùng report_deposits)
  - `BE/app/Console/Commands/ReportBackfill.php` (mới — `php artisan report:backfill`)
  - `BE/app/Console/Kernel.php` (đăng ký ReportBackfill)
  - `BE/routes/api.php` (thêm route `/admin/reconciliation`)
  - `BE/database/migrations/2026_03_07_000006_add_created_at_index_to_dongtien.php` (mới)
  - `FE/src/hooks/apis/useFinancialReport.ts` (types + useReconciliation hook)
  - `FE/src/views/Client/Admin/Dashboard/ProfitHero.tsx`
  - `FE/src/views/Client/Admin/Dashboard/RevenueProfitCards.tsx`
  - `FE/src/views/Client/Admin/Dashboard/OrdersDepositsRow.tsx` (bỏ reconciliation dep)
  - `FE/src/views/Client/Admin/Dashboard/ReconciliationHero.tsx` (self-loading với useReconciliation)
  - `FE/src/views/Client/Admin/Dashboard/PartnerBreakdown.tsx` (mới)
  - `FE/src/app/[lang]/(private)/(client)/admin/dashboard/page.tsx`

#### 13.42 Dashboard instant render — placeholderData + mock data

- **Vấn đề**: Dashboard chờ API >5s rồi mới render. Nếu report tables trống → "Không có dữ liệu". UX tệ.
- **Sửa**:
  - **Mock data**: Dữ liệu mô phỏng 30 ngày kinh doanh thực tế — 986 đơn, 5 partner, 10 trạng thái, xu hướng tăng nhẹ, margin 39.6%, đối soát chênh 150K. Số liệu nhất quán nội bộ (profit = confirmed - refunded - cost - affiliate).
  - **`placeholderData`**: TanStack Query render mock ngay 0ms, API data thay thế seamlessly khi sẵn sàng.
  - **Bỏ skeleton/empty**: Dashboard luôn render (mock fallback), không còn "Không có dữ liệu".
  - **Loading bar**: Thanh 0.5px gradient animate-pulse ở top khi đang fetch.
  - **ReconciliationHero**: Dùng mock fallback thay skeleton "Đang tải đối soát...".
  - Export `MOCK_FINANCIAL` + `MOCK_RECONCILIATION` cho component fallback.
- **Files**:
  - `FE/src/hooks/apis/useFinancialReport.ts` (mock data + placeholderData + export)
  - `FE/src/app/[lang]/(private)/(client)/admin/dashboard/page.tsx` (bỏ skeleton, fallback mock)
  - `FE/src/views/Client/Admin/Dashboard/ReconciliationHero.tsx` (mock fallback)

#### 13.43 Fix UX: date filter feedback + OrderStatusReport mock data

- **Vấn đề**:
  1. Chọn thời gian (1 ngày, 7 ngày...) không thấy phản hồi giao diện — mock data không thay đổi, loading bar quá nhỏ
  2. "Chi Tiết Đơn Hàng Theo Trạng Thái" ở cuối load nhưng không có data (report tables trống)
- **Sửa**:
  - **Date filter feedback**: Khi `isFetching`, toàn bộ nội dung dashboard dim `opacity-50` + `pointer-events-none` → user thấy rõ đang cập nhật. DateRangeFilter giữ nguyên sáng (không bị dim)
  - **OrderStatusReport mock**: Thêm `placeholderData` cho `useOrderReportSummary` (pie chart + bar chart 7 ngày + status breakdown) và `useOrderReportDetail` (15 mock orders với tên, dịch vụ, trạng thái thực tế)
- **Files**:
  - `FE/src/app/[lang]/(private)/(client)/admin/dashboard/page.tsx` (content dim khi fetching)
  - `FE/src/hooks/apis/useOrderReport.ts` (mock data + placeholderData)

#### 13.44 Fix OrderStatusReport biến mất khi API trả rỗng

- **Vấn đề**: Section "Chi Tiết Đơn Hàng" hiện mock data rồi biến mất (mất luôn) — `placeholderData` bị thay thế khi API trả rỗng/null, điều kiện `summary ? <> : null` render nothing.
- **Sửa**:
  - Fallback mock: `summary = summaryRaw ?? MOCK_SUMMARY`, `detail = detailRaw ?? MOCK_DETAIL` — luôn có data
  - Bỏ `summaryLoading ? <CircularProgress> : summary ? ... : null` — luôn render
  - Dùng `opacity-50` khi `summaryFetching || detailFetching` thay vì spinner
  - Export `MOCK_SUMMARY` + `MOCK_DETAIL` từ hook
- **Files**:
  - `FE/src/hooks/apis/useOrderReport.ts` (export mock constants)
  - `FE/src/views/Client/Admin/Dashboard/OrderStatusReport.tsx` (fallback + bỏ loading skeleton)

#### 13.45 Chuẩn hóa spacing + thêm expected profit & net cash flow

- **Vấn đề**: Spacing không đồng nhất (mỗi component tự quản `mb-4`). Thiếu lợi nhuận dự kiến từ pipeline và dòng tiền ròng cho quản lý tài chính.
- **Sửa**:
  - **Spacing**: Wrapper dùng `space-y-4`, bỏ `mb-4`/`mt-6` khỏi tất cả component → gap đồng nhất 16px
  - **Lợi nhuận dự kiến**: ProfitHero hiện "lãi dự kiến +X" từ pipeline (= expected × margin%). Breakdown thêm ô "Pipeline" màu vàng. Góc phải thêm box "Lợi nhuận dự kiến"
  - **Dòng tiền ròng**: Card Dòng Tiền thêm tổng kết `Net = Nạp - Thanh toán - Rút AF`, hiện xanh (dương) hoặc đỏ (âm)
- **Files**:
  - `FE/src/app/[lang]/(private)/(client)/admin/dashboard/page.tsx` (space-y-4 wrapper)
  - `FE/src/views/Client/Admin/Dashboard/DateRangeFilter.tsx` (bỏ mb-4)
  - `FE/src/views/Client/Admin/Dashboard/ProfitHero.tsx` (expected profit + pipeline box)
  - `FE/src/views/Client/Admin/Dashboard/TrendCharts.tsx` (bỏ mb-4)
  - `FE/src/views/Client/Admin/Dashboard/RevenueProfitCards.tsx` (bỏ mb-4)
  - `FE/src/views/Client/Admin/Dashboard/OrdersDepositsRow.tsx` (net cash flow + bỏ mb-4)
  - `FE/src/views/Client/Admin/Dashboard/PartnerBreakdown.tsx` (bỏ mb-4)
  - `FE/src/views/Client/Admin/Dashboard/ReconciliationHero.tsx` (bỏ mb-4)
  - `FE/src/views/Client/Admin/Dashboard/OrderStatusReport.tsx` (bỏ mt-6)

#### 13.46 Fix migrations — safety checks + duplicate prevention

- **Vấn đề**: `php artisan migrate` lỗi "Duplicate key name 'orders_order_code_unique'" và nhiều migration thiếu `Schema::hasColumn()` → fail nếu chạy lại.
- **Sửa**:
  - **order_code unique**: Thêm check index tồn tại trước khi tạo
  - **Duplicate timestamp**: Đổi `2026_03_04_000001_set_delivered_quantity_default` → `000004`
  - **Duplicate scan dongtien**: Thêm `hasColumn('dongtien', 'scan')` check
  - **11 migrations**: Thêm `Schema::hasColumn()` / index check cho tất cả migration add column/index
- **Files** (BE migrations):
  - `2026_03_04_000000_add_unique_index_to_order_code.php` (check index exists)
  - `2026_03_04_000001_set_delivered_quantity_default.php` → renamed `000004`
  - `2026_03_07_000005_add_scan_to_dongtien_and_reset_reports.php` (hasColumn check)
  - `2026_03_07_000006_add_created_at_index_to_dongtien.php` (check index exists)
  - `2026_02_09_000000_add_is_payment_affiliate_to_orders_table.php` (hasColumn)
  - `2026_02_10_152221_add_is_affiliate_paid_to_orders_table.php` (hasColumn)
  - `2026_03_05_000002_add_order_type_to_orders.php` (hasColumn)
  - `2026_03_05_000003_add_order_type_to_report_order_status.php` (hasColumn + index check)
  - `2026_03_06_000004_add_final_amount_to_orders.php` (hasColumn)
  - `2026_03_07_000001_add_cost_final_and_affiliate_to_orders.php` (hasColumn × 2)
  - `2026_03_07_000003_add_cost_columns_to_report_order_status.php` (hasColumn)

#### 13.47 Fix TrendCharts biến mất + client-side pagination cho OrderStatusReport

- **Vấn đề**:
  1. TrendCharts (biểu đồ doanh thu/lợi nhuận) biến mất khi API trả object rỗng — `apiData ?? MOCK_FINANCIAL` không trigger vì apiData non-null
  2. Detail table phân trang server-side không hoạt động (API trả rỗng), click page gọi API mỗi lần
- **Sửa**:
  - **TrendCharts**: Đổi fallback sang check meaningful data: `apiData.daily_trend?.length > 0 && apiData.revenue?.confirmed > 0`
  - **Client-side pagination**: Fetch 1 lần (per_page=100), slice trên client theo `clientPage` + `perPage`. Mock 50 orders. Bỏ `page` khỏi API params. Dropdown chọn 10/20/50/100 per page
- **Files**:
  - `FE/src/app/[lang]/(private)/(client)/admin/dashboard/page.tsx` (meaningful data check)
  - `FE/src/hooks/apis/useOrderReport.ts` (bỏ page param, per_page=100, mock 50 orders)
  - `FE/src/views/Client/Admin/Dashboard/OrderStatusReport.tsx` (client-side pagination logic)

---

### 07/03/2026

#### 13.48 Bỏ tab "Mua hàng" / "Danh sách" ở trang proxy-tĩnh và proxy-xoay

- **Vấn đề**: Trang proxy-tĩnh và proxy-xoay có tab bar (Mua hàng / Danh sách) không cần thiết
- **Sửa**: Bỏ tab bar, hiển thị nội dung trực tiếp (filter + cards). Bỏ phần Danh sách (OrderProxyPage, OrderRotatingProxyPage)
- **Files**:
  - `FE/src/views/Client/StaticProxy/StaticProxyPage.tsx`
  - `FE/src/components/ProxyPlansClient.tsx`

#### 13.49 Bổ sung 7 thuộc tính sản phẩm proxy (auth, bandwidth, rotation...)

- **Vấn đề**: Card sản phẩm chỉ hiển thị 3 thuộc tính cơ bản (IP version, proxy type, country). Khách thiếu thông tin quan trọng: xác thực kiểu gì, bandwidth bao nhiêu, xoay kiểu gì
- **Sửa**:
  - **BE**: Migration thêm 7 cột vào `type_services`: `auth_type`, `bandwidth`, `rotation_type`, `rotation_interval`, `request_limit`, `concurrent_connections`, `pool_size` (tất cả nullable)
  - **BE**: Cập nhật Model `$fillable` + Controller validation/data mapping
  - **FE Admin**: Thêm section "Thông số sản phẩm" vào `ServiceFormModal` với conditional rendering (field xoay chỉ hiện khi type=Rotating)
  - **FE Admin**: `rotation_interval` chỉ hiện khi rotation_type = sticky/time_based (ẩn khi per_request)
  - **FE Admin**: Fix resolver crash khi `err.inner` undefined + thêm error logging + auto scroll to error
  - **FE Client**: Thêm nhóm chip specs (icon + label) trên card proxy tĩnh và proxy xoay
- **Files**:
  - `BE/database/migrations/2026_03_08_000001_add_product_attributes_to_type_services.php` (mới)
  - `BE/app/Models/MySql/ServiceType.php`
  - `BE/app/Http/Controllers/Api/ServiceTypeController.php`
  - `FE/src/views/Client/Admin/ServiceType/ServiceFormModal.tsx`
  - `FE/src/app/[lang]/(private)/(client)/components/proxy-card/ProxyCard.tsx`
  - `FE/src/views/Client/RotatingProxy/RotatingProxyPage.tsx`
  - `FE/src/app/[lang]/(private)/(client)/proxy-xoay/page.tsx`

### 08/03/2026

#### 13.50 Preview card + giữ modal mở + tối ưu hiệu suất

- **Vấn đề**: Modal đóng sau cập nhật, không có preview, click sửa phải chờ API load lại data dù list đã có sẵn
- **Sửa**:
  - Giữ modal mở sau cập nhật (edit mode), chỉ đóng khi tạo mới
  - Preview card real-time cột phải — 100% giống card khách hàng (Static: ProxyCard layout, Rotating: PlanCard layout). Có: info tags, spec chips, feature rows từ multi_inputs (CheckCircle + label:value giống StaticFeatureRow), duration radio với discount badge (RadioFeatureRow style cho rotating), protocol radio, note collapsible, tags, quantity + total + nút mua, "Tạm ngừng bán"
  - Truyền `initialData` từ list vào modal → mở form tức thì, không gọi API lại
  - Parse `price_by_duration`, `multi_inputs`, `protocols` dạng JSON string (từ list API)
  - Fix bug: bỏ `required` khỏi `api_partner` (chặn submit khi Accordion thu gọn)
  - Auto mở Accordion + hiện lỗi tại field khi BE trả validation error
  - Cải thiện layout form: dialog xl, section dividers, compact spacing (1.5), switches inline, preview 300px, section headers uppercase
- **Files**: `ServiceFormModal.tsx`, `TableServiceType.tsx`

#### 13.51 Checkout Modal — tách chọn số lượng ra khỏi card sản phẩm

- **Vấn đề**: Card sản phẩm (ProxyCard + PlanCard) quá nặng — vừa hiển thị, vừa chọn số lượng, vừa tính tổng. Footer card chiếm nhiều không gian.
- **Sửa**:
  - **CheckoutModal** (mới): Modal thanh toán với bảng giá, QuantityControl, mã giảm giá (future), tóm tắt đơn hàng, cảnh báo số dư, nút thanh toán. Xử lý cả static (`/api/proxy-static`) và rotating (`/api/buy-proxy`)
  - **ProxyCard**: Bỏ `quantity` khỏi schema/form, bỏ `QuantityControl` + tổng tiền + `useBuyProxy` + `ConfirmDialogOrder`. Footer chỉ còn nút "Mua Proxy" → mở CheckoutModal
  - **PlanCard**: Tương tự ProxyCard — bỏ quantity, bỏ `ConfirmDialog`, footer chỉ còn nút "Mua Proxy" → mở CheckoutModal
  - **Admin Preview**: `renderFooter()` bỏ qty + tổng tiền, chỉ giữ nút "Mua Proxy"
  - **Xóa** `ConfirmDialogOrder.tsx` (không còn dùng)
- **Files**:
  - `FE/src/components/checkout-modal/CheckoutModal.tsx` (mới)
  - `FE/src/components/checkout-modal/styles.css` (mới)
  - `FE/src/app/[lang]/(private)/(client)/components/proxy-card/ProxyCard.tsx` (sửa)
  - `FE/src/views/Client/RotatingProxy/RotatingProxyPage.tsx` (sửa)
  - `FE/src/views/Client/Admin/ServiceType/ServiceFormModal.tsx` (sửa)
  - `FE/src/components/confirm-modal/ConfirmDialogOrder.tsx` (xóa)

#### 13.52 Redesign card — feature rows với icon màu, bỏ spec chips

- **Vấn đề**: Card dùng MUI Chip nhỏ cho specs (auth, bandwidth...) + CheckCircle xanh đồng loạt cho feature rows. Thiếu sự phân biệt trực quan giữa các loại thông tin.
- **Sửa**:
  - **Feature rows thay spec chips**: auth_type, bandwidth, rotation_type, rotation_interval, pool_size, request_limit, concurrent_connections giờ hiển thị dạng feature rows thống nhất
  - **Icon màu riêng biệt**: Shield (cam), Wifi (xanh dương), RefreshCw (tím), Clock (vàng), Globe (cyan), Zap (xanh lá), Users (đỏ), MapPin (indigo)
  - **multi_inputs xoay vòng màu**: 7 màu luân phiên thay vì tất cả xanh
  - **Spacing thoáng hơn**: feature-row padding 6px, font 14px, min-height 24px, value bold #1e293b
  - **ProxyCard**: Gộp info chips (IP version, type, country) thành 1 feature row "Loại IP"
  - **Admin Preview**: Cập nhật khớp với client cards
- **Files**:
  - `FE/src/views/Client/RotatingProxy/styles.css` (spacing)
  - `FE/src/views/Client/RotatingProxy/RotatingProxyPage.tsx` (StaticFeatureRow + bỏ chips)
  - `FE/src/app/[lang]/(private)/(client)/proxy-xoay/page.tsx` (icon colors)
  - `FE/src/app/[lang]/(private)/(client)/components/proxy-card/ProxyCard.tsx` (feature rows)
  - `FE/src/app/[lang]/(private)/(client)/components/proxy-card/styles.css` (feature-row styles)
  - `FE/src/views/Client/Admin/ServiceType/ServiceFormModal.tsx` (preview)

#### 13.53 Card 100% static + CheckoutModal chọn duration/protocol

- **Vấn đề**: Card có quá nhiều interactive elements (radio duration, protocol selector), gây rối UX. Duration/protocol nên chọn khi mua, không phải trên card.
- **Sửa**:
  - **CheckoutModal**: Rewrite — nhận `priceOptions: PriceOption[]` + `protocols: string[]`, tự render duration selector (có discount badge) + protocol selector bên trong modal
  - **ProxyCard**: Bỏ toàn bộ form (react-hook-form, yup), protocol hiển thị dạng static feature row "Hỗ trợ: HTTP/SOCKS5", thêm note preview dưới title, thêm giá header
  - **PlanCard**: Bỏ time/protocol radio, thêm giá header (title trái + giá phải), thêm note preview, protocol dạng static feature row
  - **Admin Preview**: Cập nhật khớp — rotating thêm giá header + note preview + IP info row + protocol static row, bỏ duration/protocol radio. Static thêm note preview + protocol static row, bỏ ProtocolSelector/duration buttons. Footer dùng gradient giống client
  - **Nút mua**: Luôn hiển thị "Mua Proxy" thay vì đổi text "Đăng nhập" khi chưa auth (handle auth silently qua modal)
- **Files**:
  - `FE/src/components/checkout-modal/CheckoutModal.tsx` (rewrite interface)
  - `FE/src/components/checkout-modal/styles.css` (duration options, product name)
  - `FE/src/app/[lang]/(private)/(client)/components/proxy-card/ProxyCard.tsx` (bỏ form)
  - `FE/src/views/Client/RotatingProxy/RotatingProxyPage.tsx` (PlanCard simplify)
  - `FE/src/views/Client/Admin/ServiceType/ServiceFormModal.tsx` (preview khớp)

#### 13.54 Redesign nút mua — outlined button + interaction states

- **Vấn đề**: Nút mua filled gradient đỏ→cam quá nổi bật, 6 card = 6 khối màu lớn chiếm visual weight. Mắt user bị kéo xuống button thay vì đọc nội dung sản phẩm. Thiếu `:active` (click không feedback), thiếu `:focus-visible`. Shimmer thừa (mobile không thấy).
- **Sửa**:
  - **Outlined brand accent**: Default viền `#F88A4B` (cam) + text `#ea580c` (cam đậm) → on-brand, khác biệt rõ với giá đỏ `#e53e3e`
  - **Hover**: Fill brand gradient `45deg, #FC4336, #F88A4B` + text trắng → on-brand, ấm áp
  - **Active**: `#e63946` + scale 0.97 → biết đã click
  - **Focus-visible**: Ring cam 3px
  - **Padding**: 12px (từ 10px) → đạt 44px min touch target
  - **Disabled**: `#f1f5f9` bg + `#94a3b8` text + `#e2e8f0` border
  - **Bỏ shimmer** `::before` pseudo-element
  - **Text**: Luôn "Mua Proxy" (bỏ đổi "Đăng nhập" khi chưa auth)
  - **Checkout pay-btn giữ filled** (modal đã focus hành động, cần nổi bật)
- **Files**:
  - `FE/src/app/[lang]/(public)/main.css` (buy-button base)
  - `FE/src/app/[lang]/(landing-page)/main.css` (buy-button copy)
  - `FE/src/components/checkout-modal/styles.css` (thêm active/focus cho pay-btn)
  - `FE/src/app/[lang]/(private)/(client)/components/proxy-card/styles.css` (bỏ override thừa)
  - `FE/src/views/Client/RotatingProxy/styles.css` (bỏ override thừa)
  - `FE/src/views/Client/Admin/ServiceType/ServiceFormModal.tsx` (preview khớp outlined)
  - **Card hover polish**: Shadow brand-tinted `rgba(252,67,54,0.08)`, border tint `rgba(248,138,75,0.25)`, lift `-4px`, transition `0.25s`. Shadow default layered hơn.
  - **Files thêm**: `FE/src/app/globals.css`, `FE/src/views/Client/RotatingProxy/styles.css`, `proxy-card/styles.css`

#### 13.55 Mute brand colors + tags + card UX polish

- **Vấn đề**: Màu brand quá chói. Tag vị trí chưa tối ưu. Button mua chưa mềm mại.
- **Sửa**:
  - **Tags → border badge**: `position: absolute, top: 0, left: 14, translateY(-50%)` — nằm trên viền card, không ảnh hưởng layout. Card `overflow: visible`.
  - **Tag refined**: Gradient background (135deg, 2-tone), white semi-transparent border, colored shadow thay vì black, font 600 + letter-spacing 0.3px, icon 10px. Premium/tinh tế hơn flat solid.
  - **Button mềm mại**: Light warm fill `#fff5ed`, text `#d06830`, border `#f0c4a0`. Hover → `#f0944e` (warm → deeper warm).
  - **Tags mới**: "Best Seller" (amber) + "Hot" (coral) trong `tagConfig.ts` với gradient
  - **Feature rows**: Hover highlight `#f8fafc`, padding-inline `4px`
  - **Price**: "từ" prefix khi nhiều mức giá
- **Files**:
  - `FE/src/app/[lang]/(public)/main.css`, `(landing-page)/main.css` (button soft fill)
  - `FE/src/views/Client/RotatingProxy/styles.css`, `proxy-card/styles.css` (hover + feature row)
  - `FE/src/configs/tagConfig.ts` (gradient + icon cho tags)
  - `ProxyCard.tsx`, `RotatingProxyPage.tsx` (border badge, refined rendering)
  - `ServiceFormModal.tsx` (preview tag khớp refined style)

#### 13.56 Bỏ expandable note + RichTextEditor → textarea

- **Vấn đề**: Expandable "Ghi chú sản phẩm" thừa, RichTextEditor quá nặng cho mô tả ngắn
- **Sửa**:
  - Bỏ expandable note (note-info-box) khỏi ProxyCard, PlanCard, admin preview
  - Giữ note preview ngắn dưới tên sản phẩm
  - Thay RichTextEditor bằng textarea 500 ký tự, gộp vào Section 1 form
  - Di chuyển Tags vào Section 1, xóa Section "Mô tả sản phẩm"
  - Xóa unused imports: `ChevronDown`, `Info`, `sanitizeHtml`
- **Files**: `ProxyCard.tsx`, `RotatingProxyPage.tsx`, `ServiceFormModal.tsx`

### 09/03/2026

#### 13.57 FE Admin — Trang đối soát giao dịch ngân hàng + Webhook Logs

- **Vấn đề**: Admin không có giao diện xem/lọc giao dịch ngân hàng từ webhook pay2s, không đối soát được ai nạp, nạp bao nhiêu, có match hay không. Cũng không xem được lịch sử webhook raw data.
- **Sửa**:
  - **API hook** `useTransactionBank.ts`: 3 hooks — `useTransactionBank` (danh sách GD), `useTransactionBankSummary` (thống kê), `useWebhookLogs` (webhook logs). Pattern useAxiosAuth + useQuery
  - **Trang Giao dịch ngân hàng**: Summary cards (tổng GD, tiền vào, đã/chưa xử lý) + filter bar (ngân hàng, trạng thái, loại, search) + bảng 10 cột (ID, gateway, số TK, mã GD, ngày, nội dung, loại IN/OUT, số tiền, trạng thái, ID đối tác) + server-side pagination
  - **Trang Webhook Logs**: Filter bar (đối tác, response code) + bảng 8 cột (ID, partner, IP, method, response code badge màu, số GD, thời gian, nút xem chi tiết) + Dialog xem raw payload & headers JSON formatted
  - **Navigation**: Thêm 2 menu items "Giao dịch ngân hàng" (Landmark icon) + "Webhook Logs" (Webhook icon) vào admin MenuSection, permission `admin.depositHistory`. Prefetch routes
- **Files**:
  - `FE/src/hooks/apis/useTransactionBank.ts` (mới)
  - `FE/src/views/Client/Admin/TransactionBank/TableTransactionBank.tsx` (mới)
  - `FE/src/views/Client/Admin/WebhookLogs/TableWebhookLogs.tsx` (mới)
  - `FE/src/app/[lang]/(private)/(client)/admin/transaction-bank/page.tsx` (mới)
  - `FE/src/app/[lang]/(private)/(client)/admin/webhook-logs/page.tsx` (mới)
  - `FE/src/components/layout/vertical/VerticalMenu.tsx` (sửa — thêm 2 menu items + prefetch)

#### 13.58 Gộp trang đối soát nạp tiền — investigation + cộng tiền thủ công

- **Vấn đề**: Admin non-tech không biết phải làm gì. 2 menu tách rời (GD ngân hàng + Webhook). Khi khách báo nạp không lên tiền, không có công cụ điều tra nguyên nhân và không thể cộng tay từ giao diện.
- **Sửa**:
  - **BE**: Migration thêm `matched_user_id` + `matched_bank_auto_id` vào `transaction_bank`. Thêm 2 endpoint: `GET /admin/transaction-bank/{id}/investigate` (phân tích tại sao GD chưa xử lý: content match, pending deposit, reason) + `POST /admin/transaction-bank/{id}/manual-credit` (cộng tiền thủ công với anti-dup 4 lớp: is_processed check → lockForUpdate → endpoint recheck → unique TID)
  - **Gộp 2 trang → 1**: Trang "Đối soát nạp tiền" với MUI Tabs (Giao dịch | Nhật ký hệ thống). Xóa page webhook-logs riêng
  - **Investigation panel**: Click GD chưa xử lý → dialog hiện: webhook đã nhận ✅, nội dung CK khớp user hay không, user có lệnh nạp đang chờ hay không, nguyên nhân cụ thể
  - **Cộng tiền thủ công**: Autocomplete chọn user (auto-suggest từ investigation), số tiền readonly, ghi chú admin → confirm → cộng qua DepositService
  - **UX**: Date presets, cột "Người nhận", banner xanh/vàng, highlight dòng chưa xử lý, Webhook Logs tiếng Việt hóa
  - **Menu**: Gộp 2 menu → 1 entry "Đối soát nạp tiền"
- **Files**:
  - `BE/database/migrations/2026_03_09_000002_add_matched_user_id_to_transaction_bank.php` (mới)
  - `BE/app/Models/MySql/TransactionBank.php` (thêm matchedUser relation)
  - `BE/app/Http/Controllers/Api/TransactionBankController.php` (thêm investigate + manualCredit)
  - `BE/app/Http/Controllers/Api/WebhookPay2sController.php` (lưu matched_user_id)
  - `BE/routes/api.php` (thêm 2 routes)
  - `FE/src/hooks/apis/useTransactionBank.ts` (thêm useInvestigate + useManualCredit)
  - `FE/src/app/[lang]/(private)/(client)/admin/transaction-bank/page.tsx` (rewrite — tabs)
  - `FE/src/views/Client/Admin/TransactionBank/TableTransactionBank.tsx` (rewrite — investigation + manual credit)
  - `FE/src/views/Client/Admin/WebhookLogs/TableWebhookLogs.tsx` (rewrite — tiếng Việt)
  - `FE/src/components/layout/vertical/VerticalMenu.tsx` (gộp menu)

#### 13.63 Quản lý nạp tiền — Evidence Chain 6 bước + Dismiss + Gộp 3 trang

- **Vấn đề**: 3 trang admin rời rạc (Lịch sử giao dịch, Lịch sử chuyển tiền, Đối soát nạp tiền) gây nhầm lẫn. Khi khách báo "nạp không lên", admin phải mở 3 trang tự đoán. Không có chuỗi bằng chứng liên kết, không bỏ qua được GD spam.
- **Sửa**:
  - **BE**: Migration thêm `dismissed_at/dismissed_by/dismiss_reason` cho `transaction_bank`. Endpoint `investigateFull` — chuỗi bằng chứng 6 bước (webhook → GD ngân hàng → khớp nội dung CK → lệnh nạp → cộng tiền → hoàn tất) với 2 entry point: từ `transaction_bank` hoặc `bank_auto`. Endpoint `dismiss/undismiss` cho GD spam. Endpoint `adminDeposits` — danh sách bank_auto server-side pagination.
  - **FE**: Gộp 3 trang → 1 trang "Quản lý nạp tiền" với 3 tabs (Giao dịch ngân hàng + Lệnh nạp tiền + Nhật ký webhook), badge đỏ hiện số cần xử lý. InvestigationDrawer — MUI Drawer hiện evidence chain dạng stepper (xanh/đỏ/xám), near-matches khi khớp sai, gợi ý hành động, form cộng tay + bỏ qua. Dismiss: row xám strikethrough, undo được.
  - **Menu**: Đổi "Lịch sử giao dịch" → "Biến động số dư", "Đối soát nạp tiền" → "Quản lý nạp tiền". Xóa menu "Lịch sử chuyển tiền". Xóa trang admin/deposit-history.
- **Files**:
  - `BE/database/migrations/2026_03_10_000001_add_dismiss_to_transaction_bank.php` (mới)
  - `BE/app/Models/MySql/TransactionBank.php` (thêm dismiss fields + relation)
  - `BE/app/Http/Controllers/Api/TransactionBankController.php` (thêm investigateFull, dismiss, undismiss, adminDeposits)
  - `BE/routes/api.php` (thêm 4 routes)
  - `FE/src/hooks/apis/useDepositManagement.ts` (mới — 4 hooks)
  - `FE/src/views/Client/Admin/DepositManagement/InvestigationDrawer.tsx` (mới)
  - `FE/src/views/Client/Admin/DepositManagement/TabDepositRequests.tsx` (mới)
  - `FE/src/app/[lang]/(private)/(client)/admin/transaction-bank/page.tsx` (rewrite — 3 tabs + badges)
  - `FE/src/views/Client/Admin/TransactionBank/TableTransactionBank.tsx` (rewrite — dismiss + InvestigationDrawer)
  - `FE/src/components/layout/vertical/VerticalMenu.tsx` (rename + cleanup)
  - `FE/src/app/[lang]/(private)/(client)/admin/deposit-history/page.tsx` (xóa)
  - `FE/src/views/Client/Admin/DepositHistory/TableDepositHistory.tsx` (xóa)
  - `FE/src/app/[lang]/(private)/(client)/admin/webhook-logs/page.tsx` (xóa)

#### 13.57 Tag redesign — pill badge trong card, nền đậm + icon

- **Vấn đề**: Tag corner ribbon 8px quá nhỏ, mờ, khó đọc. Preview không khớp client.
- **Sửa**:
  - **tagConfig**: Đổi pastel → nền đậm + text trắng. Thêm icon emoji (🛡️ ⚡ 🔥 🏆). Thêm tag "Phổ biến".
  - **Client cards + preview**: Pill badge 12px bold, borderRadius 20px, colored shadow nhẹ. Nằm trong card (không absolute), là phần tử đầu tiên trước title. Không đè lên component ngoài.
- **Files**: `tagConfig.ts`, `ProxyCard.tsx`, `RotatingProxyPage.tsx`, `ServiceFormModal.tsx`

#### 13.58 Counter gói + tag on-border không overlap

- **Vấn đề**: "6/6 gói" chiếm dòng riêng lãng phí. Tag trên viền card đè lên component phía trên.
- **Sửa**:
  - Gộp counter vào header filter: `Bộ lọc (X/Y)`. Bỏ dòng riêng (rotating) + footer (static).
  - Tag giữ absolute `top: -12px` trên viền card. Card `overflow: visible`. Grid tăng `rowSpacing={4}` + `mt` để tag không đè lên filter box/card hàng trên.
- **Files**: `RotatingProxyPage.tsx`, `StaticProxyPage.tsx`, `ProxyCard.tsx`, `ServiceFormModal.tsx`, `globals.css`, `proxy-card/styles.css`, `RotatingProxy/styles.css`

#### 13.59 Tag điệu đà + Filter quốc gia có cờ

- **Sửa**:
  - **Tag**: Glass effect (gradient overlay + inset shadow), border trắng mờ, chuyển sang phải (`right: 14px`)
  - **Filter quốc gia**: Flag images từ flagcdn.com (Windows không hỗ trợ flag emoji), pill tròn `borderRadius: 20px`, tên tiếng Việt
  - **tagConfig**: Thêm field `gradient`, helper `getCountryName()`, `COUNTRY_NAMES` mapping
- **Files**: `tagConfig.ts`, `ProxyCard.tsx`, `RotatingProxyPage.tsx`, `StaticProxyPage.tsx`, `ServiceFormModal.tsx`

#### 13.60 Cờ quốc gia trên product cards

- **Sửa**: Hiển thị flag image (flagcdn.com) cạnh tên quốc gia trong row "Loại IP" trên tất cả product cards
  - **ProxyCard**: Thêm `<img>` flag vào feature row "Loại IP"
  - **PlanCard (Rotating)**: Thêm row "Loại IP" mới với MapPin icon + flag + tên quốc gia (tiếng Việt)
  - **Admin preview**: Thêm flag image vào cả 2 preview (rotating + static)
- **Files**: `ProxyCard.tsx`, `RotatingProxyPage.tsx`, `ServiceFormModal.tsx`

#### 13.61 Hiển thị ID sản phẩm + bỏ blur modal

- **Sửa**:
  - Hiển thị `#id` nhỏ (11px, màu xám) cạnh tên sản phẩm trên ProxyCard, PlanCard và CheckoutModal
  - Bỏ `backdrop-filter: blur(4px)` trên checkout overlay, giảm opacity còn 0.35 (tối nhẹ, không mờ)
- **Files**: `ProxyCard.tsx`, `RotatingProxyPage.tsx`, `CheckoutModal.tsx`, `checkout-modal/styles.css`

#### 13.62 Admin User Management — trang quản lý Users đầy đủ

- **Vấn đề**: Admin không có giao diện quản lý users trên hệ thống mới (trang cũ chỉ là stub). Cần xem danh sách, tìm kiếm, sửa thông tin, cộng/trừ tiền, ban/unban, reset password.
- **Sửa**:
  - **BE**: Tạo `AdminUserController` với 5 endpoints: list (paginated + stats + search), update, adjust-balance, toggle-ban, reset-password. Migration thêm cột `is_banned` vào users table.
  - **FE**: Stats cards (tổng users, mới tháng này, tổng số dư, tổng nạp). Bảng server-side pagination với 9 cột. Search theo tên/email/SĐT. 4 actions: Edit (modal form), Cộng/trừ tiền (modal toggle add/subtract), Ban/Unban (confirm dialog), Reset password (dialog hiện password mới).
  - **Menu**: Đổi "Quản lý tài khoản" → "Users"
- **Files**:
  - `BE/app/Http/Controllers/Api/AdminUserController.php` (mới)
  - `BE/database/migrations/2026_03_09_100001_add_is_banned_to_users_table.php` (mới)
  - `BE/app/User.php` (thêm is_banned vào fillable)
  - `BE/routes/api.php` (thêm 5 routes admin/users)
  - `FE/src/hooks/apis/useAdminUsers.ts` (mới)
  - `FE/src/views/Client/Admin/Users/UsersPage.tsx` (rewrite)
  - `FE/src/views/Client/Admin/Users/TableUsers.tsx` (mới)
  - `FE/src/views/Client/Admin/Users/ModalEditUser.tsx` (mới)
  - `FE/src/views/Client/Admin/Users/ModalBalanceAdjust.tsx` (mới)
  - `FE/src/components/layout/vertical/VerticalMenu.tsx` (đổi label)

#### 13.64 Redesign sidebar menu + BalanceCard

- **Vấn đề**: Menu nhóm "Dịch vụ" chứa quá nhiều item không liên quan. BalanceCard gradient orange→red quá chói, UX kém. Admin menu lộn xộn.
- **Sửa**:
  - **Client menu**: Đổi "Proxy" → "Sản phẩm", gom Check Proxy + Lịch sử mua hàng vào. Tách "Tài chính" (Nạp tiền, Lịch sử GD), "Kiếm tiền" (Affiliate, Đối tác), "Hỗ trợ" (API Docs, Hỗ trợ, Liên hệ). Bỏ section "Liên hệ" cũ.
  - **Admin menu**: Sắp xếp theo nhóm — Sản phẩm & Đơn hàng (Quản lý sản phẩm, Đối tác, Đơn thiếu proxy), Tài chính (Lịch sử giao dịch, Quản lý nạp tiền), Người dùng & Hỗ trợ, Cài đặt. Đổi tên: "Dịch vụ" → "Quản lý sản phẩm", "Biến động số dư" → "Lịch sử giao dịch", "Users" → "Người dùng". Fix icon phù hợp.
  - **BalanceCard**: Bỏ gradient chói → nền `slate-50` + border nhẹ, text tối dễ đọc.
- **Files**: `VerticalMenu.tsx`, `BalanceCardClient.tsx`

#### 13.65 Landing page — rewrite PartnersSection + audit toàn bộ

- **Vấn đề**: PartnersSection blank hoàn toàn (content không render) do CSS phức tạp: 820+ dòng duplicate, decorative background (z-index/mask/animation) che content. Padding sections thừa. Hero có `target='_blank'` trên link nội bộ. `<main>` có class `flex-auto` giãn ra fill viewport → khoảng trắng lớn dưới content.
- **Sửa**:
  - **PartnersSection**: Rewrite hoàn toàn — bỏ decorative background, floating shapes, grid pattern SVG, infinite scroll animation, CSS mask. Dùng inline styles đảm bảo render. Component gọn từ 233 → 120 dòng.
  - **CSS cleanup**: Xóa 820+ dòng CSS partners duplicate trong `main.css` (4854 → 4035 dòng). Xóa CSS partners trong `mobile-responsive.css`.
  - **Layout fix**: Bỏ `flex-auto` trên VerticalLayout root + LayoutContent khi landing page. Override `height/min-height` trên html/body via CSS `:has(.landing-page)`.
  - **Missing sections**: Thêm `TestimonialsSection` (reviews khách hàng) + `VietnamCoverageSection` (bản đồ phủ sóng) vào page.tsx. Rewrite cả 2 với inline styles, bỏ CSS classes không tồn tại.
  - **Products section**: Giảm `padding-block-end` từ 100px → 40px
  - **Hero**: Bỏ button "Xem demo", đổi route "Mua Proxy Ngay" → `/proxy-xoay`, bỏ `target='_blank'` trên link nội bộ
- **Files**: `PartnersSection.tsx`, `TestimonialsSection.tsx`, `VietnamCoverageSection.tsx`, `Hero.tsx`, `page.tsx`, `VerticalLayout.tsx`, `LayoutContent.tsx`, `main.css`, `mobile-responsive.css`

#### 13.66 Admin Users — Lịch sử giao dịch user

- **Vấn đề**: Admin cộng/trừ tiền tay có ghi chú nhưng không có chỗ xem lại lịch sử giao dịch của user.
- **Sửa**: Thêm modal xem lịch sử giao dịch (100 giao dịch gần nhất) với cột: thời gian, loại GD, số dư trước/thay đổi/sau, nội dung. Nút "Lịch sử" (icon History) trong cột Thao tác.
- **Files**: `UserTransactionModal.tsx` (mới), `TableUsers.tsx`, `UsersPage.tsx`, `useAdminUsers.ts`, `AdminUserController.php`, `api.php`

#### 13.66 Fix bộ lọc Lịch sử giao dịch + Trang Quản lý đơn hàng

- **Vấn đề**: Bộ lọc "Lịch sử giao dịch" dùng trạng thái đơn hàng (ORDER_STATUS) thay vì loại giao dịch (TRANSACTION_TYPES). Thiếu trang quản lý đơn hàng riêng biệt cho admin.
- **Sửa**:
  - Fix dropdown filter: đổi từ ORDER_STATUS → TRANSACTION_TYPES, param `status` → `type`
  - Tạo trang `/admin/orders` với: 4 stats cards (tổng đơn, doanh thu, vốn, lợi nhuận), bộ lọc (date range, status, partner, order type), bảng server-side pagination, actions (xem chi tiết, hủy+hoàn tiền, gửi lại)
  - Thêm menu "Quản lý đơn hàng" (icon ShoppingCart) vào sidebar admin
- **Files**: `TableTransactionHistory.tsx`, `AdminOrdersPage.tsx` (mới), `admin/orders/page.tsx` (mới), `useOrderReport.ts`, `VerticalMenu.tsx`

#### 13.67 Redesign BalanceCard sidebar + Form nạp tiền

- **Vấn đề**: Card "Số dư" sidebar quá plain. Form nạp tiền full-width trống trải, thiếu context (không hiện số dư, không có flow hint), warning đỏ hiện trước khi user làm gì.
- **Sửa**:
  - BalanceCard: compact 1 hàng (icon brand accent + label + số tiền), bỏ card background nặng
  - RechargePage form: centered max-480px, header gradient brand, hiện số dư hiện tại, flow hint, mệnh giá dạng chips pill, bỏ warning trước QR
  - RechargeInputDialog: sync UI tương tự (flow hint, chips pill, bỏ warning)
- **Files**: `BalanceCardClient.tsx`, `RechargePage.tsx`, `RechargeInputDialog.tsx`

#### 13.68 Redesign Announcement Feed trang chủ

- **Vấn đề**: Mọi thông báo trông giống nhau (cùng avatar xanh "Admin"), không phân biệt loại khi lướt nhanh, action bar trống trải.
- **Sửa**:
  - Bỏ avatar + "Admin" lặp lại → thay bằng icon + màu theo loại (Tag/Sparkles/TrendingUp/Wrench/Megaphone)
  - Thêm left border accent theo màu loại → lướt nhanh biết ngay bảo trì (đỏ) hay giảm giá (xanh)
  - Header gọn: type icon + chip + time trên 1 dòng
  - Action button thu gọn (inline, không full-width)
  - Skeleton loading match layout mới
  - Empty state: thay "Chưa có thông báo nào" bằng welcome + 4 quick action cards (Mua Proxy, Nạp tiền, Check Proxy, API Docs)
- **Files**: `home/page.tsx`, `globals.css`

### 10/03/2026

#### 13.69 Fix lỗi insert `quantity` vào bảng `api_keys`

- **Vấn đề**: `HomeProxyPartner::buy()` insert cột `quantity` vào bảng `api_keys`, nhưng bảng này không có cột đó → lỗi `Column not found: 1054 Unknown column 'quantity'`
- **Sửa**: Xóa `'quantity' => 1` khỏi batch insert `api_keys` (quantity chỉ thuộc bảng `orders`)
- **Files**: `BE/app/Services/Partners/HomeProxy/HomeProxyPartner.php`

#### 13.70 Nâng cấp UX trang Lịch sử mua hàng (client)

- **Vấn đề**: Status labels SAI (status 3 hiện "Thất bại" nhưng thực tế là "Thiếu proxy", status 4/5 cũng sai), thiếu tên dịch vụ, không có search/filter, giá trong modal dùng sai source
- **Sửa**:
  - Dùng `ORDER_STATUS_LABELS`/`ORDER_STATUS_COLORS` từ constants thay hard-coded (đủ 10 trạng thái)
  - Thêm cột "Dịch vụ" (tên + proxy_type) vào bảng chính
  - Thêm search (mã đơn/tên dịch vụ) + filter theo trạng thái (client-side)
  - Hiển thị thời gian còn lại ("còn Xd Xh") cho đơn đang hoạt động
  - Hiển thị `delivered_quantity/quantity` khi khác nhau
  - Fix giá dùng `price_per_unit` thay `type_servi.price`, protocol thực thay hard-coded
  - Bật TimeProxyDie countdown trong DetailProxy
  - Dọn console.log, fix text "Kích cỡ trang linh"
- **Files**: `HistoryOrderPage.tsx`, `OrderDetail.tsx`, `DetaiProxy.tsx`

#### 13.71 Fix lỗi `quantity` trong tất cả Partner files + double submit khi mua hàng

- **Vấn đề 1**: Tất cả Partner files (HomeProxyStatic, ProxyVNStatic, UpproxyStatic, MktProxy, ProxyVN, ZingProxy, Upproxy rotating) insert cột `quantity` vào bảng `api_keys` nhưng bảng không có cột đó → lỗi SQL khi mua hàng
- **Vấn đề 2**: CheckoutModal tạo axios instance mới mỗi lần mutate (không dùng `useAxiosAuth`), không có guard chống rapid-click → click mua 1 lần nhưng API có thể gọi nhiều lần
- **Sửa**:
  - Xóa `'quantity' => 1` / `'quantity' => $dataBody['quantity']` khỏi insert `api_keys` trong 7 file Partner
  - CheckoutModal: dùng `useAxiosAuth()` gọi trực tiếp đến Laravel API, thêm `useRef` guard chống double-click
  - Bỏ auto-close modal + auto-navigate sau mua thành công (giữ modal mở, khách tự đóng)
  - Chặn đóng modal (overlay/nút X) khi đang pending
  - Thêm state `purchaseSuccess` → nút chuyển "Mua thành công" (xanh) 2 giây rồi tự reset để khách mua tiếp
  - Thêm invalidate `userOrders` query để trang lịch sử tự cập nhật
- **Files**: `HomeProxyStaticPartner.php`, `ProxyVNStaticPartner.php`, `UpproxyStaticPartner.php`, `MktProxyPartner.php`, `ProxyVNPartner.php`, `ZingProxyPartner.php`, `UpproxyPartner.php`, `CheckoutModal.tsx`

#### 13.72 Ẩn thông tin nhạy cảm API lịch sử mua hàng + fix bảo mật getKeyOrder

- **Vấn đề**: API `/get-order` trả về toàn bộ model Order/ServiceType/ApiKey cho client, bao gồm giá vốn (`cost_price`, `total_cost`, `total_cost_final`), key đối tác (`api_key_partner`), hoa hồng (`affiliate_commission`), `partner_id`, `api_body`... Endpoint `getKeyOrder` không kiểm tra quyền sở hữu (user A xem được proxy của user B).
- **Sửa**:
  - `getOrder()`: bỏ eager load `User`, thêm `makeHidden()` cho Order (cost_price, total_cost, total_cost_final, affiliate_commission, api_key_partner, is_affiliate_paid, is_payment_affiliate, scan, retry, note), ServiceType (cost_price, partner_id, api_body, api_type), ApiKey (api_key_partner, price_cost)
  - `getKeyOrder()`: thêm check `user_id` ownership trước khi trả data, thêm `makeHidden()` cho ApiKey
- **Files**: `BE/app/Http/Controllers/Api/OrderController.php`

#### 13.73 Nâng cấp UX trang nạp tiền — auto-detect thanh toán + ghi chú 10 phút

- **Vấn đề**: Khi bill pending được thanh toán, UI chỉ mất phần QR mà không có thông báo thành công, số dư không tự cập nhật. Thiếu ghi chú rõ ràng cho khách về trường hợp chuyển khoản quá 10 phút.
- **Sửa**:
  - Detect payment success: khi `pendingData` chuyển từ có → null mà còn countdown > 0 và không phải cancel → toast thành công + banner xanh + tự refresh balance (gọi `/me`) + refresh lịch sử nạp/giao dịch
  - Thêm indicator "Tự động kiểm tra mỗi 5 giây" (pulsing dot) khi đang có bill pending
  - Cải thiện note: box vàng nổi bật, ghi rõ "Nếu đã chuyển khoản quá 10 phút mà chưa nhận được, vui lòng liên hệ Admin"
  - Fix text "Kích cỡ trang" → "Hiển thị mỗi trang"
  - Áp dụng cho cả RechargePage (trang chính) và RechargeInputDialog (dialog)
- **Files**: `RechargePage.tsx`, `RechargeInputDialog.tsx`

#### 13.74 Ẩn thông tin nhạy cảm API proxy storefront + fix error messages

- **Vấn đề**: API `/get-proxy-static` và `/get-proxy-rotating` eager load `partner` relation → lộ **token_api** (API credential), `partner_code`, `cost_price`, `api_body`... Endpoint `getOrderProxyStatic` load relation `User` thừa. Error messages từ server buy proxy trả về tiếng Anh kỹ thuật. `price_by_duration` chứa trường `cost` (giá vốn).
- **Sửa**:
  - Bỏ `->with('partner')` trong `getProxyRotate()` và `getProxyStatic()` (FE không dùng)
  - Thêm `makeHidden()` cho `cost_price`, `partner_id`, `api_body`, `api_type`, `discount_price`
  - Strip `cost` khỏi `price_by_duration` entries
  - `getOrderProxyStatic()`: bỏ load `User` thừa, ẩn `api_key_partner`, `price_cost` trên ApiKey
  - Thêm `mapErrorMessage()` trong ProxyController: map lỗi nội bộ (English) → tiếng Việt cho khách
  - Catch blocks trả `'Lỗi hệ thống, vui lòng thử lại sau hoặc liên hệ Admin.'` thay `'Internal Server Error'`
  - Detect payment threshold 15s tránh false positive khi countdown gần hết
- **Files**: `BE/app/Http/Controllers/Api/ProxyController.php`, `RechargePage.tsx`, `RechargeInputDialog.tsx`

#### 13.75 Thêm cột partner_price + ẩn price_cost toàn bộ client API

- **Vấn đề**: `price_cost` hiển thị trong lịch sử cho khách. Cần 2 loại giá cost: giá vốn bên mình (`price_cost`) và giá thực tế đối tác tính (`partner_price`) để đối chiếu.
- **Sửa**:
  - Migration thêm cột `partner_price` (decimal 15,2, nullable) vào `api_keys`
  - Cập nhật ApiKey model: thêm `partner_price` vào `$fillable` và `$moneyFields`
  - 8 Partner buy() methods: populate `price_cost` + `partner_price` khi tạo ApiKey
  - Fix 4 endpoint còn thiếu `makeHidden`: `getOrderProxyRotating` (bỏ load User thừa), `getAllProxy` (fix cả Redis cache), `getProxy`, OrderController
  - Tất cả client API giờ ẩn cả `price_cost` + `partner_price` + `api_key_partner` + `parent_api_mapping`
  - Strip `cost` từ `price_by_duration` trong 3 endpoint order history
  - Order: ẩn thêm `metadata`, `transaction_id`
  - ServiceType (order history): ẩn `discount_price`, `code`, `order`, `note`, `allow_user`, `date_mapping`, `multi_inputs`
  - Fix `PlaceOrder` command: xóa relationship `api_key` không tồn tại, update `ModelMongo` namespace cho `mongodb/laravel-mongodb` v4+
  - `getOrder()`: bỏ object `type_servi` → flatten thành `service_name`, `service_type`, `ip_version`
  - `getOrder()`: `proxies` chỉ trả data đơn giản (id + proxy info + type), không trả full ApiKey
  - FE `OrderDetail`: fetch full proxy data qua `useApiKeys(order.id)` khi mở modal
  - FE: cập nhật `HistoryOrderPage` + `OrderDetail` dùng flat fields thay `type_servi.*`
- **Files**: `BE/database/migrations/2026_03_10_000002_add_partner_price_to_api_keys.php`, `BE/app/Models/MySql/ApiKey.php`, `BE/app/Http/Controllers/Api/ProxyController.php`, `BE/app/Http/Controllers/Api/OrderController.php`, `BE/app/Console/Commands/PlaceOrder.php`, `BE/app/Models/Mongo/ModelMongo.php`, `FE/src/views/Client/HistoryOrder/OrderDetail.tsx`, `FE/src/views/Client/HistoryOrder/HistoryOrderPage.tsx`, 8 Partner files

#### 13.76 Fix toàn bộ landing page - sections không hiển thị

- **Vấn đề**: Landing page bị trắng ở phần dưới (Footer invisible). Root cause: `html { block-size: 100% }` (globals.css) + `body { flex-auto }` giới hạn chiều cao = viewport → không scroll được. Footer dùng CSS classes + Bootstrap grid bị ảnh hưởng bởi global `* { margin:0; padding:0 }` reset. `:has()` selector không reliable.
- **Sửa**:
  - **Footer.tsx**: rewrite hoàn toàn bằng inline styles, bỏ CSS classes, Bootstrap grid, `useTranslation`/`useLanguageSync`
  - **layout.tsx**: thêm `<style>` tag override `html/body { height: auto; block-size: auto; flex: none }` và `.main { background: none; display: block }`
  - **main.css**: scope `* { margin:0; padding:0 }` vào `.landing-page-wrapper` only (trước đó apply global gây hỏng các trang khác), xóa `:has()` rule
  - TestimonialsSection: bỏ `next/image`, dùng avatar initials thay ảnh external
  - VietnamCoverageSection: bỏ `useTranslation`/`useLanguageSync` thừa, thêm `Link` cho nút đăng ký
- **Files**: `Footer.tsx`, `layout.tsx` (landing-page), `main.css`, `TestimonialsSection.tsx`, `VietnamCoverageSection.tsx`

#### 13.77 Redesign landing page header — UX mềm mại hơn

- **Vấn đề**: Header trông "phèn" — mix Bootstrap navbar + MUI + custom CSS không đồng nhất. Active state (background đỏ + underline) quá aggressive. CTA button gradient đỏ-cam trông template-like. Background `#f9fafc` xám xỉn.
- **Sửa**:
  - **MainHeader.tsx**: inline styles, background glass effect `rgba(255,255,255,0.92)` + `backdrop-filter: blur(16px)`, subtle shadow on scroll, height `72→62px` on scroll
  - **MenuDesktop.tsx**: nav links `color: #64748b` → hover `#0f172a` + subtle bg. Active chỉ đổi màu `#ef4444` (không background tint/underline). CTA: "Đăng nhập" text button + "Đăng ký" pill gradient. Authenticated: "Trang chủ" pill + arrow icon
  - Bỏ unused imports (`VuexyLogo`, `CustomAvatar`, `LanguageSelect`)
- **Files**: `MainHeader.tsx`, `MenuDesktop.tsx`

#### 13.78 Tối ưu performance landing page

- **Vấn đề**: Landing page render chậm, UX kém. Root causes: (1) `useLanguageSync()` gọi trong mọi component gây re-render thừa (2) Duplicate CSS imports giữa root layout và landing layout (3) Tất cả sections load đồng thời dù nằm dưới fold (4) Framer Motion (~60KB) import chỉ cho scroll animation đơn giản
- **Sửa**:
  - Xóa `useLanguageSync()` khỏi Hero, ProductsSection, PartnersSection, Header (I18nProvider ở root layout đã sync)
  - Xóa duplicate CSS imports (`globals.css`, `shared-layout.css`, `root.css`, `main.css`, `iconify`) khỏi landing layout — root layout đã import
  - Below-fold components dùng `dynamic()` với `ssr: true` (ProductsSection, VietnamCoverage, Partners, Testimonials)
  - Thay `framer-motion` bằng CSS `transition: all 0.3s ease` + `useState` scroll listener (`{ passive: true }`) trong MainHeader
  - Header.tsx: bỏ `'use client'`, `useState`, `useTranslation` thừa — chỉ render `<MainHeader />`
- **Files**: `page.tsx`, `layout.tsx` (landing), `MainHeader.tsx`, `Header.tsx`, `Hero.tsx`, `ProductsSection.tsx`, `PartnersSection.tsx`

#### 13.79 Fix navigation lag — bỏ provider nặng + cache API

- **Vấn đề**: Click navigate khựng lại vì: (1) `Providers.tsx` gọi `getServerSession()` lần thứ 3 (root layout đã gọi 2 lần) (2) `NextAuthProvider` + `ModalContextProvider` bị wrap 2 lần (root + Providers) (3) `VerticalNavProvider` load thừa (landing không có sidebar) (4) `getServerUserData()` gọi `POST /me` với `cache: 'no-store'` mỗi request
- **Sửa**:
  - **layout.tsx (landing)**: bỏ `Providers`, inline chỉ `SettingsProvider` + `ThemeProvider` (MUI cần). Bỏ `NextAuthProvider`/`ModalContextProvider`/`VerticalNavProvider` (root layout đã có hoặc không cần)
  - **serverSessionValidation.ts**: đổi `cache: 'no-store'` → `next: { revalidate: 30 }` cho `POST /me` — giảm API calls
- **Files**: `layout.tsx` (landing), `serverSessionValidation.ts`

#### 13.80 Cải thiện navigation smoothness — loading state + lazy load

- **Vấn đề**: Navigation cảm giác "cứng" — không có visual feedback khi chuyển trang, AuthModal (framer-motion + 5 forms) load eager dù chưa cần, `ReferralHandler` dùng `useSearchParams()` block render, `ReactQueryDevtools` load cả production
- **Sửa**:
  - Tạo `loading.tsx` cho landing route group — spinner hiện ngay khi navigate
  - Lazy load `AuthModal` bằng `next/dynamic` + `ssr: false` trong MainHeader
  - Thêm fade-in animation (`pageIn`) cho landing page content
  - Wrap `ReferralHandler` trong `<Suspense>` ở root layout (tránh `useSearchParams()` block render)
  - `TanstackProvider`: lazy load `ReactQueryDevtools` chỉ khi `NODE_ENV === 'development'`
- **Files**: `loading.tsx` (landing, mới), `MainHeader.tsx`, `page.tsx` (landing), `layout.tsx` (root), `TanstackProvider.tsx`

#### 13.81 Fix admin quản lý đơn hàng — thiếu đơn + sort + per_page + UX

- **Vấn đề**: (1) Backend exclude `user_id` [1, 16011] → admin không thấy đơn của mình (2) `per_page` max=100, default=20 quá ít (3) Không có cột ID, không sort được (4) Chỉ chọn 20/50/100 cố định
- **Sửa**:
  - **BE**: Bỏ exclude user IDs, nâng `per_page` max→10000 default→100, thêm `sort_by` (id/created_at) + `sort_order` (asc/desc)
  - **FE hook**: Thêm `sort_by`, `sort_order` params vào `useAdminOrders`
  - **FE page**: Thêm cột ID + Ngày tạo có sort toggle (click header ▲▼), input giới hạn API (20-10000) ở toolbar filter, dropdown hiển thị/trang (20/50/100/200) ở pagination, client-side pagination với `getPaginationRowModel`, table minWidth 1350px
- **Files**: `OrderReportController.php`, `useOrderReport.ts`, `AdminOrdersPage.tsx`

#### 13.81 Fix ESLint errors còn lại (batch 2)

- **Vấn đề**: Nhiều lỗi ESLint còn sót: `@typescript-eslint/no-unused-vars` rule not found, `<a>` thay vì `<Link>`, import order sai, import module không tồn tại, unescaped entities, JSX component undefined
- **Sửa**:
  - Đổi `@typescript-eslint/no-unused-vars` → `no-unused-vars` trong eslint-disable comments (3 files)
  - `FileUploaderSingle.tsx`: thay `<a>` bằng `<Link>` từ `next/link`
  - Fix import order: `history-order/page.tsx`, `layout.tsx`, `CheckProxyForm.tsx`
  - Xóa import `PasswordReset` (file không tồn tại, không dùng) trong `AuthModal.tsx`
  - Xóa import `TimeProxyRotating` (file không tồn tại, không dùng) trong `DetaiProxy.tsx`
  - Đổi `./styles.css` → `./stylesOrder.css` trong `OrderProxyPage.tsx`
  - Đổi `import { EmblaCarouselType }` → `import type` trong `useAutoplay.tsx`
  - Xóa `InputIcon` (không tồn tại, không dùng) khỏi import `AdminOrdersPage.tsx`
  - Thay `"` → `&quot;` trong JSX text: `InvestigationDrawer.tsx`, `CreateTicketDialog.tsx`
  - Thêm import `BadgeMinus` vào `OrderDetailModal.tsx` (dùng nhưng chưa import)
  - Di chuyển `getServerSession` import trước `getServerUserData` + xóa duplicate trong `layout.tsx`
- **Files**: `useLayoutInit.ts`, `route.ts`, `GenerateMenu.tsx`, `FileUploaderSingle.tsx`, `history-order/page.tsx`, `layout.tsx`, `AuthModal.tsx`, `CheckProxyForm.tsx`, `DetaiProxy.tsx`, `OrderProxyPage.tsx`, `useAutoplay.tsx`, `AdminOrdersPage.tsx`, `InvestigationDrawer.tsx`, `CreateTicketDialog.tsx`, `OrderDetailModal.tsx`

#### 13.82 Fix toàn bộ ESLint errors — build pass + thêm bundle analyzer

- **Vấn đề**: `npm run build` fail do ~45 ESLint errors (rules-of-hooks, import order, unescaped entities, undefined components, missing imports)
- **Sửa**:
  - Auto-fix hàng trăm lỗi format (import/order, padding-line, newline-before-return)
  - Fix 17 lỗi `rules-of-hooks`: di chuyển early return (`if (!open) return null`) xuống SAU tất cả hooks trong 4 modal/component (TransactionModal, UserTransactionModal, ProxyCard, QrCodeDisplayDialog)
  - Fix import order, unescaped entities, undefined components (xem 12.81 cho chi tiết batch trước)
  - Thêm `@next/bundle-analyzer` để phân tích bundle size (chạy với `ANALYZE=true npm run build`)
- **Kết quả**: Build pass trong ~48s, chỉ còn warnings (exhaustive-deps)
- **Files**: `next.config.ts`, `TransactionModal.tsx`, `UserTransactionModal.tsx`, `ProxyCard.tsx`, `QrCodeDisplayDialog.tsx`, `MainHeader.tsx`, `layout.tsx`, `ServerSideSessionPattern.tsx`, `TablePartner.tsx` + nhiều file khác

### 10/03/2026

#### 13.83 Đồng bộ idempotency tất cả processors + Tách flow HomeProxy 2 phase

- **Vấn đề 1**: Các processor (ProxyVn, UpProxy, MktProxy, ZingProxy) không có chống duplicate khi gọi partner → retry có thể mua trùng proxy
- **Sửa 1**: Thêm `markPartnerCalled()` / `wasPartnerCalled()` vào BasePartner, áp dụng cho tất cả 1-step processors. Wrap `failOrderWithRefund()` trong try-catch
- **Vấn đề 2**: HomeProxy processors block worker 15-60s (sleep + polling chờ partner trả proxy). Các đơn khác phải chờ
- **Sửa 2**:
  - Thêm status `awaiting_partner = 10` vào Order model
  - Rewrite HomeProxy Rotating/Static processors: chỉ tạo order + lưu `id_order_partner` + set status `awaiting_partner` → return ngay (không sleep, không polling)
  - Tạo command `fetch-partner-proxies` chạy mỗi phút: scan orders `awaiting_partner` → gọi HomeProxy API lấy proxy → lưu DB → finalize order. Timeout 30 phút
  - Comment out MktProxy + ZingProxy trong PartnerFactory (không còn dùng)
  - Thêm status 10 vào FE constants `orderStatus.ts`
- **Files BE**: `Order.php`, `BasePartner.php`, `PartnerFactory.php`, `HomeProxyRotatingProcessor.php`, `HomeProxyStaticProcessor.php`, `MktProxyRotatingProcessor.php`, `ZingProxyRotatingProcessor.php`, `ProxyVnRotatingProcessor.php`, `UpProxyStaticProcessor.php`, `FetchPartnerProxies.php` (mới), `Kernel.php`
- **Files FE**: `orderStatus.ts`

#### 13.84 Fix bugs FetchPartnerProxies + Refactor bỏ log thừa

- **Bug 1**: `$updated` khai báo trong closure nhưng dùng ngoài → undefined variable
- **Bug 2**: `saveStaticProxies` ghi đè `parent_api_mapping` thay vì merge → mất data
- **Sửa**: `&$updated` reference, `array_merge()` + `save()` cho static
- **Refactor**: bỏ `Log::channel/info/warning` thừa (OrderLog + Telegram đã cover), xóa dead code `getProxiesByOrderIdWithRetry`
- **Files**: `FetchPartnerProxies.php`, `BasePartner.php`, `ProxyVnRotatingProcessor.php`, `UpProxyStaticProcessor.php`, `HomeProxyService.php`

#### 13.85 Redesign trang lịch sử đơn hàng (khách hàng)

- **Vấn đề**: Trang lịch sử mua hàng UI cũ, không có auto-refresh khi đơn đang pending → user phải reload thủ công
- **Sửa**:
  - `useHistoryOrders`: thêm `refetchInterval` tự động 5s khi có đơn pending (status 0/1/9/10), tắt khi không có
  - Redesign `HistoryOrderPage`: toolbar 2 dòng giống admin, banner thông báo đơn pending + indicator "Tự động kiểm tra mỗi 5 giây", row highlight vàng cho đơn pending, spinner icon bên cạnh status chip
  - Bỏ tanstack features không cần (rowSelection, faceted, sorted) — chỉ giữ core + pagination
  - Clean up page.tsx: xóa mock data cũ không dùng
- **Files**: `useHistoryOrders.ts`, `HistoryOrderPage.tsx`, `history-order/page.tsx`

---

#### 13.86 Thêm quy trình thêm partner mới vào BE dev guide

- **Sửa**: Thêm Section 5.4 vào `BE/DEVELOPER-GUIDE.md` — hướng dẫn thêm partner mới: chọn pattern, các bước (DB → Service → Processor → Factory → FetchPartnerProxies), format dữ liệu, checklist
- **Files**: `BE/DEVELOPER-GUIDE.md`, `FE/DEVELOPER-GUIDE.md`

#### 13.87 Tối ưu UI/UX đơn hàng toàn diện + Order Logs + Test data

- **Vấn đề 1**: Trang lịch sử user và admin thiếu cột loại đơn (Mua/Gia hạn)
- **Vấn đề 2**: User không thấy proxy khi partner trả xong do `useApiKeys` cache 5 phút
- **Vấn đề 3**: Modal chi tiết đơn hàng user quá to, nằm dưới màn hình
- **Vấn đề 4**: Admin không có log xử lý đơn hàng
- **Sửa**:
  - Thêm cột "Loại" (Mua/Gia hạn) vào `HistoryOrderPage` user
  - Fix `useApiKeys` staleTime 5min → 30s
  - Redesign `OrderDetail.tsx` (user): maxWidth md, centered, gọn nhẹ, InfoCard grid
  - Redesign `OrderDetailModal.tsx` (admin): maxWidth md, thêm Tabs (Proxy | Logs), timeline hiển thị từng bước xử lý
  - Tạo hook `useOrderLogs` gọi `GET /admin/order-logs/{order_id}`
  - Timeline log: icon/color theo action, hiển thị partner_code, duration_ms, http_status, response_body (expandable cho error)
  - Tạo `TestOrderSeeder.php` — 9 đơn mẫu đủ status + API keys + OrderLogs cho admin@admin.com
- **Files FE**: `useOrderLogs.ts` (mới), `useOrders.ts`, `HistoryOrderPage.tsx`, `OrderDetail.tsx`, `OrderDetailModal.tsx`
- **Files BE**: `TestOrderSeeder.php` (mới)

#### 13.88 Fix UX lịch sử đơn hàng user

- **Vấn đề**: Banner lộ "Tự động kiểm tra mỗi 5 giây", trạng thái "Chờ đối tác" lộ nội bộ, modal thấp, cột bị nén
- **Sửa**:
  - Bỏ text "Tự động kiểm tra mỗi 5 giây" khỏi pending banner
  - Đổi label user: "Đang chờ xử lý" → "Chờ xử lý", "Chờ đối tác" → "Chờ tạo proxy"
  - Nâng modal lên đầu màn hình (`mt: '5vh'`, `mb: 'auto'`) — cả user và admin
  - Table `minWidth: 1200px` + `minWidth` trên mỗi header để cột không bị nén
  - Fix MongoDB local: bỏ username trong `.env` (local không cần auth)
  - Insert 38 order logs mẫu vào MongoDB
  - Admin: nút "Xem log" + "Chi tiết" + "User" hiện cho tất cả đơn (trước chỉ FAILED mới có log)
- **Files**: `HistoryOrderPage.tsx`, `OrderDetail.tsx`, `OrderDetailModal.tsx`, `orderStatus.ts`, `TableTransactionHistory.tsx`, `.env`

#### 13.89 Hoàn thiện OrderLog — lưu response success + log timeout

- **Vấn đề**: MktProxy & ZingProxy không lưu response body khi success. UpProxy & ProxyVn catch block không gọi `logApiCall` → timeout không có log
- **Sửa**:
  - MktProxy: `logApiCall` success truyền `json_encode($result)` thay vì `null`
  - ZingProxy: tương tự
  - UpProxy: thêm `logApiCall(ACTION_API_CALL_ERROR)` trong catch (log duration + error message)
  - ProxyVn: tương tự
  - Đổi label user: PROCESSING → "Đang tạo proxy"
- **Files BE**: `MktProxyRotatingProcessor.php`, `ZingProxyRotatingProcessor.php`, `UpProxyStaticProcessor.php`, `ProxyVnRotatingProcessor.php`
- **Files FE**: `orderStatus.ts`

#### 13.90 Tối ưu tốc độ tải trang /home & /check-proxy

- **Vấn đề**: Trang /home và /check-proxy tải chậm, UX kém — do `getServerUserData()` gọi API `/me` blocking mỗi navigation (~200-500ms), NavigationProgress có 400ms delay nhân tạo
- **Sửa**:
  - **Bỏ blocking API call**: Loại `getServerUserData()` khỏi root layout, dùng `session.user` từ JWT trực tiếp (session callback đã chứa userData)
  - **Giảm navigation delay**: NavigationProgress timeout 400ms → 150ms
  - Thêm `loading.tsx` skeleton cho `/home` (feed + sidebar) và `/check-proxy` (form + table)
  - Thêm `optimizePackageImports` trong `next.config.ts` cho MUI, lucide-react, recharts, iconify
- **Files**: `[lang]/layout.tsx`, `NavigationProgress.tsx`, `home/loading.tsx` (mới), `check-proxy/loading.tsx` (mới), `next.config.ts`

#### 13.91 Multi-site: Bank info dynamic + site_mode context + menu conditional

- **Vấn đề**: Bank info hardcode trong 4 file FE → site con không dùng bank riêng được. `site_mode` chưa expose ra FE context. Menu admin giống nhau cho cả site mẹ/con.
- **Sửa**:
  - **Hook `useBankInfo`**: Fetch bank info từ `GET /api/get-bank-info`, fallback hardcode, staleTime 10 phút
  - **Xóa hardcode bank**: `bankInfo.ts` chỉ giữ `generateTransactionCode()`, xóa `getBankNumber()`
  - **3 dialog/page**: `RechargeInputDialog`, `QrCodeDisplayDialog`, `RechargePage` — dùng `useBankInfo()` thay BANK_INFO const
  - **BrandingContext**: Thêm `siteMode`, `isParent`, `isChild` (từ `data.site_mode`)
  - **useBrandingSettings**: Export type `SiteMode`, thêm `site_mode` vào interface
  - **VerticalMenu**: Ẩn admin "Đối tác" cho site con (`!isChild`)
- **Files**: `useBankInfo.ts` (mới), `bankInfo.ts`, `RechargeInputDialog.tsx`, `QrCodeDisplayDialog.tsx`, `RechargePage.tsx`, `BrandingContext.tsx`, `useBrandingSettings.ts`, `VerticalMenu.tsx`
- **Xem thêm BE**: `BE/DEVELOPER-GUIDE.md` → 15.18

#### 13.92 Admin Reseller Management — trang quản lý Reseller

- **Vấn đề**: Chưa có UI cho admin site mẹ tạo/quản lý reseller (role=2). ResellerService BE sẵn sàng nhưng không có endpoint/UI.
- **Sửa**:
  - **Hooks `useAdminResellers`**: 7 hooks (list, stats, create, update, toggleStatus, regenerateCredentials, adjustBalance)
  - **AdminResellerPage**: Page wrapper quản lý state modals
  - **TableReseller**: Bảng reseller + stats cards + inline dialogs (toggle status, adjust balance)
  - **ModalAddReseller**: Form tạo/sửa reseller (user mới/có sẵn + profile fields)
  - **ModalCredentials**: Xem/copy api_key, api_secret + regenerate credentials
  - **Route**: `/admin/resellers` — chỉ hiển thị trên site mẹ (`!isChild`)
  - **Menu**: Thêm "Quản lý Reseller" sau "Đối tác" trong VerticalMenu
- **Files**: `useAdminResellers.ts`, `AdminResellerPage.tsx`, `TableReseller.tsx`, `ModalAddReseller.tsx`, `ModalCredentials.tsx`, `page.tsx`, `VerticalMenu.tsx`
- **Xem thêm BE**: `BE/DEVELOPER-GUIDE.md` → 15.19

#### 13.93 Supplier credentials linh hoạt — thay đổi qua admin UI

- **Vấn đề**: Site con phải sửa `.env` + restart Laravel khi thay đổi supplier credentials. Không linh hoạt.
- **Sửa**:
  - **Hook `useSupplierSettings`**: GET/POST supplier credentials từ DB
  - **SiteSettingsForm**: Thêm section "Kết nối nhà cung cấp" (chỉ hiển thị khi `isChild`)
  - Nhập URL, API Key, API Secret → "Lưu & Test kết nối" → hiển thị kết quả test (OK + số dư hoặc lỗi)
  - Hiển thị nguồn credentials hiện tại (database / env)
- **Files**: `useSupplierSettings.ts` (mới), `SiteSettingsForm.tsx`
- **Xem thêm BE**: `BE/DEVELOPER-GUIDE.md` → 15.20

#### 13.95 API Docs — Getting Started + Cache invalidation + Session sync

- **Vấn đề**: Trang docs-api không có hướng dẫn sử dụng; api_key hiển thị sai (lấy từ session cũ, không đồng bộ khi regenerate); URL docs hardcode site mẹ thay vì dùng URL site hiện tại
- **Sửa**:
  - `ApiUsage.tsx`: thêm trang "Bắt đầu" (Getting Started) — Base URL, xác thực, quy trình 4 bước, ví dụ cURL, bảng giá trị mặc định. Đổi từ `useSession()` sang `useMyCredentials()` để luôn lấy api_key mới nhất từ DB
  - `apiDocsConfig.ts`: bỏ `NEXT_PUBLIC_API_DOCS_URL`, dùng `NEXT_PUBLIC_API_URL` (URL backend site hiện tại)
  - `siteConfig.ts`: `apiDocsUrl` giờ dùng `NEXT_PUBLIC_API_URL`
  - `auth.ts`: thêm xử lý `trigger === 'update'` trong jwt callback — gọi `/me` để sync userData (bao gồm api_key) khi client gọi `session.update()`
  - `CredentialsPanel.tsx`: gọi `updateSession()` sau regenerate key để sync session ngay lập tức
  - `ResellerController.php`: `quantity` default 1, `duration` chỉ chấp nhận 1/7/30 (default 1), `protocol` chỉ http/socks5 (default http)
  - Thêm section "Cache Strategy & Invalidation" vào dev guide (section 8) — bảng query keys, staleTime, invalidation map, quy tắc viết mutation
- **Files**: `ApiUsage.tsx`, `apiDocsConfig.ts`, `siteConfig.ts`, `auth.ts`, `CredentialsPanel.tsx`, `ResellerController.php`, `DEVELOPER-GUIDE.md`

#### 13.94 API Key cho mọi user — tab Profile mở cho tất cả

- **Vấn đề**: Tab "API Credentials" chỉ hiện cho reseller (role=2). Giờ api_key nằm trên bảng `users`, mọi user đều có thể tạo/dùng API key.
- **Sửa**:
  - `ProfilePage.tsx`: bỏ điều kiện `isReseller`, tab "API Key" hiện cho mọi user
  - `CredentialsPanel.tsx`: đơn giản hóa — chỉ hiển thị api_key + copy + regenerate. Xử lý trường hợp chưa có key (nút "Tạo API Key"). Bỏ các field reseller-specific (domain, company, status, IPs)
  - `useMyCredentials.ts`: interface `MyCredentials` chỉ còn `api_key`
  - `useAdminResellers.ts`: bỏ `api_key` khỏi `ResellerProfile` interface, thêm vào `AdminReseller`
  - `ModalCredentials.tsx`: đọc `reseller?.api_key` thay vì `profile?.api_key`
- **Files**: `ProfilePage.tsx`, `CredentialsPanel.tsx`, `useMyCredentials.ts`, `useAdminResellers.ts`, `ModalCredentials.tsx`
- **Xem thêm BE**: `BE/DEVELOPER-GUIDE.md` → 15.24

### 15/03/2026

#### 13.96 Admin tab Thanh toán — Bank + Pay2s + Telegram config

- **Vấn đề**: Site con thiếu UI cấu hình ngân hàng nhận tiền, pay2s webhook token, và Telegram notification channels.
- **Sửa**:
  - Thêm tab "Thanh toán" (index 5) trong `SiteSettingsForm.tsx` với 3 section: Ngân hàng, Pay2s, Telegram
  - Tạo hook `useBankSettings.ts` (GET/POST `/admin/bank-settings`) — lưu riêng bảng `banks`
  - Pay2s + Telegram dùng chung branding settings (lưu bảng `settings`)
  - Cập nhật `BrandingSettings` interface thêm 7 keys mới
  - Tab index "Nhà cung cấp" dịch từ 5 → 6
- **Files**: `SiteSettingsForm.tsx`, `useBankSettings.ts`, `useBrandingSettings.ts`
- **Xem thêm BE**: `BE/DEVELOPER-GUIDE.md` → 15.27

#### 13.97 ChildServiceFormModal — Thêm proxy attributes + Live preview card

- **Vấn đề**: Form thêm/sửa SP site con thiếu trường thuộc tính proxy (auth_type, bandwidth, rotation...) và admin không thấy được preview sản phẩm khi đang chỉnh.
- **Sửa**:
  - Thêm 7 trường proxy attributes: `auth_type`, `bandwidth`, `rotation_type`, `rotation_interval`, `pool_size`, `request_limit`, `concurrent_connections`
  - Trường rotating-only (rotation_type, rotation_interval, pool_size) chỉ hiện khi type='1'
  - Layout 2 cột: form (60%) + live preview card (40%) dùng `watch()` realtime
  - Preview card giống ProxyCard/PlanCard: gradient bar, tag chips, feature rows với icons, price footer, nút Mua ngay/Tạm ngừng
  - Dialog maxWidth đổi từ `md` → `lg`
  - Thêm fields vào cả 3 chỗ reset() + submitData
- **Files**: `ChildServiceFormModal.tsx`

### 29/03/2026

#### 13.98 Redesign UX cấu hình nhà cung cấp (ModalAddProvider)

- **Vấn đề**: Form cấu hình NCC 2573 dòng, 1 file duy nhất, tổ chức theo accordion rời rạc — admin không hiểu flow, không tự thêm NCC mới được.
- **Sửa**:
  - **Tách file**: 1 file 2573 dòng → ~15 file (types, serializer, sections, components, hooks)
  - **Vertical Tabs**: thay 6 accordion bằng 5 tab dọc bên trái (Cơ bản / Mua proxy / Xoay / IP WL / Gia hạn) + badge trạng thái (bật/tắt)
  - **Pipeline Steps**: tab "Mua proxy" chia 5 bước pipeline đánh số: Gọi API → Kiểm tra → Đọc proxy → Lưu data → Xử lý lỗi — mỗi bước có tiêu đề + mô tả
  - **Rotating/Static toggle**: gộp 2 accordion thành 1 tab với toggle switch
  - **Auto-suggest**: paste response mẫu → hệ thống tự nhận dạng format (array/object, success field, proxy format, ID...) → hiện gợi ý checkbox → admin click "Áp dụng"
  - **PipelineStepCard**: component wrapper có số bước, tiêu đề, mô tả, viền màu
  - Fix `toast.success` → `toast.info` (theo convention)
  - Tab content render lazy + ẩn bằng `display: none` (giữ form field registration)
- **Files**: `ModalAddProvider.tsx`, `ProviderFormTypes.ts`, `ProviderFormSerializer.ts`, `sections/BasicInfoSection.tsx`, `sections/BuyConfigSection.tsx`, `sections/RotateSection.tsx`, `sections/IpWhitelistSection.tsx`, `sections/RenewSection.tsx`, `components/FieldHint.tsx`, `components/PipelineStepCard.tsx`, `components/ResponseMappingTable.tsx`, `components/SavePreviewBox.tsx`, `components/ResponseDryRun.tsx`, `components/JsonPreviewPanel.tsx`, `hooks/useAutoSuggest.ts`

#### 13.99 Fix tắt toggle NCC Residential không lưu + không ghi lịch sử

- **Vấn đề**: Tắt toggle "NCC Residential" trong tab Residential của modal Sửa NCC → bấm Lưu → toggle vẫn bật khi mở lại, lịch sử cấu hình không có entry. Nguyên nhân: FE gửi `kind: undefined` khi tắt → `JSON.stringify` drop key undefined → payload không có `kind` → BE `array_merge($existing, $incoming)` giữ nguyên `kind: 'residential'` cũ → DB không đổi → `computeDiff` rỗng → không ghi `ConfigVersion`.
- **Sửa**: `kind: isResidential ? 'residential' : null` — `null` sống sót qua JSON.stringify, BE merge overwrite được. Tất cả consumer BE (8 chỗ) + FE (3 chỗ) đều đọc dạng `(kind ?? null) === 'residential'` → `null` tương đương không có key, backward compatible. `residential_endpoints` + `proxy_host_options` giữ nguyên khi tắt để bật lại không phải nhập lại.
- **Files**: `views/Client/Admin/Provider/ResidentialProviderSection.tsx`

#### 13.100 Nút "Cập nhật" footer modal NCC lưu luôn tab Residential (fix trap 2 nút lưu)

- **Vấn đề**: Modal Sửa NCC có 2 nút lưu: "Lưu cấu hình Residential" (trong tab) và "Cập nhật" (footer). Toggle residential là state cục bộ của section, KHÔNG nằm trong react-hook-form → admin tắt toggle rồi bấm "Cập nhật" footer → `buildApiConfig()` không chứa `kind` → thao tác bị vứt bỏ, không lưu, không có lịch sử. Fix 13.99 chỉ áp dụng cho nút trong tab.
- **Sửa**:
  - Section tách `buildConfig()` (validate dup domain + endpoints required + build 3 key `kind`/`proxy_host_options`/`residential_endpoints`) dùng chung cho cả 2 nút, expose lên parent qua prop `stateRef` (set mỗi render, clear khi unmount)
  - `ModalAddProvider.onSubmit`: nếu `residentialRef.current` tồn tại (= tab Residential đã mở) → gọi `build()` → fail thì toast + nhảy về tab 5, ok thì merge vào `payload.api_config`. Tab chưa mở → ref null → không đụng, BE merge giữ nguyên.
  - Tinh chỉnh: khi tắt toggle mà `kind` vốn không tồn tại → gửi `undefined` (drop) thay vì `null` → không tạo diff lịch sử thừa
- **Files**: `views/Client/Admin/Provider/ResidentialProviderSection.tsx`, `views/Client/Admin/Provider/ModalAddProvider.tsx`

#### 13.101 Redesign + tối ưu perf cấu hình deferred (Mua proxy) — fix select bị che + lag

- **Vấn đề**:
  - **UI**: Nhóm "Kết nối API" (mode deferred) select đầu `sm:2` quá hẹp → label "Cách truyền mã đơn" wrap 2 dòng, giá trị bị cắt bởi padding mũi tên 32px. Hàng tổng >12 cột → field cuối rớt dòng lộn xộn.
  - **Perf**: Modal lag cả 4 thao tác (gõ/đổi select/cuộn/mở). 2 gốc: (1) `BuyConfigSection` render **cả 2 pipeline rotating+static cùng lúc** (ẩn 1 bằng display:none) → mount ~16 Step + hàng trăm field ngay khi mở; (2) mỗi `Step*` gọi 4-7 `useWatch` ở đầu → đổi 1 select re-render toàn subtree ~20 field.
- **Sửa**:
  - **Lazy-render pipeline**: chỉ mount pipeline đã mở (`visitedTypes` Set), pipeline kia chờ user bấm. An toàn data nhờ RHF v7 `shouldUnregister=false` + `reset()` nạp sẵn cả 2 vào store → submit không mất. Giảm ~50% DOM lúc mở.
  - **Tách `DeferredFetchConfig` (memo) + 4 nhóm memo riêng** (`NhomKetNoiApi`/`NhomKiemTraResponse`/`NhomTrichXuat`/`NhomPhanTrang`), mỗi nhóm chỉ `useWatch` field điều khiển của chính nó → đổi select chỉ re-render nhóm liên quan. Gỡ 4 `useWatch` thừa khỏi `StepProxyExtract`.
  - **Redesign 4 nhóm thành card viền màu** (xanh/hổ phách/lục/tím) + icon + grid giãn cân: "Cách truyền mã đơn" `sm:2→3` (hết bị cắt label/value), Params mặc định xuống dòng riêng. (Nhóm Trích xuất ở mode `fields` 6 ô con wrap 4+2 — chấp nhận được, các ô đều cao bằng nhau.) Theo `feedback_config_ui_principles`.
  - Giữ NGUYÊN 100% tên field Controller (`fetch_proxies.*`) → backward compat `buildApiConfig`/`parseApiConfig`.
- **Files**: `views/Client/Admin/Provider/sections/BuyConfigSection.tsx`

#### 13.102 3 ô cấu hình UI cho residential config-driven (Phase 1)

- **Bối cảnh**: BE đưa Proxyma về config-driven deferred (BE 15.46). Cần 3 option mới trong UI để admin cấu hình, nếu không vào UI không thấy chỗ chọn.
- **Sửa**:
  - **Format proxy `auth_string`** (`user:pass@host:port` — residential): thêm `MenuItem` vào dropdown "Format proxy" của bước lấy proxy (`BuyConfigSection` → `NhomTrichXuat`).
  - **Nhãn "Bước dùng"** (`buy`/`fetch`) mỗi custom_field (`ServiceFormModal`): chỉ hiện khi residential. Thêm `stage` vào type `PurchaseOption` + serializer lưu (chỉ lưu khi `fetch`) + load (mặc định `buy`).
  - **"Giá theo số lượng"** (`multiply`/`package`) ở section Chế độ giá (`ServiceFormModal`): chỉ hiện khi residential (`isResidential`). State + UI + save vào `metadata.price_quantity_mode` (chỉ lưu khi `package`) + load + reset. KHÔNG nhầm với `pricing_mode` (fixed/per_unit) sẵn có.
- **Backward compat**: cả 3 đều giá-trị-mới / residential-only / lưu-khi-khác-mặc-định → SP + NCC cũ không đổi. Build compiled OK.
- **Files**: `views/Client/Admin/Provider/sections/BuyConfigSection.tsx`, `views/Client/Admin/ServiceType/ServiceFormModal.tsx`

#### 13.103 Combo location (Phase 2) + hiển thị rotating + total package (Phase 3)

- **Phase 2 — Combo builder + checkout**:
  - `ServiceFormModal`: thêm loại field `combo` (residential-only). Chọn combo → tự khai báo 3 thành phần (country→country_code, region→region_name, city→city) + `stage=fetch`. Builder: bảng các gói, mỗi gói nhập giá trị từng thành phần + cờ + tên → option `{key (tự sinh từ label), label, flag, values}`. Type `PurchaseOption` thêm `components` + option `values`. Save + load đầy đủ.
  - `CheckoutModal`: render `type=combo` thành **1 lưới card** (cờ + tên), click chọn key (bên trong tự bung country/region/city). Type customFields thêm `combo`/`values`/`components`.
- **Phase 3 — Hiển thị + total**:
  - `OrderDetail`: `isResidential=false` cố định → đơn residential render **bảng rotating** (mỗi proxy 1 dòng), bỏ `ResidentialPackageBox` (dead code).
  - `CheckoutModal` + `ProxyCard`: thêm prop `priceQuantityMode`; **total tính theo gói** (`package` → KHÔNG nhân số lượng) → khớp BE. Ô số lượng (`QuantityControl`) tự bật khi `max_quantity>1`.
- **Backward compat**: combo residential-only; `priceQuantityMode` mặc định `multiply` (× SL như cũ). Build compiled OK.
- **Files**: `views/Client/Admin/ServiceType/ServiceFormModal.tsx`, `components/checkout-modal/CheckoutModal.tsx`, `views/Client/HistoryOrder/OrderDetail.tsx`, `app/[lang]/(private)/(client)/components/proxy-card/ProxyCard.tsx`

---

### 07–12/06/2026

#### 13.104 Xoay proxy — 2 mode (thủ công mặc định + tự động khách bật) + IP gốc

- **Admin** `ServiceFormModal` mục "Chế độ xoay IP" (SP xoay): toggle `allow_manual`/`allow_auto` + `min_interval` (chu kỳ tối thiểu, sàn 60s) → `metadata.rotation`. Khai báo field IP gốc NCC ở `RotateSection` (`response.proxy_fields.real_ip`).
- **Khách** `OrderDetail`: mỗi proxy xoay có nút "Xoay / Cài đặt" → mở `ProxyDetailModal`: nút "Lấy proxy/Xoay IP ngay" (gọi `rotate-ip`) + đếm ngược cooldown, toggle "Tự động đổi IP định kỳ" + chọn chu kỳ (gọi `rotation-mode`), hiện "IP gốc (NCC)". Nút màu chủ đạo (brand). Modal mở cả khi đơn mới chưa có proxy. Thêm dòng "IP GỐC" trong bảng order_items.
- API docs (`apiDocsConfig`): sửa response rotate-ip/new/current khớp thực tế + thêm `real_ip`.
- **Files**: `Admin/ServiceType/ServiceFormModal.tsx`, `HistoryOrder/OrderDetail.tsx`, `OrderRotatingProxy/ProxyDetailModal.tsx`, `Admin/Provider/sections/RotateSection.tsx` + `ProviderFormSerializer.ts`/`ProviderFormTypes.ts`, `configs/apiDocsConfig.ts`

#### 13.105 Combo residential — bỏ "Nguồn dữ liệu" + redesign rõ ràng + toggle Card/Dropdown

- Bỏ hẳn picker "Nguồn dữ liệu" (api_tariffs/api_countries) + code chết dependent (api_regions/cities) — net −302 dòng. Field còn 2 băng: Thông tin field → Giá trị khách chọn. Di trú `display_type=country_flag` cho field country picker cũ (chống mất cờ ở checkout khi re-save).
- **Combo** redesign luồng 2 bước: nút "+ Gói vị trí (Combo)"; Bước 1 "Field gửi NCC" (components — thêm/✕ tuỳ ý, `key=param_name`, **bỏ "Mã cột" thừa**) + Bước 2 "Danh sách gói" (mỗi gói: cờ trong input + Value gửi NCC + preview "→ gửi NCC: key=value"). Combo ẩn "Param gửi NCC" cấp field.
- **Toggle hiển thị Card/Dropdown** (`display_type`): nhiều quốc gia → `ComboDropdown` gọn (list cờ+tên cuộn được) trong `CheckoutModal`; mặc định lưới thẻ cờ.
- Fix preview combo: không lọc gói theo `provider_value` (combo dùng flag/values) → preview hiện đúng cờ.
- **Files**: `Admin/ServiceType/ServiceFormModal.tsx`, `components/checkout-modal/CheckoutModal.tsx`

#### 13.106 Nạp tiền — nút mệnh giá hiện đầy đủ số tiền

- `RechargePage` + `RechargeInputDialog`: bỏ viết tắt `num/1000+'k'` → hiện `100.000đ` đầy đủ (khớp admin) — tránh nhầm "100k" thành 100đ.
- **Files**: `views/Client/Recharge/RechargePage.tsx`, `app/.../components/wallet/RechargeInputDialog.tsx`

#### 13.107 Fix hiển thị thông báo trang chủ — thu gọn theo text + toast

- `AnnouncementPost`: `isLong` đo theo **text thật** (strip thẻ HTML) thay vì độ dài HTML thô → không còn thu gọn "Xem thêm" sớm khi nội dung nhiều style/ảnh; bọc `useMemo`.
- Đổi `toast.success` → `toast.info` khi sao chép nội dung (đúng quy tắc không dùng toast.success).
- Đi kèm fix BE 15.50 (tên file ảnh editor unique) — hết lỗi "chọn ảnh mới hiện ảnh cũ" và đè chéo ảnh giữa các thông báo.
- **Files**: `app/[lang]/(private)/(client)/home/page.tsx`

#### 13.108 Quản lý users — thẻ thống kê số admin/user/reseller

- Thêm 3 thẻ thống kê phía trên bảng users: **Số admin** (UserCog, đỏ), **Số user** (UserCheck, xanh), **Số reseller** (Store, teal). Giữ thẻ "Tổng users". Lấy từ BE 15.51 (`admin_count`/`user_count`/`reseller_count`); interface `UserStats` thêm 3 field optional, đọc `?? 0`.
- **Files**: `views/Client/Admin/Users/TableUsers.tsx`, `hooks/apis/useAdminUsers.ts`

#### 13.109 SEO — robots.txt động + dọn sitemap

- **Vấn đề**: `public/robots.txt` tĩnh hardcode `Sitemap: https://mktproxy.com/...` (vỡ multi-site, site con sai domain); `Disallow: /admin/` KHÔNG khớp URL admin thật `/{lang}/admin/...` (có prefix ngôn ngữ) + `Allow: /vi/` còn chủ động cho phép → admin không bị chặn; `Disallow: /private/` vô tác dụng (route group). `sitemap.ts` liệt kê trang 404 (features/support/privacy/terms) và trang private (contact).
- **Sửa**: Xoá `public/robots.txt`, tạo `app/robots.ts` động — `baseUrl=NEXTAUTH_URL` (per-deployment, hết hardcode), chặn `/{locale}/admin/` sinh từ `i18n.locales` + `/admin/` + `/api/`, bỏ `/_next/` (cho Google render) và `/private/`, `Sitemap` theo baseUrl. `sitemap.ts` chỉ còn trang công khai tồn tại: about, cooperate, hotline, pricing, docs.
- Đã verify nội dung prerender thật (`.next/server/app/robots.txt.body`): đủ 5 dòng `/{locale}/admin/` + sitemap absolute.
- **Files**: `app/robots.ts` (mới), `app/sitemap.ts`, xoá `public/robots.txt`

#### 13.110 Quản lý users — ẩn reseller ở site con + thu gọn thống kê 1 hàng

- Ẩn thẻ "Số reseller" khi `isChild` (site con không có reseller) — dùng `useBranding().isChild`.
- Thu nhỏ `StatCard` (icon 34, padding gọn, value subtitle1) + đổi layout Grid2 → flex wrap 1 hàng cho toàn bộ thẻ (site con 6 thẻ gọn 1 hàng desktop). Gỡ import `Grid2` thừa.
- Đi kèm fix BE 15.52 (cột `affiliate_spent`) — trước đó stats lỗi 500 nên mọi thẻ về 0 trên site con.
- **Files**: `views/Client/Admin/Users/TableUsers.tsx`

#### 13.111 Affiliate — thu nhập tháng/tổng + admin cộng tiền affiliate

- **Trang affiliate user**: thay thẻ "Thu nhập tháng này" (đang hiển thị sai = tổng) → dùng `month` đúng; thêm thẻ "Thu nhập tổng" (`total`) + "Số dư affiliate" (`affiliate_balance`, ghi chú *chưa hỗ trợ rút*). Giữ thẻ Hoa hồng %.
- **Admin bảng Users**: nút "Cộng/trừ tiền affiliate" (icon Coins) mỗi user → `ModalAffiliateAdjust` (mirror modal số dư) → `useAdjustAffiliateBalance` → BE 15.53. Cột "Số dư AF" tự cập nhật.
- **Giao dịch**: thêm nhãn `CONG_HOA_HONG_AFFILIATE` = "Cộng hoa hồng (Admin)" ở `UserTransactionModal` + `constants/orderStatus.ts` (dùng chung client + admin).
- **Files**: `app/[lang]/(private)/(client)/affiliate/page.tsx`, `views/Client/Admin/Users/ModalAffiliateAdjust.tsx` (mới), `views/Client/Admin/Users/UsersPage.tsx`, `views/Client/Admin/Users/TableUsers.tsx`, `views/Client/Admin/Users/UserTransactionModal.tsx`, `hooks/apis/useAdminUsers.ts`, `constants/orderStatus.ts`

#### 13.112 Fix SEO title trang chủ không đổi theo cài đặt + thêm cn

- **Vấn đề**: Sửa "Title" ở tab Google & Quảng bá không đổi title hiển thị trên Google. Gốc: `(landing-page)/page.tsx` có `generateMetadata` riêng đè title của layout bằng `site_name - site_description`, **bỏ qua `seo_meta`**. Google hiện title trang chủ → seo_meta.title không bao giờ áp dụng cho trang chủ.
- **Sửa**: `generateMetadata` trang chủ nhận `params`, đọc `seo_meta[lang].title` (fallback `site_name - site_description` → tên → mô tả). description vẫn kế thừa từ layout (không bị đè).
- Thêm ngôn ngữ `cn` (中文) vào tab SEO (`SEO_LANGUAGES` + placeholder) — site có locale `cn` nhưng trước đó không sửa được SEO tiếng Trung. BE validate `seo_meta.*` (wildcard) nên không cần sửa BE.
- **Lưu ý**: title trên site đổi ngay sau lưu+revalidate; Google SERP cập nhật chậm (crawl lag) — dùng Search Console request indexing nếu cần nhanh.
- **Files**: `app/[lang]/(landing-page)/page.tsx`, `views/Client/Admin/SiteSettings/tabs/TabSeo.tsx`

#### 13.113 Fix meta description landing hiện literal {{appName}}

- **Vấn đề**: Description SEO trang Giới thiệu (và cooperate/hotline) hiện literal `{{appName}}` trên Google. Gốc: `generateMetadata` đọc chuỗi dictionary thô từ `locales/{lang}.json` chứa token i18next `{{appName}}`; i18n chỉ thay token khi render component, metadata SSR trả nguyên.
- **Sửa**: helper `interpolateAppName` thay `{{appName}}`/`{{{appName}}}` bằng `getServerBranding().site_name`; áp dụng vào title + description của 3 trang About/Cooperate/Hotline.
- **Files**: `utils/interpolateAppName.ts` (mới), `app/[lang]/(landing-page)/about/page.tsx`, `app/[lang]/(landing-page)/cooperate/page.tsx`, `app/[lang]/(landing-page)/hotline/page.tsx`

#### 13.114 Dashboard — thẻ tổng số dư + tổng số dư affiliate hiện tại

- Thêm hàng 2 thẻ KPI ngay sau ProfitHero: "Tổng số dư người dùng (hiện tại)" (`sum sodu`) + "Tổng số dư affiliate (hiện tại)" (`sum affiliate_balance`). Lấy từ BE 15.54 (`data.balances`).
- Snapshot hiện tại — ghi chú rõ "không phụ thuộc bộ lọc thời gian". `balances` optional + `?? 0` → an toàn khi BE chưa deploy.
- **Files**: `views/Client/Admin/Dashboard/SystemBalancesRow.tsx` (mới), `app/[lang]/(private)/(client)/admin/dashboard/page.tsx`, `hooks/apis/useFinancialReport.ts`

---

## 14. Known Issues — Danh sách vấn đề cần xử lý

> Tổng hợp toàn bộ vấn đề đã phát hiện qua review. Đánh dấu ✅ khi đã fix.

### CRITICAL — Ảnh hưởng trực tiếp đến đơn hàng / tiền

| # | Mô tả | File | Ghi chú |
|---|-------|------|---------|
| C1 | UpproxyPartner (rotating) **không gọi** `OrderHelper::saveOrderToRedis()` → đơn mãi PENDING, khách mất tiền | `UpproxyPartner.php` | Thiếu dòng push Redis sau commit transaction |
| C2 | ProxyVnRotating: nhánh `else` (status ≠ 100) return false **không gọi** `failOrderWithRefund` → đơn kẹt PROCESSING mãi | `ProxyVnRotatingProcessor.php:131` | Thêm `failOrderWithRefund` trước return |
| C3 | ProxyVnRotating: `$expired_at`/`$buy_at` tính ra nhưng **không lưu DB** | `ProxyVnRotatingProcessor.php:110-111` | Xóa 2 biến thừa hoặc lưu vào Order/ApiKey nếu cần |
| C4 | `getProxyCurrent`: access `$apiKey->api_key` (line 940) trước null check (line 972) → crash | `ProxyController.php:940` | Đổi null check lên trước |

### HIGH — Ảnh hưởng nghiệp vụ / data integrity

| # | Mô tả | File | Ghi chú |
|---|-------|------|---------|
| H1 | HomeProxy retry reuse partner order ID → gán **proxy trùng** cho ApiKey mới | `HomeProxyRotating/StaticProcessor` | Cần filter proxies đã gán khi retry, hoặc lưu offset |
| ✅ H2 | ~~ProxyVn, ZingProxy, UpProxy **không có idempotency** khi retry → mua trùng proxy bên đối tác~~ | 3 processor files | Fixed 13.83: `markPartnerCalled()` / `wasPartnerCalled()` cho tất cả processors |
| H3 | MktProxy: `formatResponseProxyV2($apiKeys[$index], ...)` pass **Model** thay vì string + Redis write trong DB::transaction | `MktProxyRotatingProcessor.php:84-85` | Đổi thành `$apiKeys[$index]->api_key`. Di chuyển Redis write ra ngoài transaction |
| H4 | ZingProxy: query ApiKey **2 nguồn** (`ApiKey::where()` + `$order->apiKeys`) — chưa fix như MktProxy | `ZingProxyRotatingProcessor.php:22,42` | Bỏ `ApiKey::where()`, dùng `$order->apiKeys` duy nhất |
| H5 | Config errors (Invalid template body, Missing ApiKey...) return false **không gọi** failOrderWithRefund → PlaceOrder safety net retry 3 lần vô ích | Tất cả processors | Dùng `failOrderWithoutRetry()` cho config errors |
| H6 | `handleProcessorFailure` log `from_status=processing` nhưng order có thể vẫn PENDING | `PlaceOrder.php:190` | Lấy `$order->status` thực tế thay vì hardcode |
| H7 | `finalizeOrder()` ghi MongoDB (`logOrderStatus`) trong DB::transaction → không rollback được | `BasePartner::finalizeOrder()` | Di chuyển log ra ngoài transaction hoặc dùng `DB::afterCommit()` |
| H8 | "All keys have proxies" shortcut không set `delivered_quantity` | `PlaceOrder.php:119-131` | Thêm `delivered_quantity = quantity` trong shortcut |

### MEDIUM — Logic/Data không đúng nhưng không mất tiền

| # | Mô tả | File | Ghi chú |
|---|-------|------|---------|
| M1 | UpproxyPartner: `$setupTime = null` → `price * null * quantity = 0` (đơn miễn phí) | `UpproxyPartner.php:25-38` | Thêm early return khi `$setupTime` null như các partner khác |
| M2 | Factory thiếu partner: `ProxyPartnerFactory` thiếu Upproxy, `ProxyStaticFactory` thiếu ProxyVN | 2 factory files | Thêm mapping vào factory |
| M3 | FetchPendingOrders recover stuck PROCESSING → không reset retry count → hao retry vô ích | `FetchPendingOrders.php:73` | Cân nhắc giữ nguyên retry hoặc trừ 1 khi recover |
| M4 | HomeProxyStaticProcessor: `$emptyApiKeys[$index]` truy cập trực tiếp, không bounds check | `HomeProxyStaticProcessor.php:166` | Thêm `?? null` + guard như các processor khác |
| M5 | ProxyVnRotating: `$itemFromApi['keyxoay']` không null check | `ProxyVnRotatingProcessor.php:119` | Thêm `$itemFromApi['keyxoay'] ?? null` + skip nếu null |
| M6 | ZingProxy: protocol luôn lưu `'HTTP'` dù user chọn socks5 | `ZingProxyRotatingProcessor.php:114` | Dùng `$firstApiKey->protocol` để set key trong `proxys` |
| M7 | `buyProxyStatic`: `days` chỉ validate `required`, thiếu `integer\|min:1\|max:30` | `ProxyController.php:303` | Thêm validation |
| M8 | UpproxyStaticPartner: hardcoded 30 ngày, bỏ qua `$dataBody['days']` | `UpproxyStaticPartner.php:40,61` | Dùng `$dataBody['days']` thay vì hardcode |
| M9 | `$bodyApi === null && json_last_error()` logic khó hiểu, null `api_body` lọt qua | Tất cả processors | Đổi thành check `empty($bodyApi)` rõ ràng hơn |
| M10 | HomeProxy processors: deep nested access (`$data['products'][0]['order']['id']`, `$proxyData['ipaddress']['ip']`...) không null-safe | `HomeProxyStatic/RotatingProcessor` | Thêm null check hoặc data_get() |
| M11 | ProxyVnRotating: `str_replace('&', '&&', $query)` → Guzzle có thể parse sai query string | `ProxyVnRotatingProcessor.php:69` | Verify với ProxyVN API docs, cân nhắc truyền array thay string |

### LOW — Code quality / edge cases hiếm

| # | Mô tả | File |
|---|-------|------|
| L1 | `str_shuffle + time()` trong batch insert loop → collision risk nhỏ trong cùng 1 giây | Tất cả Partner `buy()` files |
| L2 | `decodeBrokenJson` có thể mask lỗi JSON thật từ partner | `BasePartner.php:224-251` |
| L3 | Thiếu null check cho relationship chains (`$order->type_servi->partner`) | Tất cả processors |
| L4 | Dead code: UpProxyStaticProcessor check `status == failed` (PlaceOrder đã filter trước) | `UpProxyStaticProcessor.php:20-22` |
| L5 | UpProxyStaticProcessor: `$bodyApi ?? ''` rồi check `=== null` → dead code | `UpProxyStaticProcessor.php:24-28` |
| L6 | ProxyController: `getProxyRotating`, `getProxyNew`, `getProxyCurrent` switch thiếu `default` case → return null | `ProxyController.php` |
| L7 | Unused import `use Psr7\build` | `ProxyController.php:6` |
| L8 | HomeProxy processors: `$body`/`$durationMs` = null khi log success trên retry path | `HomeProxyRotating/StaticProcessor` |
| L9 | `stopwaitsecs=30` trong supervisor vs partner API có thể chạy >30s → worker bị kill giữa chừng | `orders-partner.conf:13` |

---

### 16/03/2026

#### 13.N+9 Xóa mock data khỏi Dashboard report hooks

**Vấn đề:** `useFinancialReport`, `useReconciliation`, `useOrderReportSummary`, `useOrderReportDetail` dùng `placeholderData: MOCK_*` → dashboard luôn hiển thị số mẫu (105.5M revenue, 986 đơn...) kể cả khi API trả data thật hoặc rỗng.

**Sửa:**
- Xóa toàn bộ mock data (~200 dòng) khỏi `useFinancialReport.ts` và `useOrderReport.ts`
- Xóa `placeholderData` khỏi 4 hooks
- Dashboard page: thêm loading state + null check thay vì fallback mock
- `ReconciliationHero`: bỏ fallback `MOCK_RECONCILIATION`, thêm loading state
- `OrderStatusReport`: bỏ fallback `MOCK_DETAIL.orders`, dùng `[]` khi chưa có data

**Files:** `useFinancialReport.ts`, `useOrderReport.ts`, `dashboard/page.tsx`, `ReconciliationHero.tsx`, `OrderStatusReport.tsx`

#### 13.N+10 Deposit history — cải thiện refresh

**Vấn đề:** `useDepositHistory` có `staleTime: 30s` và `refetchOnWindowFocus: false` → bảng lịch sử nạp tiền không tự cập nhật khi có giao dịch mới.

**Sửa:** Giảm `staleTime` xuống 10s, bật `refetchOnWindowFocus: true`

**Files:** `useDeponsitHistory.ts`

#### 13.N+11 LogModal — thêm action exception (lỗi hệ thống)

**Vấn đề:** BE giờ log exception chi tiết vào OrderLog (action=`exception`), FE chưa nhận diện action này.

**Sửa:** Thêm action `exception` vào `ACTION_LABELS` + `ACTION_STYLES` với icon Bug, label "Lỗi hệ thống", style đỏ đậm.

**Files:** `LogModal.tsx`

### Chưa review kỹ — Cần kiểm tra thêm

Các phần dưới đây nằm ngoài scope "flow mua proxy" nhưng có thể có vấn đề tương tự:

| # | Phần | Files chính | Cần check |
|---|------|-------------|-----------|
| R1 | **CheckProxyStatus** (logic hết hạn) | `CheckProxyStatus.php` | Có cover đủ status `in_use`, `in_use_partial`, `partial_refunded` không? Edge case khi expired_at null? |
| R2 | **Flow gia hạn proxy** (renew/extend) | `ProxyController` renew methods, Partner renew logic | Transaction safety, lock, tính giá gia hạn, update expired_at |
| R3 | **Admin retry/refund** | `SupportTicketController::retryPartialOrder`, `refundPartialOrder` | Race condition khi admin bấm 2 lần? Refund amount đúng chưa? |
| R4 | **getProxy\* endpoints** | `ProxyController::getProxyRotating/New/Current` | Null safety (C4 đã phát hiện 1), switch thiếu default (L6), cache invalidation |
| R5 | **Partner Services** | `HomeProxyService`, `ZingProxyService`, `MktProxyService`, `ProxyVnService` | Timeout config, retry logic, error handling, response parsing |
| R6 | **Affiliate commission** | `AffiliateController`, logic tính hoa hồng khi mua proxy | Tính đúng % chưa? Race condition trùng commission? |
| R7 | **Flow nạp tiền** (deposit/payment) | `BankQrController`, `DepositService`, pay2s webhook | Webhook idempotency, double-credit, QR expiry |
| R8 | **Dongtien recording** | Tạo record `dongtien` khi mua/gia hạn/refund | Có ghi đúng type, amount, balance before/after? Missing records? |

### 20/03/2026

#### 13.N Pricing System — FE Phase 5+6

**Sửa:**
- **Phase 5 — Admin UI:**
  - `ServiceFormModal`: thêm section "Chế độ giá" — chọn fixed/per_unit, nhập price_per_unit, cost_per_unit, time_unit
  - `TableServiceType`: nút "Giá riêng" ($) per row → mở `CustomPriceModal`
  - `CustomPriceModal`: CRUD giá riêng per user — chọn user, loại giá (cost_plus/fixed), preview realtime
  - `useCustomPrices.ts`: hook TanStack Query cho CRUD + preview API
- **Phase 6 — User UI:**
  - `CheckoutModal`: hỗ trợ per_unit mode — input số ngày/tháng, tính giá realtime
  - `ProxyCard`: hiện "từ Xđ/ngày" khi per_unit mode

**Files:** `ServiceFormModal.tsx`, `TableServiceType.tsx`, `CustomPriceModal.tsx`, `useCustomPrices.ts`, `CheckoutModal.tsx`, `ProxyCard.tsx`, `RotatingProxyPage.tsx`

#### 13.N+1 Fix: CheckoutModal chặn mua sai khi FE balance stale

**Vấn đề:** CheckoutModal check `sodu >= total` từ Redux để disable nút "Thanh Toán". Redux `sodu` chỉ refresh mỗi 30s → user nạp tiền xong vẫn bị chặn mua vì FE chưa cập nhật balance. UX rất tệ — user có tiền mà không mua được.

**Sửa:** Bỏ chặn mua dựa trên FE balance check. Warning "Số dư không đủ" vẫn hiện nhưng chỉ là cảnh báo tham khảo. BE là nơi quyết định cuối cùng (`lockForUpdate` + check `sodu` real-time). Nếu BE trả lỗi → FE hiện toast.

**Files:** `CheckoutModal.tsx`

### 21/03/2026

#### 13.N+2 Pricing 4 cấp — cost_discount_tiers UI + Provider markup per user

**Vấn đề:** Admin cần set chiết khấu giá gốc NCC theo khoảng ngày (cost_discount_tiers) và markup chung theo NCC per user (Cấp 2a).

**Sửa:**
- `ServiceFormModal`: thêm section cost_discount_tiers (nền vàng, chỉ hiện khi per_unit + có cost_per_unit)
- `useUserProviderPricing.ts`: hook CRUD cho user_provider_pricing
- `ProviderPricingModal`: modal CRUD markup NCC per user (thêm/sửa/xóa/toggle)
- `UsersPage` + `TableUsers`: thêm nút "Markup NCC" (icon Tags) vào cột thao tác

**Files:** `ServiceFormModal.tsx`, `useUserProviderPricing.ts`, `ProviderPricingModal.tsx`, `UsersPage.tsx`, `TableUsers.tsx`

### 31/03/2026

#### 13.N+3 Proxy Keys pages + Search server-side + Rotate config UI

**Sửa:**
- **Proxy Keys pages (MỚI)**: user (`/proxy-keys`) + admin (`/admin/proxy-keys`) — filter, search, copy, update IP whitelist
- **Menu**: user "Danh sách proxy", admin "Proxy Keys"
- **BuyConfigSection**: render cả 2 tab rotating/static (display:none), giữ form data khi switch
- **OrderDetailModal**: auto-show log panel, request payload/URL, `next_rotate_seconds`, trim trailing colons, hiện `allow_ips`
- **ServiceFormModal**: section "Tự động xoay IP" riêng biệt (switch + dropdown preset), nhóm thông số hiển thị tách biệt, `max_ips` config
- **ChildServiceFormModal**: dropdown preset xoay, label tiếng Việt
- **CheckoutModal**: nhập nhiều IP (comma), validate format + max_ips
- **History order + Admin orders**: search server-side, URL `?search=` param fill input

**Files:** `ProxyKeysPage.tsx`, `AdminProxyKeysPage.tsx`, `BuyConfigSection.tsx`, `OrderDetailModal.tsx`, `ServiceFormModal.tsx`, `ChildServiceFormModal.tsx`, `CheckoutModal.tsx`, `HistoryOrderPage.tsx`, `AdminOrdersPage.tsx`, `VerticalMenu.tsx`

#### 13.N+4 Fix nút Tìm kiếm + Period landing page đa ngôn ngữ

**Sửa:**
- **HistoryOrderPage**: thay `setTimeout(refetch)` bằng `queryClient.invalidateQueries` — luôn gọi server khi click. Thêm animation xoay (Loader2) + icon Search trên nút. Nút clear (X) cũng invalidate query
- **Landing page period i18n**: `period` chuyển từ `string` sang `Record<locale, string>`. Admin form hiện 5 input per locale (VI/EN/CN/KO/JA). `ProductsSection` đọc period theo locale hiện tại, fallback vi → ''. Backward compat: data cũ (string) tự migrate sang `{ vi: value }`
- **Type**: `useBrandingSettings.ts` thêm `period` vào `landing_pricing` type

**Files:** `HistoryOrderPage.tsx`, `SiteSettingsForm.tsx`, `ProductsSection.tsx`, `useBrandingSettings.ts`

#### 13.N+5 Params Mapping UI — biến chuẩn hệ thống trên Provider form

**Thêm:**
- **BuyConfigSection**: Step 6 "Params Mapping" — bảng map biến chuẩn (protocol, quantity, duration, username, password, allow_ips, auth_token, ip_version) sang param NCC. Dropdown cố định, value_map bảng 2 cột, default value, format cho array. Alert warning config cũ bị thay khi biến được map
- **ProviderFormTypes**: `ParamsMappingEntry` type, `STANDARD_VARIABLES` + `VARIABLE_FORMAT_OPTIONS` constants, field `params_mapping` + `params_mapping_enabled` trong `ApiConfigBuy`
- **ProviderFormSerializer**: parse value_map object→array (DB→form), build array→object (form→DB). Backward compat: NCC chưa có mapping → `params_mapping_enabled = false`

**Files:** `ProviderFormTypes.ts`, `ProviderFormSerializer.ts`, `BuyConfigSection.tsx`

### 01/04/2026

#### 13.N+6 Chuẩn hoá proxy object FE — utility thay inline logic

**Thêm:** `extractProxyValue()`, `extractProtocol()`, `getProxyString()` trong `protocolProxy.ts`
**Sửa:** 8 file hiển thị proxy dùng utility thay inline logic. Admin config labels đổi `loaiproxy` → `protocol`.
**Files:** `protocolProxy.ts`, `OrderProxyPage.tsx` (2 files), `ProxyDetailModal.tsx`, `OrderRotatingProxyPage.tsx`, `OrderDetail.tsx`, `OrderDetailModal.tsx`, `ProviderFormTypes.ts`, `BuyConfigSection.tsx`, `RenewSection.tsx`, `ServiceFormModal.tsx`

#### 13.N+7 Hoa hồng Affiliate — field cài đặt chung (01/04/2026)

**Thêm:** Field "Hoa hồng Affiliate (%)" vào tab Cài đặt chung trong trang Site Settings
**Files:** SiteSettingsForm.tsx

#### 13.N+8 Fix auth flash + cải thiện UX nạp tiền (01/04/2026)

**Sửa:** AuthGuard bỏ timer 800ms, dựa vào `wasAuthenticated` — đã login thì luôn giữ content, axios interceptor quyết định signOut khi BE xác nhận token chết. Hết lỗi "phải đăng nhập" flash.
**Sửa:** Form tên chuyển tiền: tiêu đề rõ nghĩa, warning box cảnh báo sai tên = không cộng tiền tự động, placeholder + helper hướng dẫn cụ thể.
**Files:** `AuthGuard.tsx`, `RechargePage.tsx`

### 20/04/2026

#### 13.N+9 Admin audit GEM1 tool — section trong InvestigationDrawer (chỉ site mẹ)

**Vấn đề:** Admin không có UI xem buy_token khách GEM1, trạng thái "đã nạp chưa / đã mua chưa", list đơn mua từ deposit — phải query DB thủ công.

**Thêm:**
- Section "GEM1 Tool" tự động hiện trong `InvestigationDrawer` khi BE trả `gem_info` (tức `bank_auto.deposit_type = 'gem1'`):
  - Badge trạng thái token: Sẵn sàng / Đã mua-hết hạn / Chưa CK / Lỗi Redis
  - Buy Token: ẩn mặc định, nút 👁 hiện, 📋 copy
  - TTL còn lại ("Còn Xh Ym" khi token ready, dựa `Redis.ttl()`)
  - Deposit info: mã CK + số tiền
  - List đơn đã mua: mã đơn, status, SL, tổng tiền
- Interface `GemInfo` + `GemAuditOrder` + field `gem_info: GemInfo | null` vào `InvestigateResult`

**BE song song (section 15.N+14):**
- `TransactionBankController::investigateFull` — thêm `buildGemInfo()` khi `bank_auto.deposit_type = 'gem1'`: Redis LLEN check token status, TTL, query orders từ `activity_log[gem_purchased].order_id`
- Routes `/api/add-transaction`, `/bank-auto-gem`, `/total-deposit`, `/buy/proxy`, `/gem-orders*` — bọc trong `if (config('site.is_parent'))` — site con không expose

**Files:** `InvestigationDrawer.tsx`, `useDepositManagement.ts`

#### 13.N+10 Admin OrderDetailModal — chọn số item/trang + cấu hình copy field + edit không reset page

**Vấn đề:**
- `pageSize: 5` hardcode → admin phải click next nhiều lần khi order nhiều proxy.
- Nút Copy chỉ copy `key`, không chọn field, không format — admin không chủ động.
- Edit `rotation_mode` hoặc sửa proxy inline → `invalidateQueries(['orderApiKeys'])` refetch → TanStack Table auto-reset `pageIndex` về 0.

**Thêm:**
- Dropdown "Hiển thị: 5/10/20/50/100" lưu `localStorage.order_items_per_page`.
- Nút "Cài đặt copy" mở editor:
  - **Simple mode**: checklist field (Key hệ thống, Key đối tác, IP, Port, User, Pass, proxy full ip:port:user:pass, IP:Port, User:Pass, Protocol, Hết hạn, Ngày mua/tạo, ID NCC, Order code NCC, Rotation mode, Status, IP whitelist) + sắp xếp thứ tự ▲▼ + separator dropdown (`:` `|` space tab `,` `;` `-` hoặc custom).
  - **Template mode**: viết format tự do như `{ip}:{port}@{user}:{pass}` — click placeholder để chèn.
  - Preview live row đầu tiên. Reset mặc định.
- Preset lưu `localStorage.order_items_copy_preset` — nhớ qua session.
- Nút Copy + Download dùng preset hiện tại.

**Sửa:**
- `useUpdateOrderItem` + `useUpdateItem`: `setQueriesData` patch item tại chỗ thay vì `invalidateQueries(['orderApiKeys'])` → giữ pagination.
- `autoResetPageIndex: false` trên `useReactTable` — phòng trường hợp data reference đổi.
- BE `admin/update-item` đã trả full item trong `data` → FE patch bằng response, không cần gọi lại.

**Files:** `OrderDetailModal.tsx`, `hooks/apis/useOrderItems.ts`, `hooks/apis/useOrders.ts`

#### 13.N+11 OrderDetail render Residential Package + DownloadProxyModal (20/05/2026)

**Bối cảnh:** NCC Proxyma bán residential proxy theo gói (1 đơn = 1 gói 1000 IP cùng port range 10000-10999, rotate tự động). BE chốt schema "Hybrid": 1 OrderItem chứa metadata gói (host, port range, login, password, traffic, days_left). OrderDetail.tsx hiện chỉ render table proxy (1 row = 1 IP) → không hợp residential.

**Detect kind:**
- `useApiKeys` hook attach thêm `_kind` (từ response BE `kind` field). Order residential → `_kind='residential'`.
- OrderDetail: `isResidential = apiKeysData._kind === 'residential' || apiKeysData._dataField === 'residential_package'`.
- Tab "Proxy" rẽ nhánh: residential render `<ResidentialPackageBox>`, static/rotating giữ table cũ.

**Thêm 2 component:**
- `ResidentialPackageBox.tsx`:
  - Card gradient header: tên gói (List #ID), country/region/city + tariff.
  - 2 box bên cạnh: thanh tiến độ dung lượng (LinearProgress màu theo % — xanh ≤60, vàng ≤80, đỏ >80) + Days left (đỏ nếu ≤3 ngày + chip "Sắp hết hạn").
  - Box credentials: host + port range (X-Y) + username + password (mask, click reveal). Mỗi field có nút Copy.
  - Sample proxy 1 dòng `{user}:{pass}@{host}:{port_start}` cho user copy nhanh.
  - Nút "Tải proxy list" mở `DownloadProxyModal`.
  - State "đang tạo proxy" khi `list_id` chưa có (stage 2 chưa xong) — hiện warning màu cam.

- `DownloadProxyModal.tsx`:
  - Format dropdown: 3 preset (`{user}:{pass}@{host}:{port}`, `{host}:{port}:{user}:{pass}`, `{host}:{port}@{user}:{pass}`) + Custom template tự nhập (biến `{host} {port} {user} {pass}`).
  - Range tabs: Tất cả (1000) / N proxy đầu / Theo port (custom start-end). Validate min/max trong port range gói.
  - File type radio: .txt (1 dòng/proxy) / .csv (host,port,user,pass).
  - Preview live 3 dòng đầu + chip "Tổng: N proxy".
  - Nút Copy tất cả (clipboard) + Tải file (Blob → download). Generate client-side, không tốn API.
  - Toast info (KHÔNG success — theo feedback no-success-toast).

**Sửa:**
- `useApiKeys` (`hooks/apis/useOrders.ts`): attach `_kind` từ response BE.
- `OrderDetail.tsx`: import `ResidentialPackageBox`, tính `isResidential` + `residentialMeta`, rẽ nhánh tab Proxy.

**Files:** `views/Client/HistoryOrder/ResidentialPackageBox.tsx` (mới), `views/Client/HistoryOrder/DownloadProxyModal.tsx` (mới), `views/Client/HistoryOrder/OrderDetail.tsx`, `hooks/apis/useOrders.ts`

#### 13.N+12 Mã giảm giá (voucher) — admin CRUD + ô nhập mã checkout (06/07/2026)

**Thêm:**
- `hooks/apis/useVouchers.ts` — `useAdminVouchers` (list), `useCreateVoucher`, `useUpdateVoucher`, `useDeleteVoucher`, `useVoucherCodes`, và `useValidateVoucher` (preview ở checkout). Gọi thẳng `/admin/vouchers` + `/voucher/validate` (baseURL đã là API root).
- Trang admin `admin/vouchers`: `TableVouchers.tsx` (list @tanstack/react-table: tên, loại mã, giảm, điều kiện đơn, lượt dùng, trạng thái tính toán active/inactive/expired/exhausted) + `ModalAddVoucher.tsx` (form tạo/sửa, field HIỆN theo ngữ cảnh: sàn/trần chỉ khi giảm %, mã cố định chỉ khi mã chung; edit chỉ sửa quy tắc, khoá field cấu trúc).
- Menu admin "Mã giảm giá" (icon TicketPercent) + quyền `admin.vouchers` trong `useRole`.

**Sửa `checkout-modal/CheckoutModal.tsx`** (ô nhập mã đã có stub sẵn):
- `handleApplyDiscount` gọi `useValidateVoucher` (code + serviceTypeId + quantity + duration) → hiện `discountAmount` + feedback xanh/đỏ inline.
- Reset mã khi đổi số lượng/thời hạn/sản phẩm (giá thay đổi → mã cũ không còn đúng).
- Summary thêm dòng "Giảm giá"; footer tổng cộng hiện giá gạch + `finalTotal`.
- `orderData` thêm `voucher_code` khi đã áp mã; BE tính lại + tiêu mã (authoritative).

**Convention:** không `toast.success` (dùng `toast.info`/inline); không hardcode màu nút (dùng `var(--primary-gradient)`).

**Lưu ý:** preview dùng giá từ `PricingService::getPrice` (BE) — khớp SP chạy GenericBuyProvider; SP provider-specific có thể lệch chút, số charge luôn đúng (BE authoritative).

**Files:** `hooks/apis/useVouchers.ts` (mới), `views/Client/Admin/Vouchers/{TableVouchers,ModalAddVoucher}.tsx` (mới), `app/[lang]/(private)/(client)/admin/vouchers/page.tsx` (mới), `components/checkout-modal/CheckoutModal.tsx`, `components/layout/vertical/VerticalMenu.tsx`, `hooks/useRole.tsx`

#### 13.N+13 Voucher — hiện mã trong bảng + modal "Xem mã" (06/07/2026)

**Vấn đề:** Tạo chiến dịch mã chung xong không thấy mã đâu (bảng không có cột mã, thiếu UI xem mã).
**Sửa:** Thêm cột "Mã" (mã chung hiện trực tiếp; mã riêng hiện mẫu + tổng số) + nút "Xem mã" (icon Eye) mở `ModalVoucherCodes` — mã chung hiện to + copy; mã riêng list + copy tất cả + tải .txt. Dùng `sample_code` từ index + `useVoucherCodes`.
**Files:** `views/Client/Admin/Vouchers/{TableVouchers,ModalVoucherCodes}.tsx` (modal mới), `hooks/apis/useVouchers.ts`

#### 13.N+14 Voucher — sửa/xoá điều kiện đơn không lưu được (06/07/2026)

**Vấn đề:** Sửa chiến dịch, XOÁ trắng điều kiện đơn (min/max) để bỏ điều kiện → không lưu (BE giữ giá trị cũ). Đổi sang giá trị mới thì OK, chỉ xoá là không được.
**Nguyên nhân:** `buildPayload` chỉ gửi field khi khác rỗng → để trắng = không gửi = BE `fill()` giữ nguyên. Verify qua tinker: gửi null tường minh thì xoá được.
**Sửa:** Luôn gửi field tuỳ chọn (min/max đơn, sàn/trần %, ngày) dạng `null` khi trống → xoá được điều kiện. Sàn/trần gửi null khi không phải giảm %.
**Files:** `views/Client/Admin/Vouchers/ModalAddVoucher.tsx`

#### 13.N+15 Voucher — đơn tối thiểu trống hiển thị "0đ" thay vì "—" (06/07/2026)

**Vấn đề:** Xoá đơn tối thiểu → lưu null → bảng hiện "—", khó hiểu (tưởng chưa lưu). User mong thấy 0.
**Sửa:** Đơn tối thiểu mặc định 0, trống = 0 (không null) — "từ 0đ" = không giới hạn dưới. Bảng luôn hiện "từ Xđ" (X=0 nếu trống) + "đến Yđ" nếu có max. Max vẫn null = không giới hạn trên. min=0 vẫn qua check (subtotal < 0 không bao giờ đúng).
**Files:** `views/Client/Admin/Vouchers/{TableVouchers,ModalAddVoucher}.tsx`

#### 13.N+16 Dọn lộ NCC trong tài liệu API (13/07/2026)

**Vấn đề:** Tài liệu API (hiển thị cho khách/đại lý tích hợp) lộ "nhà cung cấp"/"NCC" — vi phạm quy tắc giấu nguồn hàng. VD: "Xoay IP ngay — gọi sang nhà cung cấp lấy IP mới... không gọi NCC... IP gốc (exit) NCC trả về".
**Sửa:** Dọn 4 chỗ trong `apiDocsConfig.ts` (mô tả /proxies/new, /current, /rotate-ip + ví dụ 502): "gọi sang nhà cung cấp"→"đổi sang IP mới", "không gọi NCC"→"không đổi IP", "IP gốc NCC trả"→"IP gốc (IP thoát thực tế)", "Lỗi khi gọi nhà cung cấp"→"Xoay IP thất bại". Giữ nguyên nghĩa kỹ thuật (cooldown/second/real_ip).
**Files:** `src/configs/apiDocsConfig.ts`

#### 13.N+17 Hiện "IP hiện tại" (exit) đổi khi xoay + bỏ nhãn NCC (13/07/2026)

**Vấn đề:** Proxy xoay HomeProxy hiện cổng cố định → khách bấm xoay tưởng IP không đổi. Nhãn "IP gốc (NCC)" lộ nguồn hàng.
**Sửa:** ProxyDetailModal — `real_ip` (BE giờ trả IP exit thật) đổi nhãn "IP gốc (NCC):" → "IP hiện tại:" (đổi mỗi lần xoay → khách thấy rõ). Bỏ chữ "NCC".
**Files:** `src/views/Client/OrderRotatingProxy/ProxyDetailModal.tsx`

#### 13.N+18 Nút "làm mới IP hiện tại" trong modal proxy (13/07/2026)

**Vấn đề:** Modal cài đặt proxy (ProxyDetailModal) chỉ hiện IP lưu (cũ ở chế độ auto vì NCC tự xoay phía họ, mình không biết IP mới) + KHÔNG có nút refresh (trang OrderDetail thì có).
**Sửa:** Modal ping qua proxy (`POST /proxy/ping` → origin_ip) lấy IP THẬT hiện tại. Tự ping khi mở modal + nút ↻ "Làm mới IP hiện tại". Sau xoay tay set IP exit từ response. Bỏ 1 chỗ text lộ "nhà cung cấp".
**Files:** `src/views/Client/OrderRotatingProxy/ProxyDetailModal.tsx`

#### 13.N+19 Auto mode: hiện "IP mới sau X" thay nút xoay tay + cooldown (13/07/2026)

**Vấn đề:** Modal khi bật auto vẫn hiện nút "Có thể xoay sau Xs" (ngôn ngữ xoay tay) — sai ngữ cảnh.
**Sửa:** Auto ON → ẩn nút xoay tay, hiện "🔄 IP mới sau {mm:ss} · tự đổi mỗi {interval}" (đếm ngược lặp, BE trả `second` theo anchor+modulo). Hết chu kỳ tự nạp lại + ping IP mới. Auto OFF → nút xoay tay + cooldown như cũ.
**Files:** `src/views/Client/OrderRotatingProxy/ProxyDetailModal.tsx`

#### 13.N+20 Hiện "IP vừa đổi: cũ → mới" trong modal (cả 2 mode) (13/07/2026)

**Vấn đề:** Cần thấy IP trước/sau mỗi lần đổi (xoay tay hoặc auto tự đổi).
**Sửa:** State `prevIp` lưu IP ngay trước lần đổi. Xoay tay → prevIp = IP cũ, IP mới từ response. Auto hết chu kỳ → prevIp = IP cũ trước khi ping IP mới. Hiện dòng "↳ vừa đổi: <s>cũ</s> → mới" dưới "IP hiện tại", áp cho cả thủ công lẫn tự động.
**Files:** `src/views/Client/OrderRotatingProxy/ProxyDetailModal.tsx`

#### 13.N+21 Admin: xem số dư NCC trong dialog nạp tiền (14/07/2026)

**Vấn đề:** Nạp tiền NCC (HomeProxy) mà không thấy số dư hiện tại.
**Sửa:** Hook `useProviderBalance` (GET /provider-balance/{code}). Dialog nạp tiền tự lấy + hiện "Số dư hiện tại: X đ" + nút Làm mới. NCC không hỗ trợ → ẩn dòng (endpoint trả 422). Deposit HomeProxy qrCode giờ chuẩn hoá data URI ở BE.
**Files:** `src/hooks/apis/useProviders.ts`, `src/views/Client/Admin/Provider/TableProvider.tsx`

#### 13.N+22 Admin: tab "Giao dịch tại nhà cung cấp" (lịch sử thật HomeProxy) (14/07/2026)

**Sửa:** TransactionModal thêm 2 tab: "Giao dịch của tôi" (DB mình, cũ) + "Giao dịch tại nhà cung cấp" (API NCC thật, phân trang server-side). Hook `useProviderApiTransactions`. Bảng: Thời gian/Loại/Số tiền/Số dư sau/Trạng thái/Mã đơn + nút Trước/Sau. NCC không hỗ trợ → báo "chưa hỗ trợ".
**Files:** `src/hooks/apis/useProviders.ts`, `src/views/Client/Admin/Provider/{TransactionModal,TableProvider}.tsx`

#### 13.N+23 Fix khựng khi gõ TIẾNG VIỆT trong input controlled (14/07/2026)

**Vấn đề:** Gõ tiếng Việt (Unikey/IME) khựng ở nhiều ô (ticket, note...); gõ không dấu mượt. Nguyên nhân: IME bắn nhiều event/chữ → controlled input setState+re-render 3-5 lần/chữ. Không ô nào xử lý composition.
**Sửa:** Hook `useComposingInput(setValue)` — chỉ commit state khi compositionend (kết thúc gõ 1 chữ) → tiếng Việt 1 lần/chữ như không dấu. Áp cho: TicketDetailDialog (reply), CreditManualDrawer (reason, manualUserId). Sẽ rải tiếp các ô note khác.
**Files:** `src/hooks/useComposingInput.ts` (mới), `src/views/Client/SupportTickets/TicketDetailDialog.tsx`, `src/views/Client/Admin/DepositManagement/CreditManualDrawer.tsx`

#### 13.N+24 Trang nạp tiền hiện thanh chọn cách nạp theo quốc gia IP (01/10/2026)

**Bối cảnh (cả chặng, không chỉ phần FE):** BE thêm nạp tiền bằng crypto (Binance Pay, USDT/USDC
BEP20) song song với chuyển khoản ngân hàng. Đường ngân hàng được tách lõi cộng tiền dùng chung
(`DepositService::congVaoVi()`) để 2 đường không lệch mạch tiền — lưới an toàn ngân hàng viết TRƯỚC
khi tách, chạy lại vẫn xanh. 4 bảng mới ở BE cho crypto (`crypto_deposit_addresses`,
`crypto_deposits`, `binance_deposits`, `binance_pending`) — `crypto_deposits` khoá UNIQUE **ghép**
`(tx_hash, log_index)` chứ không khoá riêng `tx_hash`, vì một giao dịch trên chain có thể chứa nhiều
Transfer log (nhiều khách nhận tiền trong cùng 1 tx) — khoá riêng `tx_hash` sẽ chặn nhầm khách thứ 2
trong cùng tx, coi phần của họ là "trùng" trong khi là khoản tiền khác. Quốc gia khách đọc từ header
`CF-IPCountry` do Cloudflare gắn (`GeoIpService`) — **header này giả được** nếu request không thật sự
qua Cloudflare edge, nên KHÔNG dùng để bảo vệ thứ gì có giá trị, chỉ dùng để quyết định HIỂN THỊ; luật
"khách VN không thấy crypto" chặn Ở MÁY CHỦ (endpoint không trả field đó về, không phải FE tự ẩn).

**Việc FE (task này):** trang Nạp tiền gọi `GET /api/payment-methods` (mới) —
`{success, data:{methods:[{code,label,available,reason}]}}`. Khách VN nhận về đúng 1 phần tử
`bank_qr` (Chặng 1 crypto chưa nối Binance/BscScan nên chưa bật cho ai) → **giao diện y hệt trước
đây, không thanh chọn, không lệch layout** — chỉ vẽ thanh chọn khi `methods.length > 1`. Khách ngoại
(giả lập bằng cách tạm sửa BE trả `$ngoai = true` rồi hoàn lại) thấy 3 nút: `bank_qr` chọn được,
`binance_pay`/`usdt_bep20` bị `disabled` + `title`/nhãn phụ "— chưa mở" lấy đúng `reason` server trả
(`"Đang cấu hình, chưa mở"`) — không có nút nào đưa khách vào luồng crypto thật vì Chặng 1 chưa mở.
Phần QR ngân hàng hiện có được BỌC LẠI nguyên vẹn (chỉ hiện khi đang chọn `bank_qr`), không viết lại
nội bộ.

**Verify:** `tsc --noEmit` — 294 lỗi trước và sau khi sửa (không lỗi nào mới ở
`usePaymentMethods.ts`/`RechargePage.tsx`, đo bằng cách tạm bỏ 2 file ra rồi so). Chạy `npm run dev`
thật: máy dev không có header Cloudflare → coi như VN → trang hiện đúng y hệt luồng QR ngân hàng cũ,
0 thanh chọn. Bật tạm `$ngoai = true` ở `PaymentMethodController` (BE, hoàn lại ngay sau khi xem) để
xác nhận giao diện 3 nút + nút disabled thật sự không bấm được (Playwright timeout khi cố click nút
"chưa mở", đúng như kỳ vọng) + tooltip đúng lý do server trả.

**Files:** `src/hooks/apis/usePaymentMethods.ts` (mới), `src/views/Client/Recharge/RechargePage.tsx`


#### 13.N+25 Landing page bản mới `/[lang]/landing-v2` (chạy song song, chưa thay trang chủ) (08/12/2026)

**Thêm:** Port bản thiết kế `landing-page-v3.html` (ở thư mục workspace, ngoài repo FE) sang Next.js thành page riêng `/vi/landing-v2`. Landing cũ (`(landing-page)`: Header/Footer/Hero...) **không đụng**.
- Route group riêng `(landing-v2)` → không dùng layout/Header/Footer landing cũ; vẫn ăn root layout (providers, FloatingContact).
- CSS scoped: mọi selector dưới `.lp2`, class prefix `lp-` → không va bootstrap / `main.css` cũ. Màu brand = `var(--primary-color)` / `--primary-hover` (+ `color-mix` cho nền nhạt), không hardcode. Font Inter Tight + JetBrains Mono tải lúc chạy qua `<link>` (không dùng `next/font/google` vì Turbopack lỗi `NextFontGoogleFontFileReplacer` khi mạng chặn Google Fonts).
- Tên/logo từ `useBranding()`; mục Đại lý chỉ hiện site mẹ (`!isChild`); copy không nhắc "nhà cung cấp".
- Nút Đăng nhập/Bắt đầu mở `AuthModal` (đã đăng nhập → "Vào trang quản lý" `/home`); nút mua → `/proxy-tinh`, `/proxy-xoay`.
- Tabs sản phẩm (4 loại) + bảng so sánh, tabs tính năng, slider chạy ngang "Dùng được ngay với…" (CSS marquee, dừng khi rê chuột, máy bật giảm chuyển động vẫn chạy nhưng chậm hơn 48s/vòng), menu mobile (☰, Esc đóng), nút lên đầu trang (đặt bên trái FloatingContact).
- `robots: noindex` cho tới khi chốt thay trang chủ.
**Lưu ý:** giá, số liệu hero (50.000+, 99,8%...), danh sách quốc gia là SỐ MẪU trong `data.ts` — phải nối API giá thật trước khi thay trang chủ. Residential đang trỏ `/proxy-xoay` (cần xác nhận trang mua đúng).
**Files:** `src/app/[lang]/(landing-v2)/landing-v2/page.tsx`, `src/views/LandingV2/{LandingV2.tsx,data.ts,landing-v2.css}`

#### 13.N+26 Landing v2: logo ảnh + làm lại màu/nền (08/12/2026)

**Sửa:**
- Logo nav/footer dùng ảnh `logoIcon` + `logo` từ `useBranding()` như landing cũ (< 1200px chỉ icon, ≥ 1200px logo đầy đủ trên nền trắng bo góc; footer luôn logo đầy đủ), bỏ chữ tên bên cạnh.
- Màu: nút chính, chữ nhấn hero, tab đang chọn, số bước, icon cam kết/đại lý dùng `var(--primary-gradient)` (khớp logo cam) thay cho màu đỏ phẳng. Bỏ hết nền hồng nhạt (`color-mix` primary + trắng): nhãn section thành chữ in hoa + vạch gradient, ô icon nền xám ấm `--tile`, dấu tick tròn đặc màu brand.
- Nền tối thống nhất 1 tông `#0c0c0f` cho nav, hero, khung giá, khung đại lý, footer; hero chỉ còn 1 vệt sáng brand nhẹ (hết màu nâu đục navy + đỏ).
- Bảng so sánh: cột khuyên dùng nền trắng ngà + viền brand + nhãn "Khuyên dùng" (thay nền hồng/đầu cột đỏ đặc).
- Nhịp section: nền ấm `#f6f5f3` / trắng (Tính năng, Cam kết) / 1 dải tối (Cách mua); bỏ đường kẻ ngăn section; Vị trí có lưới chấm mờ. Tiêu đề section nhỏ lại ~15%.
**Files:** `src/views/LandingV2/{LandingV2.tsx,landing-v2.css}`, `DEVELOPER-GUIDE.md`

#### 13.N+27 Landing v2: bản đồ thế giới cho mục Vị trí (08/12/2026)

**Thêm:** Thay lưới 10 thẻ cờ bằng bản đồ thế giới dạng chấm (`WorldMap.tsx`): điểm vị trí màu brand có vòng sáng, rê chuột/focus hiện tooltip tên nước + nhà mạng/loại; Việt Nam luôn hiện nhãn. Hàng chip cờ bên dưới, rê vào chip thì sáng điểm tương ứng.
- Dữ liệu chấm `worldDots.ts` sinh 1 lần từ Natural Earth 110m land (public domain), phép chiếu equirectangular, 1 thẻ `<path>` (~20KB) — không tải ảnh ngoài. Vị trí điểm lấy từ `lat`/`lon` thêm vào `LOCATIONS` (`data.ts`).
**Files:** `src/views/LandingV2/{WorldMap.tsx,worldDots.ts,data.ts,LandingV2.tsx,landing-v2.css}`

#### 13.N+28 Landing v2: logo thật cho slider phần mềm + thanh toán (08/12/2026)

**Sửa:** Slider "Dùng được ngay với…" hiện logo thật của GoLogin, GemLogin, Hidemyacc, AdsPower, MoreLogin, Dolphin Anty, Multilogin, Chrome (thay ô chữ cái). Phần thanh toán dùng logo VietQR (chuyển khoản) và USDT (thay icon nét mảnh); Mã voucher giữ icon.
- Logo lấy từ favicon trang chính thức từng hãng, lưu local `public/images/landing/{tools,pay}/` (không gọi ra ngoài lúc chạy). Đường dẫn logo là phần tử thứ 3 của `TOOLS` (`data.ts`).
**Files:** `src/views/LandingV2/{data.ts,LandingV2.tsx,landing-v2.css}`, `public/images/landing/**`

#### 13.N+29 Landing v2: giá + thông số sản phẩm lấy từ API thật (08/12/2026)

**Sửa:** Bỏ giá mẫu trong `data.ts`. Giá, thời hạn, giao thức, xác thực, vị trí, nguồn IP của 4 nhóm tính từ `/get-proxy-static` + `/get-proxy-rotating` (dùng lại `useProxyStaticPlans` / `useProxyRotatingPlans` — cùng cache với trang mua, khách đăng nhập thấy giá riêng). Hiển thị qua `useTienTe().hien` (đổi VNĐ/USD/CNY như trang mua).
- Chia nhóm (`pricing.ts` `groupOf`): tĩnh + datacenter → Proxy tĩnh; tĩnh + residential → Residential theo IP (nút mua → `/proxy-tinh`); xoay có ô nhập GB (`price_driver`, unit GB) → Residential theo GB; xoay còn lại → Proxy xoay.
- Giá "từ": per_unit = `price_per_unit`/ngày; fixed = mốc `price_by_duration` rẻ nhất chia số ngày (giống ProxyCard); GB = `unit_price`/GB. KHÔNG tính giá sỉ `quantity_tiers` (landing hiện giá mua lẻ). Bỏ gói `is_purchasable=false` và tag ẩn (`Đóng`).
- Nhóm không có gói nào → ẩn tab + cột so sánh; API lỗi/rỗng → vẫn hiện 4 nhóm, giá ghi "Xem giá trong trang mua". Dòng bảng so sánh "Nguồn IP", "Băng thông", "Giá từ" tính từ dữ liệu; "Băng thông không giới hạn" chỉ hiện khi mọi gói trong nhóm `unlimited`.
**Files:** `src/views/LandingV2/{pricing.ts,data.ts,LandingV2.tsx}`, `DEVELOPER-GUIDE.md`

#### 13.N+30 Landing v2: menu mobile mất lề trái/phải (08/12/2026)

**Sửa:** `.lp-mnav` dùng `padding: 8px 0 20px` ghi đè lề ngang 20px của `.lp-wrap` → chữ menu + nút Đăng nhập/Bắt đầu dính sát mép màn hình. Đổi sang `padding-block`; link menu bỏ padding 4px để chữ thẳng hàng với logo và nội dung hero.
**Files:** `src/views/LandingV2/landing-v2.css`

#### 13.N+31 Landing v2: navbar chỉ hiện icon logo (08/12/2026)

**Sửa:** Navbar nền tối bỏ logo đầy đủ (chữ tối, phải bọc ô trắng → lạc lõng), chỉ hiện icon ở mọi kích thước (40px từ 981px trở lên). Site không có icon vẫn hiện logo đầy đủ (`.lp-always`). Footer giữ logo đầy đủ.
**Files:** `src/views/LandingV2/landing-v2.css`

#### 13.N+32 Landing v2: song ngữ vi / en (08/12/2026)

**Thêm:** Toàn bộ chữ của landing tách ra `src/views/LandingV2/i18n.ts` (dict `vi` + `en`, kiểu `LandingDict` bắt bản en đủ khoá như vi). Chọn theo `lang` của URL ngay từ server (`page.tsx` → `LandingV2 lang`) nên `/en/landing-v2` render tiếng Anh từ đầu, không nháy tiếng Việt như `react-i18next` (đổi ngôn ngữ sau mount). cn/ko/ja dùng bản tiếng Anh.
- `generateMetadata` theo ngôn ngữ (title, description, OG locale, `alternates.languages`).
- Nút đổi ngôn ngữ trên navbar (🌐 EN / VI, ẩn ≤980px) + dòng "Switch to English / Chuyển sang tiếng Việt" trong menu mobile.
- `data.ts` chỉ còn dữ liệu không phải chữ (key, icon, logo, cờ, toạ độ); quốc gia đổi sang `code`, tên/mô tả trong dict. Nhãn thông số ở `pricing.ts` (thời hạn, vị trí) nhận dict.
- Giá vẫn qua `useTienTe().hien` → khách xem /en mặc định USD nếu admin đã đặt tỷ giá, chưa đặt thì vẫn VNĐ.
**Files:** `src/views/LandingV2/{i18n.ts,LandingV2.tsx,data.ts,pricing.ts,WorldMap.tsx}`, `src/app/[lang]/(landing-v2)/landing-v2/page.tsx`

#### 13.N+33 Landing v2: nút lên đầu trang thẳng hàng với nút liên hệ nổi (08/12/2026)

**Sửa:** Nút lên đầu trang bị lệch xuống dưới/sang trái so với nút liên hệ nổi. Nguyên nhân: `src/app/[lang]/layout.tsx` nạp `(landing-page)/main.css` cho toàn site, trong đó `.floating-contact { margin-block-end: 100px }` đẩy cụm liên hệ lên 100px so với `FloatingContact.css`, còn nút lên đầu canh theo `bottom: 16px`. Ở trang landing-v2 ghim cứng vị trí `.floating-contact` (giữ đúng chỗ đang hiện) và tính nút lên đầu theo đó: canh tâm, cách 10px (desktop + ≤768px).
**Files:** `src/views/LandingV2/landing-v2.css`

#### 13.N+34 Landing v2: navbar nền trắng + sửa navbar không dính khi cuộn (08/12/2026)

**Sửa:**
- Navbar đổi sang nền trắng (trước là đen + chỉ icon): mỗi site có màu thương hiệu/logo khác nhau, nền đen không chắc hợp. Nền trắng hiện được logo đầy đủ (chữ tối) không cần ô bọc; site không có logo đầy đủ thì hiện icon. Chữ menu, nút "Đăng nhập", nút EN/VI, nút menu mobile và menu mobile đổi sang tông sáng. Footer vẫn nền tối + logo trên ô trắng.
- Navbar `position: sticky` thực ra không dính khi cuộn: `.lp2 { overflow-x: hidden }` và `body { overflow: hidden auto }` (CSS toàn site) biến phần tử thành vùng cuộn riêng. Đổi `.lp2` sang `overflow-x: clip`, và ở trang này `body:has(.lp2) { overflow-x: clip; overflow-y: visible }` (!important vì rule toàn site). Đã kiểm tra không phát sinh cuộn ngang (1440px, 390px).
**Files:** `src/views/LandingV2/landing-v2.css`

#### 13.N+35 Landing v2: hero cao đủ một màn hình (08/12/2026)

**Sửa:** Màn đầu (1440×900, 1920×1080) lộ dải nền sáng của mục Sản phẩm bên dưới dải stats. Desktop (≥981px) hero `min-height: min(100svh - 68px, 1200px)`, nội dung căn giữa, dải stats nằm sát đáy. Màn thấp (1366×768) và mobile nội dung vốn cao hơn màn hình nên không đổi.
**Files:** `src/views/LandingV2/landing-v2.css`

#### 13.N+36 Landing v2: gợi ý cuộn, hiện dần khi cuộn, thanh mua nhanh mobile, kiểm tra proxy mini (08/12/2026)

**Thêm:**
- Gợi ý cuộn ở đáy hero (desktop, mũi tên nhấp nhô, bấm tới #products).
- Hiện dần khi cuộn: JS gắn `.lp-reveal` cho các khối con của `.lp-wrap` nằm dưới màn hình lúc tải (khối đã thấy để yên), IntersectionObserver thêm `.lp-in`; trễ lệch nhau 70ms. Tắt khi bật giảm chuyển động.
- Thanh mua nhanh dính đáy (≤980px): "Proxy tĩnh từ … / Mua ngay" (giá thật), hiện khi đã qua hero, ẩn khi tới footer.
- Mục "Kiểm tra proxy ngay tại đây" (`CheckProxyMini.tsx`, giữa Vị trí và Cách mua): 1 proxy + HTTP/SOCKS5, hiện trạng thái, IP thoát, độ trễ, định dạng; link "Kiểm tra hàng loạt" → /check-proxy. Dùng `useProxyCheck` (POST /proxy/check-batch, BE nằm trong auth:api) → khách chưa đăng nhập bấm thì mở hộp đăng nhập, proxy đã dán vẫn giữ. Lỗi từ BE là tiếng Việt → bản en hiện câu chung.
- Chữ vi/en: `hero.scroll`, `mbar`, `check` trong i18n.ts.
**Files:** `src/views/LandingV2/{LandingV2.tsx,CheckProxyMini.tsx,i18n.ts,landing-v2.css}`

#### 13.N+37 Landing v2: admin sửa chữ ở các mục trên trang (10/12/2026)

**Thêm:**
- Cài đặt site → tab Landing Page → nút chuyển "Landing mới (/landing-v2)" | "Landing cũ (trang chủ)". Landing mới: chọn ngôn ngữ (VI / EN — EN dùng cho cả cn/ko/ja), các mục xếp dạng gập mở: Hero (dòng nhỏ, tiêu đề 2 phần, mô tả, 2 nút), tiêu đề + mô tả của Sản phẩm / Kiểm tra proxy (+ các ý) / Tính năng / Vị trí / Cách mua / Cam kết / Đại lý (chỉ site mẹ) / Hỏi đáp (+ sửa, thêm, xoá, đổi thứ tự câu hỏi), dải công việc, tiêu đề tích hợp, thanh toán, chân trang, thanh mua mobile.
- Ô trống = chữ mặc định (hiện mờ trong ô); có nút về mặc định từng ô / cả mục; chip "Đã sửa N". "Xem trước" mở `/{lang}/landing-v2?preview=1`, đọc nội dung chưa lưu từ sessionStorage `landing_v2_preview`. Lưu bằng nút Lưu chung (gửi `landing_v2` đã bỏ ô trống — `cleanContent`).
- `content.ts`: danh sách ô sửa được (`CONTENT_GROUPS`, khoá = đường dẫn trong i18n.ts nối bằng ':'), `applyContent()` ghép vào từ điển (copy nông theo đường dẫn, giữ các hàm). LandingV2 lấy `landing_v2` từ `useBranding()` (layout đã nạp sẵn từ server → không nháy chữ). Thêm ô mới: chỉ cần thêm vào `CONTENT_GROUPS`.
- `hero.protocols` ("IPv4 / IPv6 · HTTP / SOCKS5") chuyển vào từ điển để sửa được.
**Files:** `src/views/LandingV2/{content.ts (mới),LandingV2.tsx,LandingHero.tsx,i18n.ts}`, `src/views/Client/Admin/SiteSettings/tabs/{LandingV2ContentSection.tsx (mới),TabLandingPage.tsx}`, `src/views/Client/Admin/SiteSettings/SiteSettingsForm.tsx`, `src/hooks/apis/useBrandingSettings.ts`, `src/app/contexts/BrandingContext.tsx`
**Cần BE:** 15.N+106 (khoá `landing_v2`). BE chưa deploy thì vẫn bấm Lưu được nhưng phần Landing v2 không được lưu (BE cũ bỏ qua khoá lạ).


#### 13.N+38 Landing v2: dải số liệu dưới hero, admin sửa được (10/12/2026)

**Thêm:**
- Dải 4 số liệu ở đáy hero (`hero.stats` trong i18n.ts: [con số, mô tả]). Desktop 4 cột có vạch ngăn, vừa màn đầu 1440×900 (bớt đệm dưới `.lp-hero-in` khi có dải); ≤760px 2×2.
- ⚠️ Số mặc định là **số mẫu** (5.000+ khách, 1,2 triệu+ proxy, 99,9%, 24/7) → thay bằng số thật ở Cài đặt site → Landing Page → Landing mới → Hero → "Dải số liệu dưới hero".
- `content.ts`: kiểu ô `faq` đổi thành `pairs` dùng chung (cấu hình `pair: {a, b, longB, max, addLabel}`) cho Hỏi đáp và dải số liệu. Dữ liệu đã lưu không đổi dạng ([a, b][]), BE không cần sửa.
**Files:** `src/views/LandingV2/{LandingHero.tsx,i18n.ts,content.ts,landing-v2.css}`, `src/views/Client/Admin/SiteSettings/tabs/LandingV2ContentSection.tsx`

#### 13.N+39 Landing v2: bổ sung những gì đối thủ có — bảng giá, đánh giá, thanh khuyến mãi, SEO (10/12/2026)

So sánh 5 đối thủ (Proxyv6, TMProxy, 9Proxy, Decodo, IPRoyal) → thêm phần landing còn thiếu.
**Thêm:**
- Mục **Bảng giá theo thời hạn** (`#pricing`, sau Sản phẩm) + link "Bảng giá" trên menu. Cột 1 / 7 / 30 ngày (30 ngày tô "Tiết kiệm nhất"), giá lẻ thấp nhất cho 1 proxy, kèm "≈ x / ngày"; Residential GB hiện "từ x / GB". `pricing.ts → durationPrices()`: fixed = mốc `price_by_duration` đúng số ngày; per_unit = `price_per_unit × số đơn vị` chỉ khi số ngày chia hết cho đơn vị (gói tháng không hiện 1/7 ngày). Hàng không có giá nào thì ẩn. Mobile: mỗi hàng thành 1 thẻ (nhãn cột từ `data-label`). Bảng tải giá phía client như phần Sản phẩm.
- Mục **Đánh giá khách hàng** (trước Hỏi đáp): mặc định rỗng → ẩn; admin nhập [người đánh giá, nội dung] (tối đa 9).
- **Thanh khuyến mãi** trên cùng (nền tối): chữ + link tuỳ chọn; trống = ẩn. Link `/x` tự thêm `/lang`; link ngoài chỉ nhận `https://` (mở tab mới).
- Admin sửa thêm: SEO (tiêu đề, mô tả), thanh khuyến mãi, bảng giá (tiêu đề, ghi chú), dòng mô tả từng quốc gia trên bản đồ (vd "12.000+ IP · Viettel"), đánh giá.
- **SEO** (`page.tsx`): tiêu đề/mô tả đọc nội dung admin phía server (`getServerBranding` + `applyContent`); mặc định có từ khoá ("Mua proxy tĩnh, proxy xoay & Residential giá rẻ | {tên site}"); canonical + hreflang vi/en/x-default; og:image + twitter từ `og_image_url`; JSON-LD `Organization` (logo, email, SĐT, mạng xã hội) + `WebSite` + `FAQPage` (lấy đúng câu hỏi đang hiện, có cả bản admin sửa). Vẫn `noindex` cho tới khi thay trang chủ.
**Files:** `src/app/[lang]/(landing-v2)/landing-v2/page.tsx`, `src/views/LandingV2/{LandingV2.tsx,pricing.ts,content.ts,i18n.ts,landing-v2.css}`

#### 13.N+40 Landing v2: nhãn % giảm giá trong bảng giá theo thời hạn (10/12/2026)

**Thêm:** ô 7 / 30 ngày hiện nhãn xanh "−x%" khi rẻ hơn thuê từng ngày. `durationPrices()` trả `{ v, off }`: `off` = 1 − giá kỳ / (giá 1 ngày × số ngày) của **chính gói** đang có giá rẻ nhất ở ô đó (làm tròn xuống, < 5% thì bỏ). Không so giá 1 ngày của gói này với giá dài ngày của gói khác (thổi phồng %); gói per_unit (giá tuyến tính) và gói không bán 1 ngày → không nhãn. Dữ liệu prod 10/12: chỉ Proxy xoay có nhãn (7 ngày −37%, 30 ngày −53%, gói "Proxy Rotate VN").
**Files:** `src/views/LandingV2/{pricing.ts,LandingV2.tsx,i18n.ts,landing-v2.css}`

#### 13.N+41 Blog tĩnh — bài viết là file Markdown trong repo, không DB (10/12/2026)

**Thêm:**
- Trang `/{vi|en}/blog` (danh sách, lọc theo chủ đề phía client — HTML server có đủ mọi bài) và `/{vi|en}/blog/<slug>` (bài viết: breadcrumb, mô tả, ngày/cập nhật/phút đọc, mục lục dính bên trái khi ≥ 3 mục — mobile gập lại trên đầu, tag, khung kêu gọi mua → /proxy-tinh + /check-proxy, 3 bài liên quan cùng chủ đề). `/cn|ko|ja/blog…` chuyển về `/en/…`; slug lạ → 404.
- Nội dung: `src/content/blog/{vi,en}/<slug>.md` (frontmatter: title, description, date, updated, category, tags, cover, translation, draft). Hướng dẫn viết bài: `src/content/blog/README.md`. `{{brand}}` → tên site (site con hiện tên mình). Bài `draft: true` chỉ hiện ở dev. 6 bài đầu: 4 vi (proxy tĩnh, proxy xoay, cài proxy vào antidetect, residential theo IP/GB) + 2 en (bản dịch 2 bài đầu).
- `src/libs/blog.ts` (server-only): đọc file bằng `gray-matter`, render `marked` (GFM) — h1 trong bài hạ thành h2, h2/h3 có id không dấu cho mục lục, link ngoài `target=_blank rel=nofollow`, ảnh lazy, bảng bọc cuộn ngang. Production cache nội dung file trong bộ nhớ. ⚠️ Layout gốc `[lang]/layout.tsx` gọi `headers()` nên trang render động phía server (không xuất HTML tĩnh lúc build) — nhưng không gọi DB/API ngoài branding đã cache.
- SEO: title/description/keywords theo bài, canonical, hreflang nối bản dịch qua `translation`, OG `article` (published/modified time, ảnh bìa hoặc og_image site), JSON-LD `BlogPosting` + `BreadcrumbList` (bài) và `Blog` (danh sách); sitemap thêm /blog + từng bài (lastModified = updated || date).
- Giao diện dùng lại landing-v2 (`.lp2`: navbar trắng, nút, footer tối) + `src/views/Blog/blog.css` (lpb-*). Tách `PageChrome` (font + reset chiều cao trang) và `BrandLogo` ra `src/views/LandingV2/shared.tsx` để landing và blog dùng chung. Footer landing-v2 thêm link Blog.
- Thư viện mới: `marked@18`, `gray-matter@4`.
**Files:** `src/libs/blog.ts`, `src/content/blog/**`, `src/app/[lang]/(blog)/blog/{page.tsx,[slug]/page.tsx}`, `src/views/Blog/{BlogShell,BlogList,PostCard}.tsx`, `src/views/Blog/{i18n.ts,blog.css}`, `src/views/LandingV2/{shared.tsx (mới),LandingV2.tsx,i18n.ts}`, `src/app/sitemap.ts`, `package.json`

#### 13.N+42 Blog: thêm 7 bài chủ đề Mạng xã hội (10/12/2026)

**Thêm** (chủ đề `Mạng xã hội` / `Social media`):
- vi: `proxy-cho-facebook`, `proxy-cho-tiktok`, `proxy-cho-instagram`, `proxy-cho-youtube`, `quan-ly-nhieu-tai-khoan-mang-xa-hoi` (checklist 10 điểm).
- en: `proxy-for-facebook`, `proxy-for-tiktok` (bản dịch, nối qua `translation`).
- Hướng nội dung: quản lý nhiều tài khoản hợp lệ (shop, agency), giữ IP ổn định, bảo mật (2FA, phân quyền); mỗi bài có đoạn nhắc tuân thủ chính sách nền tảng + link chính sách chính thức (đã kiểm tra 200). Không hướng dẫn lách luật, không số liệu bịa. Các bài liên kết chéo nhau + tới /proxy-tinh, /proxy-xoay, /check-proxy (đã kiểm tra 15 link nội bộ đều 200).
**Files:** `src/content/blog/vi/*.md`, `src/content/blog/en/*.md`

#### 13.N+43 Blog: ảnh bìa cho 13 bài + ghi nguồn ảnh (10/12/2026)

**Thêm:**
- 9 ảnh bìa `public/images/blog/<slug-vi>.webp` (1600×900, WebP, 10–211 KB), nguồn Unsplash giấy phép miễn phí (đã lọc bỏ Unsplash+). 4 bài en dùng chung ảnh với bản vi.
- Frontmatter mới: `coverAlt` (alt ảnh, mặc định = title), `coverCredit` + `coverCreditUrl` (chỉ nhận https) → trang bài hiện `<figure>` + dòng ghi nguồn nhỏ bên phải dưới ảnh, link `nofollow`. Ảnh có `width/height` để tránh nhảy layout. OG image của bài = ảnh bìa (URL tuyệt đối).
- README blog: thêm mục quy tắc ảnh bìa.
**Files:** `src/libs/blog.ts`, `src/app/[lang]/(blog)/blog/[slug]/page.tsx`, `src/views/Blog/{PostCard.tsx,blog.css}`, `src/content/blog/**`, `public/images/blog/*.webp`

#### 13.N+44 Landing v2: phương thức thanh toán chuyển xuống footer (10/12/2026)

**Sửa:**
- Bỏ khối "Phương thức thanh toán" riêng sau FAQ (3 ô, chiếm chỗ, trông trống trước footer). Thay bằng dòng nhỏ trong cột thương hiệu của footer: 2 chip VietQR "Chuyển khoản ngân hàng" + USDT "USDT qua Binance" (mô tả phụ hiện khi rê chuột).
- Bỏ "Mã voucher" khỏi mục này — là ưu đãi, không phải phương thức thanh toán. Tiêu đề vẫn sửa được trong admin (trường `pay:title`).
**Files:** `src/views/LandingV2/LandingV2.tsx`, `src/views/LandingV2/landing-v2.css`

#### 13.N+45 Landing v2: logo USDT theo công tắc nạp crypto + quốc gia khách (11/12/2026)

**Sửa:**
- Chip thanh toán ở footer không còn cố định: VietQR theo công tắc nạp QR ngân hàng, USDT theo luật y hệt màn nạp tiền — crypto đang mở VÀ (khách nước ngoài theo header `CF-IPCountry` HOẶC admin bật "hiện crypto cho khách VN"). Không biết quốc gia → coi như VN. Cả hai tắt → ẩn cả dòng.
- Khi USDT ẩn: bỏ "USDT" khỏi bước "Nạp tiền tự động" và câu FAQ "Thanh toán bằng cách nào?" (kể cả JSON-LD FAQPage). Câu FAQ admin đã tự sửa thì giữ nguyên.
- Cờ lấy từ `get-settings` → `thanh_toan_hien_thi` (BE 15.N+107), tính ở server page (`landing-v2/page.tsx`) rồi truyền prop `pay` xuống `LandingV2`. BE chưa deploy (chưa có cờ) → ngân hàng hiện, USDT ẩn.
**Files:** `src/views/LandingV2/pay.ts` (mới), `src/views/LandingV2/{LandingV2.tsx,i18n.ts}`, `src/app/[lang]/(landing-v2)/landing-v2/page.tsx`, `src/hooks/apis/useBrandingSettings.ts`

#### 13.N+46 Trang Home (/[lang]/home): đa ngôn ngữ i18n (21/12/2026)

**Sửa:**
- Bỏ toàn bộ chữ tiếng Việt cứng trong trang Home, chuyển sang `t()` (react-i18next): nhãn loại thông báo, thời gian "x phút trước", modal thông báo (Trước/Tiếp/Đóng, "Không hiển thị trong 30 phút"), Xem thêm/Chia sẻ, sidebar hỗ trợ + video, banner chào + 4 ô truy cập nhanh.
- Ngày đầy đủ (>7 ngày) format theo ngôn ngữ hiện tại (vi-VN/en-US/zh-CN/ko-KR/ja-JP) thay vì luôn vi-VN.
- Key mới `homePage.*` trong cả 5 file locale (vi, en, cn, ko, ja).
**Files:** `src/app/[lang]/(private)/(client)/home/page.tsx`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+47 Trang Kiểm tra proxy (/[lang]/check-proxy): đa ngôn ngữ i18n (21/12/2026)

**Sửa:**
- Form + bảng kết quả (`CheckProxyForm`, `CheckProxyTable`) chuyển hết chữ cứng sang `t()`: nhãn ô, gợi ý, lỗi validate (yup message giờ là key i18n, dịch ở `helperText`), tiến trình, nút, header cột, chip trạng thái/ping, phân trang, toast sao chép, cảnh báo export. Dùng chung cho cả trang public `check-proxy`.
- Bảng dựng lại cột khi đổi ngôn ngữ (`useMemo` theo `i18n.language`). Sửa luôn chữ sai "Kích cỡ trang linh" → "Kích cỡ trang".
- `useProxyCheck`: lỗi "Không gọi được máy chủ kiểm tra" dịch theo ngôn ngữ hiện tại.
- Key mới `checkProxyPage.*` trong 5 file locale (vi, en, cn, ko, ja).
- Còn lại: lý do lỗi từng proxy ("sai mật khẩu", "quá thời gian chờ"…) do BE `ProxyCheckService` trả về tiếng Việt, chưa dịch.
**Files:** `src/views/Client/CheckProxy/{CheckProxyForm,CheckProxyTable}.tsx`, `src/hooks/apis/useProxyCheck.ts`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+48 Trang Lịch sử đơn hàng (/[lang]/history-order): đa ngôn ngữ i18n (21/12/2026)

**Sửa:**
- `HistoryOrderPage`: tiêu đề, ô tìm kiếm, lọc trạng thái, banner đơn chờ, cột bảng, gợi ý dưới trạng thái, phân trang → `t()`. Bỏ chữ "còn" bị lặp ("Còn lại: còn 3d").
- `OrderDetail` (modal chi tiết đơn): thẻ thông tin, tab, bảng proxy, copy/xuất, lịch sử gia hạn, panel gia hạn (`RenewalInlinePanel`), log xoay/gỡ lock → `t()`.
- Nhãn trạng thái đơn hiển thị cho khách lấy từ `historyOrder.status.<mã>`; `ORDER_STATUS_LABELS` giữ nguyên (admin còn dùng), chỉ dùng để biết mã nào hợp lệ. Tương tự `historyOrder.rotationMode.*` cho `ROTATION_MODE_LABELS`.
- Dùng chung: `PackageUsage` (`packageUsage.*`) và `ProxyDetailModal` modal xoay IP (`proxyDetailModal.*`) — nên trang Đơn proxy xoay cũng được dịch phần modal này.
- `page.tsx`: tiêu đề tab theo ngôn ngữ (`generateMetadata` đọc `historyOrder.pageTitle`).
- Bỏ qua code chết: `DetaiProxy`, `TimeProxyDie`, `ResidentialPackageBox`, `DownloadProxyModal`.
- Còn lại: thông báo lỗi/lý do từ BE (toast `message`, `renewInfo.reason`, `rotation_note`, log message) vẫn theo ngôn ngữ BE trả về.
**Files:** `src/views/Client/HistoryOrder/{HistoryOrderPage,OrderDetail}.tsx`, `src/components/PackageUsage.tsx`, `src/views/Client/OrderRotatingProxy/ProxyDetailModal.tsx`, `src/app/[lang]/(private)/(client)/history-order/page.tsx`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+49 Trang Danh sách proxy (/[lang]/order-items): đa ngôn ngữ i18n (21/12/2026)

**Sửa:**
- `order-items/page.tsx`: tiêu đề, bộ lọc (loại/trạng thái/số dòng), tìm kiếm, nút Copy/Xuất file, cột bảng, nhãn trạng thái + loại, trạng thái rỗng/đang tải, phân trang, toast, dialog cập nhật IP Whitelist → `t()` (`orderItems.*`).
- Cột xuất file (`EXPORT_COLUMNS` → `buildExportColumns(t, lang)`): tên cột + giá trị (loại, trạng thái) xuất theo ngôn ngữ đang chọn; tên file xuất cũng theo ngôn ngữ.
- Ngày hết hạn format theo ngôn ngữ (vi-VN/en-US/zh-CN/ko-KR/ja-JP) thay vì luôn vi-VN.
- `ExportModal` (dùng chung, cả admin Nạp tiền / Giao dịch ngân hàng) → `exportModal.*`.
**Files:** `src/app/[lang]/(private)/(client)/order-items/page.tsx`, `src/components/UI/ExportModal.tsx`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+50 Trang Nạp tiền (/[lang]/recharge): đa ngôn ngữ i18n (21/12/2026)

**Sửa:**
- `RechargePage`: tiêu đề, thanh chọn cách nạp, form xác nhận tên chuyển khoản (hướng dẫn + ví dụ + lưu ý), form nạp bank (3 bước, số dư, số tiền, tạo QR), màn chờ thanh toán (đếm ngược, thông tin ngân hàng, lưu ý, link ticket), banner thành công, 2 tab lịch sử nạp/giao dịch + bảng → `t()` (`recharge.*`).
- Nhãn cách nạp dịch theo mã (`recharge.methods.<code>`: bank_qr/binance_pay/usdt_bep20/manual); mã lạ thì hiện nhãn server trả về.
- `BinancePayPanel`: tạo bill, các bước chuyển tiền, trạng thái bill, dán mã giao dịch, khoản chuyển không qua bill → `recharge.binance.*`.
- `ManualDepositPanel` → `recharge.manual.*` (ghi chú admin nhập vẫn hiện nguyên).
- Câu có chữ đậm/link giữa dòng dùng `<Trans components={{ b: <strong /> }}>` với thẻ `<b>`/`<link>` trong bản dịch.
- Còn lại: `message` lỗi từ BE (tạo bill, xác nhận mã…) vẫn theo ngôn ngữ BE; số tiền vẫn hiện VNĐ.
**Files:** `src/views/Client/Recharge/{RechargePage,BinancePayPanel,ManualDepositPanel}.tsx`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+51 Trang Lịch sử giao dịch (/[lang]/transaction-history): đa ngôn ngữ i18n (21/12/2026)

**Sửa:**
- `TransactionHistoryPage`: tiêu đề, cột, nhãn loại giao dịch (Nạp/Mua/Gia hạn/Hoàn…), câu mô tả cố định, đang tải/không có dữ liệu, phân trang → `t()` (`transactionHistory.*`). Sửa chữ sai "Kích cỡ trang linh".
- Còn lại: nội dung `noidung` do BE ghi (VD "Thanh toán đơn hàng #…") vẫn hiện nguyên văn.
**Files:** `src/views/Client/ TransactionHistory/TransactionHistoryPage.tsx`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+52 Trang Affiliate (/[lang]/affiliate): đa ngôn ngữ i18n (21/12/2026)

**Sửa:**
- `affiliate/page.tsx` (4 ô thống kê, tiêu đề lịch sử rút tiền), `AffiliatePage` (link giới thiệu, toast sao chép), `UserWithdrawalTable` (lịch sử hoa hồng: cột, trạng thái thanh toán) và `WithdrawalTable` (lịch sử rút tiền) → `t()` (`affiliate.*`).
**Files:** `src/app/[lang]/(private)/(client)/affiliate/page.tsx`, `src/views/Client/Affiliate/{AffiliatePage,UserWithdrawalTable,WithdrawalTable}.tsx`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+53 Trang Đối tác (/[lang]/partner): i18n + sửa lỗi thẻ đối tác (21/12/2026)

**Sửa:**
- i18n (server component, đọc thẳng file locale): câu "chưa có đối tác", thêm `generateMetadata` cho title (`partnerPage.*`).
- `PartnerCard`: đối tác chưa có logo (BE trả `logo_url = null`) → hiện chữ cái đầu thay vì `<Image src=''>` gây lỗi vỡ trang.
- `PartnerCard`: bỏ `console.log` sót; thẻ có `link` → bấm mở site đối tác tab mới (giống landing) + icon ↗.
- `description` không phải mảng (dữ liệu cũ) → chuẩn hoá về mảng, tránh lỗi `.map`.
**Files:** `src/app/[lang]/(public)/partner/page.tsx`, `src/components/UI/PartnerCard.tsx`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+54 Trang Tài liệu API (/[lang]/docs-api): i18n + sửa lỗi (21/12/2026)

**Sửa:**
- i18n `ApiDocsPage` (sidebar, Bắt đầu, xem endpoint, Mua Proxy, thông số SP) + `BuyProxyBuilder` (form, ghi chú response) → `apiDocs.*`. Câu có `<code>`/chữ đậm giữa dòng dùng `<Trans>` với thẻ `<c>`/`<b>`.
- `apiDocsConfig`: thêm `localizeEndpoint(t, ep)` dịch tiêu đề/mô tả/ghi chú/mô tả tham số theo id (`apiDocs.ep.<id>.*`), thiếu bản dịch thì giữ chữ gốc. JSON response mẫu không dịch (đúng như API trả).
- Lỗi: đổi endpoint vẫn giữ tab response / tham số đã nhập / kết quả chạy thử của endpoint trước (thêm `key` cho `StaticEndpointView`).
- Lỗi: ghi chú `notes` của `update-ip-whitelist` (cảnh báo endpoint cũ lộ key) không hiện + thiếu trong kiểu `ApiEndpoint` (lỗi tsc) → thêm field, hiện khung lưu ý.
- Lỗi: ghi chú response Mua Proxy chỉ tới `GET /order-items/{key}` (không tồn tại) và `PUT /order-items/{key}/ip-whitelist` (route JWT, X-API-Key không gọi được) → đổi thành `GET /orders/{order_code}` và `POST /update-ip-whitelist`.
**Files:** `src/views/Client/ApiDocs/{ApiDocsPage,BuyProxyBuilder}.tsx`, `src/configs/apiDocsConfig.ts`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+55 Trang Ticket hỗ trợ (/[lang]/support-tickets): i18n + sửa lỗi (21/12/2026)

**Sửa:**
- i18n `TicketsPage`, `CreateTicketDialog`, `TicketDetailDialog` + title trang (`generateMetadata`) → `supportTickets.*`. Trạng thái/loại ticket dịch theo mã (`supportTickets.status.<số>`, `supportTickets.type.<code>`); hằng số `ticketStatus.ts` giữ nguyên cho admin. Trạng thái đơn trong dialog dùng lại `historyOrder.status.*`.
- Lỗi: dialog chi tiết giữ bản chụp ticket lúc bấm → trạng thái / phản hồi admin mới không cập nhật khi danh sách tải lại. Nay lưu `selectedId`, lấy ticket từ danh sách mới nhất.
- Lỗi: đổi sang ticket khác vẫn giữ chữ đang gõ dở + ảnh đính kèm → dễ gửi nhầm ticket. Nay reset cùng lúc với phản hồi tạm.
- Câu "Ticket đã … — không thể phản hồi thêm" ghép bằng `toLowerCase()` → câu riêng theo từng trạng thái (đúng ngữ pháp mọi ngôn ngữ).
- `toast.success` khi tạo ticket → `toast.info` (theo quy tắc dự án). Thêm icon cho trạng thái Từ chối.
- Trang Nạp tiền: link "tạo ticket hỗ trợ" trỏ `/[lang]/tickets` (route không tồn tại, 404) → `/[lang]/support-tickets`.
**Files:** `src/app/[lang]/(private)/(client)/support-tickets/page.tsx`, `src/views/Client/SupportTickets/{TicketsPage,CreateTicketDialog,TicketDetailDialog}.tsx`, `src/views/Client/Recharge/RechargePage.tsx`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+56 Trang Liên hệ (/[lang]/contact): đa ngôn ngữ i18n (21/12/2026)

**Sửa:**
- i18n giờ làm việc, hỗ trợ kỹ thuật, thông tin liên hệ → `contactPage.*` (nội dung admin nhập trong branding vẫn hiện nguyên văn).
- Không có mạng xã hội → bỏ khối lưới rỗng. Số điện thoại / email bấm được (`tel:` / `mailto:`).
**Files:** `src/app/[lang]/(private)/(client)/contact/page.tsx`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+57 Số dư sidebar + navbar + menu tài khoản: đa ngôn ngữ i18n (21/12/2026)

**Sửa:**
- `BalanceCardClient` (số dư sidebar), `NavbarContent` (nút Nạp tiền, Đăng nhập, ô chờ thanh toán), `UserDropdown` (thẻ số dư, Tài khoản, Nạp tiền, Đăng xuất + hộp xác nhận) → `appNav.*`.
- Ngày giờ ô chờ thanh toán định dạng theo ngôn ngữ trang (trước luôn `vi-VN`).
- `BalanceCardClient`: icon dùng màu cứng `#FC4336` → `var(--primary-color)` (theo màu thương hiệu site con).
**Files:** `src/app/[lang]/(private)/(client)/components/wallet/BalanceCardClient.tsx`, `src/components/layout/vertical/NavbarContent.tsx`, `src/components/layout/shared/UserDropdown.tsx`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+58 Menu sidebar: đủ 5 ngôn ngữ (21/12/2026)

**Sửa:**
- `VerticalMenu`: hàm `tr()` tra bảng `MENU_KEYS` (nhãn mặc định tiếng Việt → `sidebarMenu.<key>`) → dịch đủ vi/en/cn/ko/ja. Trước dùng `purchaseText` chỉ có vi/en → cn/ko/ja thấy menu tiếng Anh.
- Nhãn không nằm trong bảng (tên tuỳ chỉnh site con đặt trong `menu_labels`) vẫn qua `purchaseText` như cũ.
- 7 mục admin viết cứng `locale === 'vi' ? … : …` (Quản lý nạp tiền, Khoản nạp Binance, Người dùng, Tickets hỗ trợ, Thông báo, Cài đặt chung, Lịch sử cấu hình) → dùng `tr()`.
**Files:** `src/components/layout/vertical/VerticalMenu.tsx`, `src/locales/{vi,en,cn,ko,ja}.json`

#### 13.N+59 Admin đối tác: bản dịch + ảnh riêng theo ngôn ngữ, hiển thị đổi theo i18n (21/12/2026)

**Thêm:**
- Form đối tác (`PartnerFormModal`): phần trên giữ là bản tiếng Việt (mặc định); bên dưới khối `PartnerTranslationFields` có ô chọn ngôn ngữ (English/한국어/日本語/中文, ✓ = đã có dữ liệu) → nhập tên, tiêu đề phụ, mô tả nhiều dòng, banner header + logo landing riêng (xem trước, xoá ảnh). Trường để trống = dùng bản tiếng Việt. Bỏ ô "Banner cho ngôn ngữ khác tiếng Việt (URL)" cũ (BE đã chép URL đó vào bản dịch cả 4 ngôn ngữ).
- `utils/partnerI18n.ts` `localizePartner(partner, locale)`: lấy bản dịch theo ngôn ngữ, thiếu thì bản tiếng Việt; banner: bản dịch → `logo_non_vi_url` → banner mặc định.
- Hiển thị đổi theo ngôn ngữ: banner header (`PartnersBannerInline`), khối đối tác landing (`PartnersSection`), trang `/[lang]/partner`.
**Cần BE:** 15.N+108 (cột `translations` + API `i18n`). BE chưa deploy → form vẫn lưu được phần tiếng Việt, bản dịch bị bỏ qua; hiển thị như cũ.
**Files:** `src/utils/partnerI18n.ts` (mới), `src/views/Client/Admin/Partner/{PartnerTranslationFields (mới),PartnerFormModal}.tsx`, `src/hooks/apis/usePartners.ts`, `src/components/PartnersBannerInline.tsx`, `src/app/[lang]/(landing-page)/components/PartnersSection.tsx`, `src/app/[lang]/(public)/partner/page.tsx`

#### 13.N+60 Quản lý nạp tiền: lọc giao dịch admin nạp tay (21/12/2026)

**Thêm:** tab "Giao dịch ngân hàng" (`TableTransactionBank`) thêm ô lọc nguồn: Ngân hàng (tự động) / Admin nạp tay (tất cả) / Cộng tiền user / Duyệt tay lệnh nạp → gửi `source` (BE 15.N+109). Nút xoá lọc reset cả ô này; xuất file theo danh sách đang lọc. Thẻ tổng hợp phía trên vẫn tính theo ngày, không theo nguồn.
**Files:** `src/views/Client/Admin/TransactionBank/TableTransactionBank.tsx`, `src/hooks/apis/useTransactionBank.ts`
