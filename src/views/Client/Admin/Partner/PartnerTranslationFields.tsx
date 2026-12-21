'use client'

import { useEffect, useState } from 'react'

import Box from '@mui/material/Box'
import Button from '@mui/material/Button'
import IconButton from '@mui/material/IconButton'
import MenuItem from '@mui/material/MenuItem'
import Typography from '@mui/material/Typography'
import { Plus, Trash2, Upload, X } from 'lucide-react'

import CustomTextField from '@core/components/mui/TextField'
import { PARTNER_TRANSLATION_LOCALES, type PartnerI18nEntry } from '@/utils/partnerI18n'

/** Bản dịch đang sửa của 1 ngôn ngữ (chữ + ảnh mới chọn + cờ xoá ảnh cũ). */
export interface PartnerTranslationDraft {
  name: string
  subtitle: string
  description: string[]
  logoFile: File | null
  logoLandingFile: File | null
  removeLogo: boolean
  removeLogoLanding: boolean
}

export type PartnerTranslationDrafts = Record<string, PartnerTranslationDraft>

const emptyDraft = (): PartnerTranslationDraft => ({
  name: '',
  subtitle: '',
  description: [''],
  logoFile: null,
  logoLandingFile: null,
  removeLogo: false,
  removeLogoLanding: false
})

/** i18n từ API → nháp cho form (mọi ngôn ngữ đều có mục, chưa dịch = rỗng). */
export function draftsFromI18n(i18n?: Record<string, PartnerI18nEntry> | null): PartnerTranslationDrafts {
  return Object.fromEntries(
    PARTNER_TRANSLATION_LOCALES.map(({ code }) => {
      const t = i18n?.[code]

      return [
        code,
        {
          ...emptyDraft(),
          name: t?.name ?? '',
          subtitle: t?.subtitle ?? '',
          description: t?.description?.length ? [...t.description] : ['']
        }
      ]
    })
  )
}

/** Nháp → FormData: `translations` (JSON chữ + cờ xoá) + file `translation_logo[locale]`, `translation_logo_landing[locale]`. */
export function appendTranslations(formData: FormData, drafts: PartnerTranslationDrafts) {
  const payload: Record<string, unknown> = {}

  for (const { code } of PARTNER_TRANSLATION_LOCALES) {
    const d = drafts[code]

    if (!d) continue

    payload[code] = {
      name: d.name.trim(),
      subtitle: d.subtitle.trim(),
      description: d.description.map(x => x.trim()).filter(Boolean),
      remove_logo: d.removeLogo,
      remove_logo_landing: d.removeLogoLanding
    }
    if (d.logoFile) formData.append(`translation_logo[${code}]`, d.logoFile)
    if (d.logoLandingFile) formData.append(`translation_logo_landing[${code}]`, d.logoLandingFile)
  }

  formData.append('translations', JSON.stringify(payload))
}

const hasContent = (d?: PartnerTranslationDraft, current?: PartnerI18nEntry) =>
  !!d &&
  (!!d.name.trim() ||
    !!d.subtitle.trim() ||
    d.description.some(x => x.trim()) ||
    !!d.logoFile ||
    !!d.logoLandingFile ||
    (!!current?.logo_url && !d.removeLogo) ||
    (!!current?.logo_landing_url && !d.removeLogoLanding))

interface Props {
  value: PartnerTranslationDrafts
  onChange: (value: PartnerTranslationDrafts) => void

  /** Ảnh đã lưu theo ngôn ngữ (từ API) để xem trước / xoá */
  current?: Record<string, PartnerI18nEntry> | null
}

