// Chữ giao diện Blog (vi/en). Nội dung bài viết nằm ở src/content/blog — không ở đây.
import type { BlogLang } from '@/libs/blog'

const vi = {
  meta: {
    title: 'Blog proxy: hướng dẫn, kiến thức MMO & marketing',
    description: 'Kiến thức về proxy tĩnh, proxy xoay, residential và cách dùng proxy cho quảng cáo, nuôi tài khoản, thu thập dữ liệu.'
  },
  nav: {
    home: 'Trang chủ',
    static: 'Proxy tĩnh',
    rotate: 'Proxy xoay',
    check: 'Kiểm tra proxy',
    blog: 'Blog',
    login: 'Đăng nhập',
    start: 'Bắt đầu',
    dashboard: 'Vào trang quản lý',
    openMenu: 'Mở menu',
    closeMenu: 'Đóng menu',
    switchLang: 'English',
    skip: 'Chuyển đến nội dung chính'
  },
  list: {
    kicker: 'Blog',
    h1: 'Kiến thức proxy cho người làm MMO & marketing',
    p: 'Hướng dẫn chọn và cài proxy, mẹo nuôi tài khoản, chạy quảng cáo và thu thập dữ liệu an toàn.',
    all: 'Tất cả',
    empty: 'Chưa có bài viết.',
    filter: 'Lọc theo chủ đề'
  },
  post: {
    breadcrumb: 'Đường dẫn',
    updated: 'Cập nhật',
    minutes: (n: number) => `${n} phút đọc`,
    toc: 'Nội dung bài viết',
    related: 'Bài viết liên quan',
    back: '← Tất cả bài viết',
    ctaTitle: 'Cần proxy để thử ngay?',
    ctaText: 'Proxy tĩnh, proxy xoay và residential — nạp tiền tự động, nhận proxy ngay sau khi thanh toán.',
    ctaBuy: 'Xem bảng giá',
    ctaCheck: 'Kiểm tra proxy miễn phí'
  },
  footer: {
    about: 'Proxy tĩnh, proxy xoay IPv4, IPv6 và Residential cho marketer và người làm MMO.',
    rights: (y: number, name: string) => `© ${y} ${name}. Bảo lưu mọi quyền.`
  },
  date: 'vi-VN'
}

export type BlogDict = typeof vi

const en: BlogDict = {
  meta: {
    title: 'Proxy blog: guides for marketers and multi-account teams',
    description: 'Guides on static, rotating and residential proxies, and how to use proxies for ads, account management and data collection.'
  },
  nav: {
    home: 'Home',
    static: 'Static proxy',
    rotate: 'Rotating proxy',
    check: 'Proxy checker',
    blog: 'Blog',
    login: 'Log in',
    start: 'Get started',
    dashboard: 'Go to dashboard',
    openMenu: 'Open menu',
    closeMenu: 'Close menu',
    switchLang: 'Tiếng Việt',
    skip: 'Skip to main content'
  },
  list: {
    kicker: 'Blog',
    h1: 'Proxy guides for marketers and multi-account teams',
    p: 'How to choose and set up proxies, plus tips for account management, ads and safe data collection.',
    all: 'All',
    empty: 'No posts yet.',
    filter: 'Filter by topic'
  },
  post: {
    breadcrumb: 'Breadcrumb',
    updated: 'Updated',
    minutes: (n: number) => `${n} min read`,
    toc: 'On this page',
    related: 'Related posts',
    back: '← All posts',
    ctaTitle: 'Need a proxy to try right now?',
    ctaText: 'Static, rotating and residential proxies — automatic top-up, delivered right after payment.',
    ctaBuy: 'See pricing',
    ctaCheck: 'Free proxy checker'
  },
  footer: {
    about: 'Static and rotating IPv4, IPv6 and Residential proxies for marketers and multi-account teams.',
    rights: (y: number, name: string) => `© ${y} ${name}. All rights reserved.`
  },
  date: 'en-US'
}

export const BLOG_DICT: Record<BlogLang, BlogDict> = { vi, en }

export const formatDate = (iso: string, locale: string) => {
  const d = new Date(`${iso}T00:00:00Z`)

  return Number.isNaN(d.getTime())
    ? iso
    : d.toLocaleDateString(locale, { day: '2-digit', month: locale === 'vi-VN' ? '2-digit' : 'short', year: 'numeric', timeZone: 'UTC' })
}
