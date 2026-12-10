---
title: Cách cài proxy vào trình duyệt antidetect (GoLogin, AdsPower…)
description: Hướng dẫn từng bước gắn proxy HTTP/SOCKS5 vào profile trình duyệt antidetect như GoLogin, AdsPower, Hidemyacc, MoreLogin và cách kiểm tra proxy đã nhận đúng.
date: 2026-12-08
category: Hướng dẫn
tags: [antidetect, GoLogin, AdsPower, cài proxy]
cover: /images/blog/cach-cai-proxy-vao-trinh-duyet-antidetect.webp
coverAlt: Biểu tượng các trình duyệt web
coverCredit: "Ảnh: Denny Müller / Unsplash"
coverCreditUrl: https://unsplash.com/photos/logo-JySoEnr-eOg
---

Trình duyệt antidetect cho phép bạn tạo nhiều **profile** tách biệt, mỗi profile như một máy tính riêng. Gắn **mỗi profile một proxy** là bước quan trọng nhất để các tài khoản không bị liên kết với nhau.

## Chuẩn bị

- Proxy đã mua, dạng `ip:port:user:pass` (hoặc `ip:port` nếu dùng xác thực IP whitelist).
- Biết proxy là **HTTP** hay **SOCKS5** — xem trong trang quản lý proxy.
- Phần mềm antidetect đã cài và đăng nhập.

Ví dụ thông tin proxy:

```
192.0.2.15:8080:user123:pass456
```

Tách ra thành: **Host** `192.0.2.15` · **Port** `8080` · **Username** `user123` · **Password** `pass456`.

## Các bước chung

Tên nút có thể khác một chút giữa các phần mềm, nhưng cách làm gần như giống nhau:

1. **Tạo profile mới** (New profile / Tạo hồ sơ).
2. Mở phần **Proxy** trong cài đặt profile.
3. Chọn **loại proxy**: HTTP hoặc SOCKS5 — phải đúng với loại bạn mua.
4. Nhập **Host, Port, Username, Password**. Nhiều phần mềm cho dán nguyên chuỗi `ip:port:user:pass` rồi tự tách.
5. Bấm **Check proxy / Kiểm tra** ngay trong phần mềm (nếu có) — thấy IP và quốc gia hiện ra là được.
6. **Lưu profile** và mở trình duyệt.

## Lưu ý theo từng phần mềm

### GoLogin

Trong màn hình tạo profile, mở tab **Proxy**, chọn loại kết nối rồi điền thông tin. GoLogin có nút kiểm tra để xem IP trước khi lưu.

### AdsPower

Ở bước tạo profile, phần **Proxy** chọn kiểu proxy tuỳ chỉnh, chọn HTTP/SOCKS5 rồi điền thông tin. Có thể nhập proxy hàng loạt khi tạo nhiều profile cùng lúc.

### Hidemyacc, MoreLogin, Multilogin

Cách làm tương tự: tạo profile → mục Proxy → chọn loại → điền thông tin → kiểm tra → lưu.

## Kiểm tra proxy đã nhận đúng chưa

Sau khi mở profile, truy cập một trang xem IP (ví dụ trang "what is my IP"). IP hiển thị phải **trùng IP của proxy**, không phải IP mạng nhà bạn.

Bạn cũng có thể dán proxy vào [công cụ kiểm tra proxy](/vi/check-proxy) để xem proxy còn sống, IP thoát thật và độ trễ trước khi gắn vào profile.

## Lỗi hay gặp

| Hiện tượng | Nguyên nhân thường gặp |
|---|---|
| Không kết nối được | Chọn sai loại (HTTP ↔ SOCKS5), sai port |
| Báo sai mật khẩu | Gõ nhầm user/pass, có khoảng trắng thừa khi dán |
| IP hiện vẫn là IP nhà | Profile chưa lưu proxy, hoặc đang mở profile khác |
| Proxy chậm | Vị trí proxy ở xa, hoặc đang dùng chung quá nhiều luồng |

## Nguyên tắc vàng

- **Một profile – một proxy – một tài khoản.**
- Nuôi tài khoản lâu dài nên dùng **proxy tĩnh** để IP không đổi. Xem bài [Proxy tĩnh là gì](/vi/blog/proxy-tinh-la-gi).

Cần proxy để bắt đầu? Xem các gói của {{brand}} tại [Proxy tĩnh](/vi/proxy-tinh) và [Proxy xoay](/vi/proxy-xoay).
