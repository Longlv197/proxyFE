import 'server-only'

import fs from 'node:fs'
import path from 'node:path'

import matter from 'gray-matter'
import { Marked, type Tokens } from 'marked'

// Blog tĩnh: bài viết là file Markdown trong src/content/blog/{vi|en}/<slug>.md (KHÔNG đọc DB).
// Đọc lúc build (SSG) — thêm/sửa bài = sửa file + build lại. Hướng dẫn viết bài: src/content/blog/README.md
// Bản dịch: trường `translation: <slug bên ngôn ngữ kia>` ở đầu file (hoặc cùng tên file ở vi/ và en/) → hreflang + nút đổi ngôn ngữ.

export type BlogLang = 'vi' | 'en'

export const BLOG_LANGS: BlogLang[] = ['vi', 'en']

/** URL /vi → bài tiếng Việt; mọi ngôn ngữ khác → bài tiếng Anh. */
export const toBlogLang = (lang?: string): BlogLang => (lang === 'vi' ? 'vi' : 'en')

export type BlogMeta = {
  slug: string
  lang: BlogLang
  title: string
  description: string
  date: string
  updated?: string
  category: string
  tags: string[]
  cover?: string
  coverAlt?: string

  /** Ghi nguồn ảnh bìa, vd 'Ảnh: Tên tác giả / Unsplash' */
  coverCredit?: string
  coverCreditUrl?: string
  author?: string
  draft?: boolean
  readingMinutes: number

  /** Slug của bản dịch bên ngôn ngữ kia (đã kiểm tra file tồn tại) */
  translation?: string
}

export type TocItem = { id: string; text: string; depth: 2 | 3 }

export type BlogPost = BlogMeta & { html: string; toc: TocItem[] }

const ROOT = path.join(process.cwd(), 'src', 'content', 'blog')

// Tiếng Việt → id không dấu cho tiêu đề mục ("Proxy tĩnh là gì?" → "proxy-tinh-la-gi")
export const slugify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[̀-ͯ]/g, '')
    .replace(/đ/gi, 'd')
    .toLowerCase()
    .replace(/<[^>]+>/g, '')
    .replace(/[^a-z0-9]+/g, '-')
    .replace(/^-+|-+$/g, '')

/** Chữ {{brand}} trong bài = tên site (site con hiện tên của mình, không hardcode thương hiệu). */
const fillBrand = (s: string, brand: string, lang: BlogLang) =>
  s.replace(/\{\{\s*brand\s*\}\}/g, brand || (lang === 'vi' ? 'chúng tôi' : 'our'))

const dir = (lang: BlogLang) => path.join(ROOT, lang)

const listFiles = (lang: BlogLang) =>
  fs.existsSync(dir(lang)) ? fs.readdirSync(dir(lang)).filter(f => f.endsWith('.md') && !f.startsWith('_')) : []

// Production: file bài không đổi sau khi build → đọc 1 lần rồi giữ trong bộ nhớ. Dev: đọc lại mỗi lần (sửa bài thấy ngay).
const CACHE = process.env.NODE_ENV === 'production'
const fileCache = new Map<string, matter.GrayMatterFile<string> | null>()

const read = (lang: BlogLang, slug: string) => {
  const k = `${lang}/${slug}`

  if (CACHE && fileCache.has(k)) return fileCache.get(k)!
  const file = path.join(dir(lang), `${slug}.md`)
  const out = /^[a-z0-9-]+$/.test(slug) && fs.existsSync(file) ? matter(fs.readFileSync(file, 'utf8')) : null

  if (CACHE) fileCache.set(k, out)

  return out
}

const toDate = (v: unknown) => (v instanceof Date ? v.toISOString().slice(0, 10) : String(v || ''))

function toMeta(lang: BlogLang, slug: string, data: Record<string, any>, body: string): BlogMeta {
  const words = body.split(/\s+/).filter(Boolean).length
  const other: BlogLang = lang === 'vi' ? 'en' : 'vi'

  return {
    slug,
    lang,
    title: String(data.title || slug),
    description: String(data.description || ''),
    date: toDate(data.date),
    updated: data.updated ? toDate(data.updated) : undefined,
    category: String(data.category || (lang === 'vi' ? 'Kiến thức' : 'Guides')),
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    cover: data.cover ? String(data.cover) : undefined,
    coverAlt: data.coverAlt ? String(data.coverAlt) : undefined,
    coverCredit: data.coverCredit ? String(data.coverCredit) : undefined,
    coverCreditUrl: /^https:\/\//.test(String(data.coverCreditUrl || '')) ? String(data.coverCreditUrl) : undefined,
    author: data.author ? String(data.author) : undefined,
    draft: data.draft === true,
    readingMinutes: Math.max(1, Math.round(words / 220)),
    translation: [data.translation, slug].map(x => (x ? String(x) : '')).find(x => x && read(other, x)) || undefined
  }
}

