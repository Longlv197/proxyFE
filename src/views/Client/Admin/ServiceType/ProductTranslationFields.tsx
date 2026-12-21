'use client'

import { useState } from 'react'

import { Box, MenuItem, Typography } from '@mui/material'

import CustomTextField from '@/@core/components/mui/TextField'
import { PRODUCT_TRANSLATION_LOCALES, type ProductTranslations } from '@/utils/productTranslations'

type Props = {
  value: ProductTranslations
  onChange: (value: ProductTranslations) => void
}

export default function ProductTranslationFields({ value, onChange }: Props) {
  const [locale, setLocale] = useState<string>('en')
  const current = value[locale] || {}

  const update = (key: 'name' | 'note', text: string) => {
    onChange({ ...value, [locale]: { ...current, [key]: text } })
  }

  return (
    <Box sx={{ border: '1px solid #e2e8f0', borderRadius: 2, p: 2, display: 'grid', gap: 1.5 }}>
      <Typography variant='subtitle2'>Bản dịch tên và mô tả sản phẩm</Typography>
      <CustomTextField
        select
        fullWidth
        label='Ngôn ngữ bản dịch'
        value={locale}
        onChange={event => setLocale(event.target.value)}
      >
        {PRODUCT_TRANSLATION_LOCALES.map(language => (
          <MenuItem key={language.code} value={language.code}>
            {language.label}
          </MenuItem>
        ))}
      </CustomTextField>
      <CustomTextField
        fullWidth
        label='Tên sản phẩm (bản dịch)'
        value={current.name || ''}
        onChange={event => update('name', event.target.value)}
        inputProps={{ maxLength: 255 }}
      />
      <CustomTextField
        fullWidth
        multiline
        minRows={2}
        maxRows={4}
        label='Mô tả sản phẩm (bản dịch)'
        value={current.note || ''}
        onChange={event => update('note', event.target.value)}
        inputProps={{ maxLength: 500 }}
      />
      <Typography variant='caption' color='text.secondary'>
        Để trống từng trường sẽ sử dụng nội dung mặc định.
      </Typography>
    </Box>
  )
}
