import { MetadataRoute } from 'next'

import { i18n } from '@/configs/configi18n'
import { BLOG_LANGS, getAllPosts } from '@/libs/blog'

export default function sitemap(): MetadataRoute.Sitemap {
  const baseUrl = process.env.NEXTAUTH_URL || ''
  
  // Tạo sitemap cho tất cả các ngôn ngữ
  const sitemap: MetadataRoute.Sitemap = []
  
  // Thêm trang chủ cho mỗi ngôn ngữ
  i18n.locales.forEach((locale) => {
    sitemap.push({
      url: `${baseUrl}/${locale}`,
      lastModified: new Date(),
      changeFrequency: 'daily',
      priority: 1,
      alternates: {
        languages: Object.fromEntries(
          i18n.locales.map((lang) => [lang, `${baseUrl}/${lang}`])
        ),
      },
    })
  })
  
  // Trang công khai thật (ngoài nhóm (private)) — tránh đưa URL 404/cần-đăng-nhập vào sitemap
  const importantPages = [
    'about',
    'cooperate',
    'hotline',
    'pricing',
    'docs'
  ]
  
  importantPages.forEach((page) => {
    i18n.locales.forEach((locale) => {
      sitemap.push({
        url: `${baseUrl}/${locale}/${page}`,
        lastModified: new Date(),
        changeFrequency: 'weekly',
        priority: 0.8,
        alternates: {
          languages: Object.fromEntries(
            i18n.locales.map((lang) => [lang, `${baseUrl}/${lang}/${page}`])
          ),
        },
      })
    })
  })
  
  // Blog (bài viết là file Markdown trong repo — src/content/blog). Chỉ có bản vi + en.
  BLOG_LANGS.forEach(lang => {
    sitemap.push({ url: `${baseUrl}/${lang}/blog`, lastModified: new Date(), changeFrequency: 'weekly', priority: 0.7 })
    getAllPosts(lang).forEach(post => {
      const other = lang === 'vi' ? 'en' : 'vi'

      sitemap.push({
        url: `${baseUrl}/${lang}/blog/${post.slug}`,
        lastModified: new Date(post.updated || post.date),
        changeFrequency: 'monthly',
        priority: 0.6,
        ...(post.translation
          ? { alternates: { languages: { [lang]: `${baseUrl}/${lang}/blog/${post.slug}`, [other]: `${baseUrl}/${other}/blog/${post.translation}` } } }
          : {})
      })
    })
  })

  return sitemap
}
