'use client'

import { useState } from 'react'

import type { BlogLang, BlogMeta } from '@/libs/blog'

import { BLOG_DICT } from './i18n'
import PostCard from './PostCard'

// Danh sách bài + lọc theo chủ đề (lọc phía client — HTML server vẫn có đủ mọi bài cho Google).
export default function BlogList({ posts, lang, blogLang }: { posts: BlogMeta[]; lang: string; blogLang: BlogLang }) {
  const t = BLOG_DICT[blogLang].list
  const [cat, setCat] = useState<string | null>(null)
  const cats = [...new Set(posts.map(p => p.category))]
  const shown = cat ? posts.filter(p => p.category === cat) : posts

  if (!posts.length) return <p className='lpb-empty'>{t.empty}</p>

  return (
    <>
      {cats.length > 1 && (
        <div className='lpb-chips' role='group' aria-label={t.filter}>
          {[null, ...cats].map(c => (
            <button key={c ?? 'all'} type='button' aria-pressed={cat === c} onClick={() => setCat(c)}>
              {c ?? t.all}
            </button>
          ))}
        </div>
      )}
      <div className='lpb-grid'>
        {shown.map((p, i) => (
          <PostCard key={p.slug} post={p} lang={lang} big={!cat && i === 0} />
        ))}
      </div>
    </>
  )
}
