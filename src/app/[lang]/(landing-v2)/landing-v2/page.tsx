import type { Metadata } from 'next'

import LandingV2 from '@/views/LandingV2/LandingV2'

// Landing page bản mới — đang thử nghiệm, chạy song song với landing cũ (/[lang]).
// noindex để Google không index trùng nội dung với trang chủ cho tới khi chốt thay thế.
export const metadata: Metadata = {
  title: 'Proxy tĩnh & Residential cho MMO',
  description:
    'Proxy tĩnh IPv4, IPv6, proxy xoay và Residential theo IP / GB. Nạp tiền tự động, nhận proxy ngay, gia hạn giữ nguyên IP, có API.',
  robots: { index: false, follow: false }
}

export default async function Page({ params }: { params: Promise<{ lang: string }> }) {
  const { lang } = await params

  return <LandingV2 lang={lang} />
}