export default function PartnerTranslationFields({ value, onChange, current }: Props) {
  const [locale, setLocale] = useState<string>(PARTNER_TRANSLATION_LOCALES[0].code)
  const draft = value[locale] ?? emptyDraft()
  const saved = current?.[locale]

  const update = (patch: Partial<PartnerTranslationDraft>) => onChange({ ...value, [locale]: { ...draft, ...patch } })

  return (
    <Box sx={{ border: '1px solid', borderColor: 'divider', borderRadius: 2, p: 2, display: 'grid', gap: 2 }}>
      <Box>
        <Typography variant='body2' sx={{ fontWeight: 600 }}>
          Bản dịch theo ngôn ngữ
        </Typography>
        <Typography variant='caption' color='text.secondary'>
          Nội dung phía trên là bản tiếng Việt (mặc định). Chọn ngôn ngữ để nhập bản dịch và ảnh riêng — khách đổi
          ngôn ngữ thì banner, logo, tên và mô tả đổi theo. Trường nào để trống sẽ dùng bản tiếng Việt.
        </Typography>
      </Box>

      <CustomTextField select fullWidth label='Ngôn ngữ' value={locale} onChange={e => setLocale(e.target.value)}>
        {PARTNER_TRANSLATION_LOCALES.map(l => (
          <MenuItem key={l.code} value={l.code}>
            {l.label}
            {hasContent(value[l.code], current?.[l.code]) ? ' ✓' : ''}
          </MenuItem>
        ))}
      </CustomTextField>

      <CustomTextField
        fullWidth
        label='Tên đối tác (bản dịch)'
        value={draft.name}
        onChange={e => update({ name: e.target.value })}
        inputProps={{ maxLength: 255 }}
      />
      <CustomTextField
        fullWidth
        label='Tiêu đề phụ (bản dịch)'
        value={draft.subtitle}
        onChange={e => update({ subtitle: e.target.value })}
        inputProps={{ maxLength: 500 }}
      />

      <Box>
        <Typography variant='body2' sx={{ mb: 1, fontWeight: 600 }}>
          Mô tả (bản dịch)
        </Typography>
        {draft.description.map((line, index) => (
          <div key={index} className='flex gap-2 mb-2'>
            <CustomTextField
              fullWidth
              value={line}
              placeholder={`Dòng mô tả ${index + 1}`}
              onChange={e => update({ description: draft.description.map((x, i) => (i === index ? e.target.value : x)) })}
            />
            {draft.description.length > 1 && (
              <IconButton
                size='small'
                color='error'
                onClick={() => update({ description: draft.description.filter((_, i) => i !== index) })}
              >
                <Trash2 size={16} />
              </IconButton>
            )}
          </div>
        ))}
        <Button size='small' startIcon={<Plus size={14} />} onClick={() => update({ description: [...draft.description, ''] })}>
          Thêm dòng
        </Button>
      </Box>

      <Box sx={{ display: 'grid', gridTemplateColumns: { xs: '1fr', md: '1fr 1fr' }, gap: 2 }}>
        <TranslationImage
          key={`${locale}-logo`}
          title='Banner header (bản dịch)'
          hint='840×116px — để trống dùng banner tiếng Việt'
          accept='.png,.webp,.jpg,.jpeg'
          file={draft.logoFile}
          savedUrl={draft.removeLogo ? undefined : saved?.logo_url}
          onSelect={file => update({ logoFile: file, removeLogo: false })}
          onClear={() => update({ logoFile: null, removeLogo: !!saved?.logo_url })}
          wide
        />
        <TranslationImage
          key={`${locale}-landing`}
          title='Logo landing (bản dịch)'
          hint='~160×80px — để trống dùng logo tiếng Việt'
          accept='.png,.svg,.webp,.jpg,.jpeg'
          file={draft.logoLandingFile}
          savedUrl={draft.removeLogoLanding ? undefined : saved?.logo_landing_url}
          onSelect={file => update({ logoLandingFile: file, removeLogoLanding: false })}
          onClear={() => update({ logoLandingFile: null, removeLogoLanding: !!saved?.logo_landing_url })}
        />
      </Box>
    </Box>
  )
}

function TranslationImage({
  title,
  hint,
  accept,
  file,
  savedUrl,
  onSelect,
  onClear,
  wide
}: {
  title: string
  hint: string
  accept: string
  file: File | null
  savedUrl?: string
  onSelect: (file: File) => void
  onClear: () => void
  wide?: boolean
}) {
  const [preview, setPreview] = useState<string | null>(null)

  // Xem trước file mới chọn; thu hồi URL tạm khi đổi file / đóng
  useEffect(() => {
    if (!file) return setPreview(null)

    const url = URL.createObjectURL(file)

    setPreview(url)

    return () => URL.revokeObjectURL(url)
  }, [file])

  const shown = preview || savedUrl

  return (
    <Box>
      <Typography variant='body2' sx={{ fontWeight: 600 }}>
        {title}
      </Typography>
      <Typography variant='caption' color='text.secondary' sx={{ display: 'block', mb: 1 }}>
        {hint}
      </Typography>

      {shown ? (
        <Box sx={{ position: 'relative', display: 'inline-block', maxWidth: '100%' }}>
          <Box
            component='img'
            src={shown}
            alt={title}
            sx={{
              display: 'block',
              maxWidth: '100%',
              height: wide ? 58 : 50,
              objectFit: wide ? 'fill' : 'contain',
              border: '1px solid',
              borderColor: 'divider',
              borderRadius: 1
            }}
          />
          <IconButton
            size='small'
            onClick={onClear}
            title='Xoá ảnh bản dịch'
            sx={{ position: 'absolute', top: -10, right: -10, bgcolor: 'background.paper', border: '1px solid', borderColor: 'divider' }}
          >
            <X size={12} />
          </IconButton>
          <Typography variant='caption' color='text.secondary' sx={{ display: 'block' }}>
            {preview ? 'Ảnh mới (lưu khi bấm Cập nhật)' : 'Ảnh hiện tại'}
          </Typography>
        </Box>
      ) : (
        <Button component='label' variant='outlined' size='small' startIcon={<Upload size={14} />}>
          Chọn ảnh
          <input
            hidden
            type='file'
            accept={accept}
            onChange={e => {
              const f = e.target.files?.[0]

              if (f) onSelect(f)
              e.target.value = ''
            }}
          />
        </Button>
      )}
    </Box>
  )
}
