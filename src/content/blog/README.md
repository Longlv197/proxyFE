# Blog — cách viết bài

Bài viết là file Markdown trong repo, **không lưu DB**. Thêm/sửa bài = sửa file → commit → deploy FE.

```
src/content/blog/
├── vi/   ← bài tiếng Việt  → /vi/blog/<tên-file>
└── en/   ← bài tiếng Anh   → /en/blog/<tên-file>  (cn/ko/ja cũng xem bản tiếng Anh)
```

## Tạo bài mới

1. Tạo file `src/content/blog/vi/<slug>.md`. **Tên file = đường dẫn bài**: chỉ chữ thường không dấu, số, gạch ngang
   (vd `proxy-tinh-la-gi.md` → `/vi/blog/proxy-tinh-la-gi`). File bắt đầu bằng `_` sẽ bị bỏ qua (dùng làm nháp/mẫu).
2. Đầu file là phần thông tin (frontmatter):

```markdown
---
title: Proxy tĩnh là gì? Khi nào nên dùng          # bắt buộc — tiêu đề bài (H1 + tiêu đề Google, nên ≤ 60 ký tự)
description: Giải thích proxy tĩnh ...             # bắt buộc — mô tả Google, nên 140–160 ký tự
date: 2026-12-10                                   # bắt buộc — ngày đăng (YYYY-MM-DD), bài mới nhất lên đầu
updated: 2026-12-20                                # tuỳ chọn — ngày cập nhật
category: Kiến thức                                # chủ đề (dùng để lọc + bài liên quan)
tags: [proxy tĩnh, nuôi tài khoản]                 # từ khoá
cover: /images/blog/proxy-tinh-la-gi.webp                 # tuỳ chọn — ảnh bìa trong /public (16:9). Không có → khối màu brand
coverAlt: Tủ máy chủ trong trung tâm dữ liệu       # tuỳ chọn — mô tả ảnh (SEO + người khiếm thị). Không có → dùng title
coverCredit: "Ảnh: Tên tác giả / Unsplash"          # tuỳ chọn — dòng ghi nguồn dưới ảnh bìa
coverCreditUrl: https://unsplash.com/photos/...     # tuỳ chọn — link nguồn (chỉ nhận https)
translation: what-is-a-static-proxy                # tuỳ chọn — tên file bản dịch bên en/ (để nối 2 bản)
draft: true                                        # tuỳ chọn — nháp: chỉ hiện khi chạy dev, production ẩn
---
```

3. Nội dung viết Markdown bình thường: `## Tiêu đề mục`, `### Mục con`, danh sách, **đậm**, [link](/vi/proxy-tinh),
   bảng, `> trích dẫn`, ảnh `![mô tả](/images/blog/x.png)`.
   - Không dùng `#` (H1) trong bài — tiêu đề bài đã là H1. Lỡ dùng thì tự hạ thành H2.
   - Mục `##` / `###` tự vào **mục lục** (hiện khi bài có từ 3 mục trở lên).
   - Link nội bộ nhớ có ngôn ngữ: `/vi/proxy-tinh`, `/en/proxy-tinh`.

## Quy tắc nội dung

- Viết `{{brand}}` thay cho tên thương hiệu — tự đổi thành tên site (site con hiện tên của site con).
  **Không** viết cứng tên thương hiệu.
- **Không** nhắc tên nhà cung cấp proxy gốc (site con không được lộ nhà cung cấp).
- Không bịa số liệu / đánh giá. Giá cụ thể nên dẫn link sang trang mua thay vì ghi số (giá đổi là bài sai).

## Ảnh bìa

- Lưu ở `public/images/blog/<slug>.webp`, cỡ **1600×900 (16:9)**, WebP, cố gắng < 250 KB.
- Chỉ dùng ảnh có giấy phép cho phép dùng thương mại: ảnh tự chụp/tự thiết kế, hoặc Unsplash / Pexels (lọc "Free", tránh Unsplash+). Ghi nguồn bằng `coverCredit` + `coverCreditUrl`.
- Không dùng ảnh có logo/tên nhà cung cấp proxy, ảnh chụp màn hình có dữ liệu thật của khách.
