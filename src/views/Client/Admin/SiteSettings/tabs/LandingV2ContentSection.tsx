'use client'

import React, { useState } from 'react'

import {
  Accordion,
  AccordionDetails,
  AccordionSummary,
  Button,
  Chip,
  IconButton,
  TextField,
  ToggleButton,
  ToggleButtonGroup,
  Tooltip
} from '@mui/material'
import { ArrowDown, ArrowUp, ChevronDown, Eye, Plus, RotateCcw, Trash2 } from 'lucide-react'

import { useBranding } from '@/app/contexts/BrandingContext'
import { DICT, type LandingLang } from '@/views/LandingV2/i18n'
import {
  CONTENT_GROUPS,
  PREVIEW_KEY,
  cleanContent,
  cleanValue,
  getDefault,
  type ContentField,
  type ContentValue,
  type LandingV2Content
} from '@/views/LandingV2/content'

import type { BrandingSettings } from './shared'

// Sửa chữ trên /landing-v2 theo từng ngôn ngữ. Ô trống = dùng chữ mặc định (hiện mờ trong ô).
// Lưu bằng nút "Lưu" chung của trang Cài đặt site (gửi kèm branding.landing_v2).
type Props = {
  branding: BrandingSettings
  setBranding: React.Dispatch<React.SetStateAction<BrandingSettings>>
}

const LANGS: { code: LandingLang; label: string }[] = [
  { code: 'vi', label: 'Tiếng Việt' },
  { code: 'en', label: 'English (cả cn/ko/ja)' }
]

export default function LandingV2ContentSection({ branding, setBranding }: Props) {
  const { isChild } = useBranding()
  const [lang, setLang] = useState<LandingLang>('vi')
  const content: LandingV2Content = branding.landing_v2 || {}
  const values = content[lang] || {}
  const dict = DICT[lang]

  const setField = (key: string, value: ContentValue | undefined) =>
    setBranding(prev => {
      const all: LandingV2Content = { ...(prev.landing_v2 || {}) }
      const cur = { ...(all[lang] || {}) }

      if (value === undefined) delete cur[key]
      else cur[key] = value
      all[lang] = cur

      return { ...prev, landing_v2: all }
    })

  const resetGroup = (fields: ContentField[]) =>
    setBranding(prev => {
      const all: LandingV2Content = { ...(prev.landing_v2 || {}) }
      const cur = { ...(all[lang] || {}) }

      fields.forEach(f => delete cur[f.key])
      all[lang] = cur

      return { ...prev, landing_v2: all }
    })

  const isEdited = (f: ContentField) => cleanValue(f.kind, values[f.key]) !== undefined

  const handlePreview = () => {
    sessionStorage.setItem(PREVIEW_KEY, JSON.stringify(cleanContent(content)))
    window.open(`/${lang}/landing-v2?preview=1`, '_blank')
  }

  const groups = CONTENT_GROUPS.filter(g => !(g.parentOnly && isChild))

  return (
    <div style={{ display: 'flex', flexDirection: 'column', gap: 16 }}>
      <div style={{ display: 'flex', gap: 12, alignItems: 'center', flexWrap: 'wrap' }}>
        <ToggleButtonGroup
          size='small'
          exclusive
          value={lang}
          onChange={(_, v) => v && setLang(v)}
          aria-label='Ngôn ngữ đang sửa'
        >
          {LANGS.map(l => {
            const n = Object.keys(cleanContent(content)[l.code] || {}).length

            return (
              <ToggleButton key={l.code} value={l.code} sx={{ textTransform: 'none', fontSize: 13, px: 2 }}>
                {l.label}
                {n > 0 && <Chip size='small' label={n} sx={{ ml: 1, height: 18, fontSize: 11 }} />}
              </ToggleButton>
            )
          })}
        </ToggleButtonGroup>
        <div style={{ flex: 1 }} />
        <Button
          variant='outlined'
          size='small'
          startIcon={<Eye size={14} />}
          onClick={handlePreview}
          sx={{ textTransform: 'none', fontSize: 13, fontWeight: 600 }}
        >
          Xem trước ({lang.toUpperCase()})
        </Button>
      </div>

      <div style={{ fontSize: 12, color: '#64748b', lineHeight: 1.6 }}>
        Để trống ô nào thì trang dùng chữ mặc định (chữ mờ trong ô). &quot;Xem trước&quot; hiện cả phần chưa lưu, chỉ
        bạn thấy. Bấm <b>Lưu</b> ở cuối trang để áp dụng cho khách (trang cập nhật trong khoảng 5 phút).
      </div>

      {groups.map(g => {
        const edited = g.fields.filter(isEdited).length

        return (
          <Accordion
            key={g.id}
            disableGutters
            sx={{ border: '1px solid #e2e8f0', borderRadius: '10px !important', boxShadow: 'none', '&:before': { display: 'none' } }}
          >
            <AccordionSummary expandIcon={<ChevronDown size={18} />}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
                <span style={{ fontSize: 14, fontWeight: 600, color: '#1e293b' }}>{g.title}</span>
                {edited > 0 && <Chip size='small' color='primary' variant='outlined' label={`Đã sửa ${edited}`} />}
                {g.desc && <span style={{ fontSize: 12, color: '#94a3b8' }}>{g.desc}</span>}
              </div>
            </AccordionSummary>
            <AccordionDetails sx={{ display: 'flex', flexDirection: 'column', gap: 2, pt: 0 }}>
              {g.fields.map(f => (
                <FieldEditor
                  key={f.key}
                  field={f}
                  value={values[f.key]}
                  def={getDefault(dict, f.key)}
                  onChange={v => setField(f.key, v)}
                />
              ))}
              {edited > 0 && (
                <div>
                  <Button
                    size='small'
                    color='inherit'
                    startIcon={<RotateCcw size={14} />}
                    onClick={() => resetGroup(g.fields)}
                    sx={{ textTransform: 'none', fontSize: 12, color: '#64748b' }}
                  >
                    Về mặc định cả mục này ({lang.toUpperCase()})
                  </Button>
                </div>
              )}
            </AccordionDetails>
          </Accordion>
        )
      })}
    </div>
  )
}

