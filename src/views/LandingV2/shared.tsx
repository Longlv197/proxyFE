// Phần dùng chung giữa Landing v2 và Blog (cùng giao diện): font, CSS reset trang, logo thương hiệu.

// Font tải lúc chạy qua <link> (React 19 tự đưa lên <head>), KHÔNG dùng next/font/google:
// next/font tải font lúc build/dev — mạng chặn fonts.gstatic.com là Turbopack báo lỗi
// "NextFontGoogleFontFileReplacer ... failed" và page không lên. Mất mạng thì chỉ rơi về font hệ thống.
const FONT_CSS =
  'https://fonts.googleapis.com/css2?family=Inter+Tight:wght@400;500;600;700;800&family=JetBrains+Mono:wght@500;600&display=swap'

/** Font + bỏ giới hạn chiều cao html/body của globals.css (trang cần cuộn tự nhiên). Đặt đầu cây .lp2 */
export const PageChrome = () => (
  <>
    <link rel='preconnect' href='https://fonts.googleapis.com' />
    <link rel='preconnect' href='https://fonts.gstatic.com' crossOrigin='' />
    <link rel='stylesheet' href={FONT_CSS} precedence='default' />
    {/* Landing cần cuộn tự nhiên — globals.css giới hạn html/body = viewport (giống layout landing cũ) */}
    <style
      dangerouslySetInnerHTML={{
        __html: `html, html body { height: auto !important; block-size: auto !important; min-block-size: auto !important; overflow-y: auto !important; }
html body { flex: none !important; display: block !important; }
html body .main { background: none !important; display: block !important; height: auto !important; block-size: auto !important; flex: none !important; }`
      }}
    />
  </>
)

// Logo giống landing cũ (MainHeader): máy tính (≥1200px) hiện logo đầy đủ, nhỏ hơn hiện logo icon.
// Không có icon → logo đầy đủ thu nhỏ. Không có logo nào → ký hiệu mặc định + tên site.
// Logo đặt trên nền sáng (.lp-logo) vì logo đầy đủ có chữ tối, nav/footer landing này nền tối.
export const BrandLogo = ({ logo, logoIcon, name }: { logo: string; logoIcon: string; name: string }) => {
  if (!logo && !logoIcon) {
    return (
      <>
        <span className='lp-brand-mark' aria-hidden>
          <svg
            viewBox='0 0 24 24'
            fill='none'
            stroke='#fff'
            strokeWidth='2.4'
            strokeLinecap='round'
            strokeLinejoin='round'
          >
            <circle cx='12' cy='12' r='3' />
            <path d='M12 3v3M12 18v3M3 12h3M18 12h3M5.6 5.6l2.1 2.1M16.3 16.3l2.1 2.1M5.6 18.4l2.1-2.1M16.3 7.7l2.1-2.1' />
          </svg>
        </span>
        {name}
      </>
    )
  }

  return (
    <>
      {/* eslint-disable @next/next/no-img-element */}
      {logoIcon && <img className={`lp-logo-icon${logo ? '' : ' lp-always'}`} src={logoIcon} alt={name} />}
      {logo && <img className={`lp-logo-full${logoIcon ? '' : ' lp-always'}`} src={logo} alt={name} />}
      {/* eslint-enable @next/next/no-img-element */}
    </>
  )
}
