import Link from 'next/link'

import type { BlogMeta } from '@/libs/blog'

import { BLOG_DICT, formatDate } from './i18n'

// Thẻ bài viết. Không có ảnh bìa → khối màu brand + tên chủ đề (không cần ảnh vẫn gọn gàng).
type Props = { post: BlogMeta; lang: string; big?: boolean; level?: 'h2' | 'h3' }

export default function PostCard({ post, lang, big, level = 'h2' }: Props) {
  const t = BLOG_DICT[post.lang]
  const Title = level

  return (
    <article className={`lpb-card${big ? ' lpb-card-big' : ''}`}>
      <Link href={`/${lang}/blog/${post.slug}`} className='lpb-card-link'>
        <div className='lpb-cover' aria-hidden={!post.cover}>
          {post.cover ? (
            // eslint-disable-next-line @next/next/no-img-element
            <img src={post.cover} alt={post.coverAlt || post.title} loading='lazy' decoding='async' width={1600} height={900} />
          ) : (
            <span>{post.category}</span>
          )}
        </div>
        <div className='lpb-card-body'>
          <span className='lpb-cat'>{post.category}</span>
          <Title className='lpb-card-title'>{post.title}</Title>
          <p>{post.description}</p>
          <small>
            <time dateTime={post.date}>{formatDate(post.date, t.date)}</time> · {t.post.minutes(post.readingMinutes)}
          </small>
        </div>
      </Link>
    </article>
  )
}