// Production ẩn bài nháp (draft: true); dev vẫn thấy để xem trước.
const visible = (m: BlogMeta) => !m.draft || process.env.NODE_ENV !== 'production'

/** Danh sách bài (mới nhất trước), đã thay {{brand}} trong tiêu đề/mô tả. */
export function getAllPosts(lang: BlogLang, brand = ''): BlogMeta[] {
  return listFiles(lang)
    .map(f => {
      const slug = f.replace(/\.md$/, '')
      const fm = read(lang, slug)!
      const m = toMeta(lang, slug, fm.data, fm.content)

      return { ...m, title: fillBrand(m.title, brand, lang), description: fillBrand(m.description, brand, lang) }
    })
    .filter(visible)
    .sort((a, b) => b.date.localeCompare(a.date))
}

export function getPost(lang: BlogLang, slug: string, brand = ''): BlogPost | null {
  const fm = read(lang, slug)

  if (!fm) return null
  const meta = toMeta(lang, slug, fm.data, fm.content)

  if (!visible(meta)) return null

  const toc: TocItem[] = []
  const used = new Map<string, number>()
  const marked = new Marked({ gfm: true })

  marked.use({
    renderer: {
      // Tiêu đề h2/h3 có id để mục lục nhảy tới; h1 trong bài hạ xuống h2 (trang chỉ có 1 H1 = tiêu đề bài)
      heading(this: any, { tokens, depth, text }: Tokens.Heading) {
        const inner = this.parser.parseInline(tokens)
        const level = depth === 1 ? 2 : depth
        const base = slugify(text) || 'muc'
        const n = used.get(base) || 0

        used.set(base, n + 1)
        const id = n ? `${base}-${n}` : base

        if (level === 2 || level === 3) toc.push({ id, text: inner.replace(/<[^>]+>/g, ''), depth: level })

        return `<h${level} id="${id}">${inner}</h${level}>\n`
      },

      // Link ngoài mở tab mới + nofollow; link nội bộ giữ nguyên
      link(this: any, { href, title, tokens }: Tokens.Link) {
        const inner = this.parser.parseInline(tokens)
        const external = /^https?:\/\//i.test(href)
        const t = title ? ` title="${title}"` : ''

        return external
          ? `<a href="${href}"${t} target="_blank" rel="noopener noreferrer nofollow">${inner}</a>`
          : `<a href="${href}"${t}>${inner}</a>`
      },

      // Ảnh tải lười + bảng cuộn ngang trên mobile
      image({ href, title, text }: Tokens.Image) {
        const t = title ? ` title="${title}"` : ''

        return `<img src="${href}" alt="${text}"${t} loading="lazy" decoding="async" />`
      },
      table(this: any, token: Tokens.Table) {
        const head = token.header.map(c => `<th>${this.parser.parseInline(c.tokens)}</th>`).join('')

        const rows = token.rows
          .map(r => `<tr>${r.map(c => `<td>${this.parser.parseInline(c.tokens)}</td>`).join('')}</tr>`)
          .join('')

        return `<div class="lpb-table"><table><thead><tr>${head}</tr></thead><tbody>${rows}</tbody></table></div>\n`
      }
    }
  })

  const html = marked.parse(fillBrand(fm.content, brand, lang), { async: false }) as string

  return {
    ...meta,
    title: fillBrand(meta.title, brand, lang),
    description: fillBrand(meta.description, brand, lang),
    html,
    toc
  }
}

/** Bài cùng chủ đề trước, rồi bài mới nhất — trừ chính bài đang xem. */
export function getRelated(post: BlogMeta, brand = '', limit = 3): BlogMeta[] {
  const all = getAllPosts(post.lang, brand).filter(p => p.slug !== post.slug)
  const same = all.filter(p => p.category === post.category)

  return [...same, ...all.filter(p => p.category !== post.category)].slice(0, limit)
}