function FieldEditor({
  field,
  value,
  def,
  onChange
}: {
  field: ContentField
  value: ContentValue | undefined
  def: unknown
  onChange: (v: ContentValue | undefined) => void
}) {
  const kind = field.kind || 'text'
  const edited = cleanValue(kind, value) !== undefined

  const reset = edited ? (
    <Tooltip title='Về chữ mặc định'>
      <IconButton size='small' onClick={() => onChange(undefined)}>
        <RotateCcw size={14} />
      </IconButton>
    </Tooltip>
  ) : null

  if (kind === 'pairs') {
    const cfg = field.pair || { a: 'Cột 1', b: 'Cột 2', max: 20, addLabel: 'Thêm dòng' }
    const defaults = (def as [string, string][]) || []
    const rows = Array.isArray(value) ? (value as [string, string][]) : null

    const update = (next: [string, string][]) => onChange(next)

    return (
      <div>
        <Label field={field} extra={reset} />
        {!rows ? (
          <div style={{ fontSize: 12, color: '#64748b', display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            Đang dùng {defaults.length} dòng mặc định.
            <Button
              size='small'
              variant='outlined'
              onClick={() => update(defaults.map(([q, a]) => [q, a]))}
              sx={{ textTransform: 'none', fontSize: 12 }}
            >
              Sửa danh sách
            </Button>
          </div>
        ) : (
          <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
            {rows.map(([q, a], i) => (
              <div
                key={i}
                style={{ display: 'flex', gap: 8, padding: 10, border: '1px solid #e2e8f0', borderRadius: 8, background: '#fff' }}
              >
                <div style={{ flex: 1, display: 'flex', flexDirection: 'column', gap: 8 }}>
                  <TextField
                    size='small'
                    label={`${cfg.a} ${i + 1}`}
                    value={q}
                    onChange={e => update(rows.map((r, j) => (j === i ? [e.target.value, r[1]] : r)))}
                    inputProps={{ maxLength: 300 }}
                  />
                  <TextField
                    size='small'
                    label={cfg.b}
                    value={a}
                    multiline={!!cfg.longB}
                    minRows={cfg.longB ? 2 : undefined}
                    onChange={e => update(rows.map((r, j) => (j === i ? [r[0], e.target.value] : r)))}
                    inputProps={{ maxLength: 1500 }}
                  />
                </div>
                <div style={{ display: 'flex', flexDirection: 'column' }}>
                  <IconButton
                    size='small'
                    disabled={i === 0}
                    aria-label='Lên'
                    onClick={() => {
                      const n = [...rows]

                      ;[n[i - 1], n[i]] = [n[i], n[i - 1]]
                      update(n)
                    }}
                  >
                    <ArrowUp size={14} />
                  </IconButton>
                  <IconButton
                    size='small'
                    disabled={i === rows.length - 1}
                    aria-label='Xuống'
                    onClick={() => {
                      const n = [...rows]

                      ;[n[i + 1], n[i]] = [n[i], n[i + 1]]
                      update(n)
                    }}
                  >
                    <ArrowDown size={14} />
                  </IconButton>
                  <IconButton
                    size='small'
                    color='error'
                    aria-label='Xoá'
                    onClick={() => update(rows.filter((_, j) => j !== i))}
                  >
                    <Trash2 size={14} />
                  </IconButton>
                </div>
              </div>
            ))}
            <div>
              <Button
                size='small'
                startIcon={<Plus size={14} />}
                disabled={rows.length >= cfg.max}
                onClick={() => update([...rows, ['', '']])}
                sx={{ textTransform: 'none', fontSize: 12 }}
              >
                {cfg.addLabel}
              </Button>
            </div>
          </div>
        )}
      </div>
    )
  }

  if (kind === 'list') {
    const lines = Array.isArray(value) ? (value as string[]) : []

    return (
      <div>
        <Label field={field} extra={reset} />
        <TextField
          size='small'
          fullWidth
          multiline
          minRows={3}
          value={lines.join('\n')}
          placeholder={((def as string[]) || []).join('\n')}
          onChange={e => onChange(e.target.value ? e.target.value.split('\n').slice(0, 20) : undefined)}
        />
      </div>
    )
  }

  return (
    <div>
      <Label field={field} extra={reset} />
      <TextField
        size='small'
        fullWidth
        multiline={kind === 'textarea'}
        minRows={kind === 'textarea' ? 2 : undefined}
        value={typeof value === 'string' ? value : ''}
        placeholder={typeof def === 'string' ? def : ''}
        onChange={e => onChange(e.target.value || undefined)}
        inputProps={{ maxLength: kind === 'textarea' ? 600 : 200 }}
      />
    </div>
  )
}

function Label({ field, extra }: { field: ContentField; extra?: React.ReactNode }) {
  return (
    <div style={{ display: 'flex', alignItems: 'center', gap: 4, marginBottom: 4, minHeight: 28 }}>
      <span style={{ fontSize: 12, fontWeight: 600, color: '#475569' }}>{field.label}</span>
      {field.hint && <span style={{ fontSize: 11, color: '#94a3b8' }}>· {field.hint}</span>}
      {extra}
    </div>
  )
}
