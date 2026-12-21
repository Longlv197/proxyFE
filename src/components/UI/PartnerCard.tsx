import React from 'react'

import Image from 'next/image'

import { ExternalLink } from 'lucide-react'

interface Partner {
  id: number
  name: string
  logoUrl: string
  title: string
  description: string[]
  subtitle: string
  link?: string
}

interface PartnerCardProps {
  partner: Partner
  visitLabel?: string
}

export const PartnerCard: React.FC<PartnerCardProps> = ({ partner, visitLabel }) => {
  const card = (
    <div className='bg-white rounded-2xl shadow-sm hover:shadow-xl transition-all duration-300 overflow-hidden border border-gray-100 group h-full relative'>
      <div className='p-6'>
        <div className='flex items-start justify-between mb-6'>
          <div className='flex items-center space-x-4'>
            {/* BE trả logo_url = null khi chưa có logo → hiện chữ cái đầu thay vì <Image src=''> (lỗi) */}
            {partner.logoUrl ? (
              <Image src={partner.logoUrl} alt={partner.name} width={100} height={48} style={{ objectFit: 'contain' }} />
            ) : (
              <div
                className='flex items-center justify-center rounded-xl font-bold text-xl'
                style={{ width: 48, height: 48, background: 'var(--primary-color)', color: '#fff' }}
              >
                {partner.name?.charAt(0)?.toUpperCase() || '?'}
              </div>
            )}
            <div>
              <h3 className='font-bold text-lg text-gray-900'>{partner.name}</h3>
              <p className='text-sm text-gray-500 mt-0.5'>{partner.subtitle}</p>
            </div>
          </div>
        </div>

        <div className='space-y-3 mb-3'>
          {partner.description.map((desc, index) => (
            <p key={index} className='text-md text-gray-600 leading-relaxed'>
              {desc}
            </p>
          ))}
        </div>
      </div>

      {partner.link && (
        <ExternalLink size={14} className='absolute top-4 right-4 text-gray-400' aria-label={visitLabel} />
      )}
    </div>
  )

  // Có link → cả thẻ bấm được, mở site đối tác ở tab mới (giống khối đối tác ở landing)
  return partner.link ? (
    <a href={partner.link} target='_blank' rel='noopener noreferrer' title={visitLabel} style={{ textDecoration: 'none' }}>
      {card}
    </a>
  ) : (
    card
  )
}
