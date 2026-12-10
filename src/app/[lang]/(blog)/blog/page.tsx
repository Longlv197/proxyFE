import { redirect } from 'next/navigation'

import type { Metadata } from 'next'

import { getAllPosts, toBlogLang } from '@/libs/blog'
import { getServerBranding } from '@/utils/getServerBranding'
import BlogList from '@/views/Blog/BlogList'
import BlogShell from '@/views/Blog/BlogShell'
import { BLOG_DICT } from '@/views/Blog/i18n'

// Danh sách bài blog. Bài viết = file Markdown trong src/content/blog (không DB) — xem src/libs/blog.ts.
// Chỉ có bản vi và en; /cn /ko /ja chuyển về /en/blog (tránh trùng nội dung tiếng Anh ở nhiều URL).

type Params = { params: Promise<{ lang: string }> }

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang } = await params
  const t = BLOG_DICT[toBlogLang(lang)]
  const branding = await getServerBranding()
  const images = branding.og_image_url ? [{ url: branding.og_image_url, width: 1200, height: 630 }] : undefined

  return {
    title: t.meta.title,
    description: t.meta.description,
    alternates: {
      canonical: `/${lang}/blog`,
      languages: { vi: '/vi/blog', en: '/en/blog', 'x-default': '/vi/blog' }
    },
    openGraph: { type: 'website', url: `/${lang}/blog`, title: t.meta.title, description: t.meta.description, images },
    twitter: { card: 'summary_large_image', title: t.meta.title, description: t.meta.description, images }
  }
}

export default async function BlogPage({ params }: Params) {
  const { lang } = await params

  if (lang !== 'vi' && lang !== 'en') redirect('/en/blog')

  const blogLang = toBlogLang(lang)
  const t = BLOG_DICT[blogLang]
  const branding = await getServerBranding()
  const posts = getAllPosts(blogLang, branding.site_name || '')
  const base = (process.env.NEXTAUTH_URL || '').replace(/\/$/, '')

  const jsonLd = {
    '@context': 'https://schema.org',
    '@type': 'Blog',
    name: t.meta.title,
    description: t.meta.description,
    url: `${base}/${lang}/blog`,
    inLanguage: lang,
    blogPost: posts.slice(0, 20).map(p => ({
      '@type': 'BlogPosting',
      headline: p.title,
      url: `${base}/${lang}/blog/${p.slug}`,
      datePublished: p.date
    }))
  }

  return (
    <BlogShell lang={lang} blogLang={blogLang} altHref={`/${blogLang === 'vi' ? 'en' : 'vi'}/blog`}>
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\u003c') }} />
      <section className='lpb-hero'>
        <div className='lp-wrap'>
          <div className='lp-head'>
            <span className='lp-kicker'>{t.list.kicker}</span>
            <h1>{t.list.h1}</h1>
            <p>{t.list.p}</p>
          </div>
        </div>
      </section>
      <section className='lp-wrap lpb-list'>
        <BlogList posts={posts} lang={lang} blogLang={blogLang} />
      </section>
    </BlogShell>
  )
}
