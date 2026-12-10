import Link from 'next/link'
import { notFound, redirect } from 'next/navigation'

import type { Metadata } from 'next'

import { BLOG_LANGS, getAllPosts, getPost, getRelated, toBlogLang } from '@/libs/blog'
import { getServerBranding } from '@/utils/getServerBranding'
import BlogShell from '@/views/Blog/BlogShell'
import PostCard from '@/views/Blog/PostCard'
import { BLOG_DICT, formatDate } from '@/views/Blog/i18n'

// Trang bài viết. Nội dung từ src/content/blog/{vi|en}/<slug>.md (không DB).

type Params = { params: Promise<{ lang: string; slug: string }> }

export function generateStaticParams() {
  return BLOG_LANGS.flatMap(lang => getAllPosts(lang).map(p => ({ lang, slug: p.slug })))
}

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { lang, slug } = await params
  const branding = await getServerBranding()
  const post = getPost(toBlogLang(lang), slug, branding.site_name || '')

  if (!post) return {}

  const cover = post.cover || branding.og_image_url
  const images = cover ? [{ url: cover }] : undefined
  const other = post.lang === 'vi' ? 'en' : 'vi'

  return {
    title: post.title,
    description: post.description,
    keywords: post.tags,
    alternates: {
      canonical: `/${lang}/blog/${slug}`,
      languages: post.translation
        ? { [post.lang]: `/${post.lang}/blog/${slug}`, [other]: `/${other}/blog/${post.translation}` }
        : { [post.lang]: `/${post.lang}/blog/${slug}` }
    },
    openGraph: {
      type: 'article',
      url: `/${lang}/blog/${slug}`,
      title: post.title,
      description: post.description,
      publishedTime: post.date,
      modifiedTime: post.updated || post.date,
      tags: post.tags,
      images
    },
    twitter: { card: 'summary_large_image', title: post.title, description: post.description, images }
  }
}

export default async function BlogPostPage({ params }: Params) {
  const { lang, slug } = await params

  if (lang !== 'vi' && lang !== 'en') redirect(`/en/blog/${slug}`)

  const branding = await getServerBranding()
  const brand = branding.site_name || ''
  const post = getPost(toBlogLang(lang), slug, brand)

  if (!post) notFound()

  const t = BLOG_DICT[post.lang]
  const other = post.lang === 'vi' ? 'en' : 'vi'
  const related = getRelated(post, brand)
  const base = (process.env.NEXTAUTH_URL || '').replace(/\/$/, '')
  const url = `${base}/${lang}/blog/${slug}`

  const jsonLd = {
    '@context': 'https://schema.org',
    '@graph': [
      {
        '@type': 'BlogPosting',
        headline: post.title,
        description: post.description,
        datePublished: post.date,
        dateModified: post.updated || post.date,
        inLanguage: lang,
        mainEntityOfPage: url,
        image: post.cover || branding.og_image_url || undefined,
        keywords: post.tags.join(', ') || undefined,
        author: { '@type': 'Organization', name: post.author || brand || undefined, url: base || undefined },
        publisher: {
          '@type': 'Organization',
          name: brand || undefined,
          logo: branding.logo_url ? { '@type': 'ImageObject', url: branding.logo_url } : undefined
        }
      },
      {
        '@type': 'BreadcrumbList',
        itemListElement: [
          { '@type': 'ListItem', position: 1, name: t.nav.home, item: `${base}/${lang}` },
          { '@type': 'ListItem', position: 2, name: t.nav.blog, item: `${base}/${lang}/blog` },
          { '@type': 'ListItem', position: 3, name: post.title, item: url }
        ]
      }
    ]
  }

  return (
    <BlogShell
      lang={lang}
      blogLang={post.lang}
      altHref={post.translation ? `/${other}/blog/${post.translation}` : `/${other}/blog`}
    >
      <script type='application/ld+json' dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, '\\u003c') }} />

      <article className='lp-wrap lpb-post'>
        <header className='lpb-post-head'>
          <nav aria-label={t.post.breadcrumb} className='lpb-crumbs'>
            <Link href={`/${lang}`}>{t.nav.home}</Link>
            <span aria-hidden>›</span>
            <Link href={`/${lang}/blog`}>{t.nav.blog}</Link>
            <span aria-hidden>›</span>
            <span aria-current='page'>{post.category}</span>
          </nav>
          <h1>{post.title}</h1>
          {post.description && <p className='lpb-lead'>{post.description}</p>}
          <p className='lpb-meta'>
            <time dateTime={post.date}>{formatDate(post.date, t.date)}</time>
            {post.updated && post.updated !== post.date && (
              <>
                {' · '}
                {t.post.updated} <time dateTime={post.updated}>{formatDate(post.updated, t.date)}</time>
              </>
            )}
            {' · '}
            {t.post.minutes(post.readingMinutes)}
          </p>
          {post.cover && (
            <figure className='lpb-post-figure'>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img className='lpb-post-cover' src={post.cover} alt={post.coverAlt || post.title} width={1600} height={900} />
              {post.coverCredit && (
                <figcaption>
                  {post.coverCreditUrl ? (
                    <a href={post.coverCreditUrl} target='_blank' rel='noopener noreferrer nofollow'>
                      {post.coverCredit}
                    </a>
                  ) : (
                    post.coverCredit
                  )}
                </figcaption>
              )}
            </figure>
          )}
        </header>

        <div className='lpb-post-grid'>
          {post.toc.length > 2 && (
            <aside className='lpb-toc'>
              <details open>
                <summary>{t.post.toc}</summary>
                <ol>
                  {post.toc.map(h => (
                    <li key={h.id} className={h.depth === 3 ? 'lpb-toc-sub' : undefined}>
                      <a href={`#${h.id}`}>{h.text}</a>
                    </li>
                  ))}
                </ol>
              </details>
            </aside>
          )}

          <div className='lpb-body'>
            {/* Nội dung từ file Markdown trong repo (do mình viết) — không phải dữ liệu người dùng nhập */}
            <div className='lpb-prose' dangerouslySetInnerHTML={{ __html: post.html }} />

            {post.tags.length > 0 && (
              <ul className='lpb-tags'>
                {post.tags.map(tag => (
                  <li key={tag}>#{tag}</li>
                ))}
              </ul>
            )}

            <aside className='lpb-cta'>
              <div>
                <b>{t.post.ctaTitle}</b>
                <p>{t.post.ctaText}</p>
              </div>
              <div className='lpb-cta-btns'>
                <Link href={`/${lang}/proxy-tinh`} className='lp-btn lp-btn-primary'>
                  {t.post.ctaBuy}
                </Link>
                <Link href={`/${lang}/check-proxy`} className='lp-btn lp-btn-line'>
                  {t.post.ctaCheck}
                </Link>
              </div>
            </aside>
          </div>
        </div>
      </article>

      {related.length > 0 && (
        <section className='lp-wrap lpb-related' aria-labelledby='lpb-related-title'>
          <h2 id='lpb-related-title'>{t.post.related}</h2>
          <div className='lpb-grid'>
            {related.map(p => (
              <PostCard key={p.slug} post={p} lang={lang} level='h3' />
            ))}
          </div>
          <Link href={`/${lang}/blog`} className='lpb-back'>
            {t.post.back}
          </Link>
        </section>
      )}
    </BlogShell>
  )
}
