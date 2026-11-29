# Review quần áo: quy trình A → Z (chuẩn cố định)

Nguồn duy nhất: `templates/flow/clothing-review.json`. Prompt **không viết tay**: `node scripts/review-prompt.mjs <mã> [image|video]`.

| # | Bước | Ai | Vào | Ra | Cổng (đạt mới đi tiếp) |
|---|------|----|-----|----|------------------------|
| 1 | Chọn sản phẩm, tạo mã | người + AI | link + 1 ảnh rõ, đúng 1 món | `node scripts/hub.mjs create "<tên>"` → **mã Hub** dùng cho mọi thư mục; ảnh → `work/<mã>/source/product.jpg` | ảnh nhiều màu → cắt lấy 1 áo 1 màu; chữ nhỏ trên áo → báo trước |
| 2 | Điền `products/<mã>/review.json` | AI | ảnh, tên | name, setting, short, garment, inner, bottom, lock | chỉ tả cái thấy trong ảnh |
| 3 | Chọn bối cảnh | AI | loại đồ | `setting`: casual / office / street / sport | studio, nền trung tính, không trắng |
| 4 | Ảnh đầu | Flow | prompt `image` + product.jpg | tải 1K → `node scripts/review-take.mjs <mã> still` | đúng túi, cổ, màu, chữ; không thấy mắt |
| 5 | **Gỡ sao trên ảnh** | `python3 scripts/unsparkle_video.py still.png start.png` (skill `remove-watermark` không thấy sao nằm lệch hoặc nền sáng) | PNG bước 4 | `start.png` | `stars` không rỗng và nhìn lại góc dưới phải; sao còn → dừng |
| 6 | Video | Flow | `start.png` làm khung đầu (15 s không nhận khung cuối) + prompt `video` | 1 clip 15 s, tải 1080p → `node scripts/review-take.mjs <mã> clip` | không mắt, không quay lưng, tay không kéo áo, áo không đổi |
| 7 | Dựng | `node scripts/review-build.mjs <mã>` | clip | mp4, `_qa.png`, `_corner.png` | build tự gỡ dấu cố định của clip |
| 8 | Kiểm góc | AI | `_corner.png` | sạch | còn dấu → dừng, không giao |
| 9 | QA | agent độc lập | video + ảnh sản phẩm | PASS / FAIL | FAIL → sửa mốc `camera`, dựng lại |
| 10 | Lưu | `node scripts/review-build.mjs <mã> --push` | sau khi PASS | Hub: nguồn + thành phẩm, trạng thái Đã edit | bản trùng tên + cỡ không up lại |
| 11 | Đăng | người | video trên Hub | trạng thái Đã đăng | bật nhãn nội dung AI, kiểm chữ trên áo |

## Mốc giây của clip ↔ cảnh dựng

| Clip | Hành động | Cảnh dựng |
|---|---|---|
| 0–2 s | bước tới | hook |
| 2–5 s | xoay 3/4 | turn, hem |
| 5–8 s | quay lại, đứng yên | chest (tên áo) |
| 8–11 s | đưa cẳng tay ra | cuff |
| 11–13 s | buông tay, xoay vai | open |
| 13–15 s | đút túi, lùi về dáng đầu | loop |

Clip lệch mốc → ghi `from` trong `review.json`, không sửa template.

## Dựng mượt

Clip gốc chạy **hết một lần, không cắt**. Chỉ có **một đường máy chậm** qua các mốc `camera` trong template (mỗi lần đổi cỡ cảnh 1,5–2 s, zoom 1,06–1,18, **hai vai luôn trọn trong khung**). Không zoom nhanh, không nhoè giả, không rung, không chớp. 24 fps.

## Khoá (không được bỏ khỏi prompt)

Một món đồ duy nhất, đúng ảnh · mắt luôn ngoài khung · tay không nắm/kéo/nâng áo · không quay lưng · không chữ trong hình · một cú máy liền.

## Dấu hiển thị

Chỉ gỡ dấu **nhìn thấy** trên nội dung mình tạo; vẫn khai AI khi đăng. Không cắt, không vá: đảo lớp phủ trắng.

## Quy tắc viết prompt (mọi sản phẩm giống nhau)

1. Chỉ đổi biến trong `review.json`; câu chữ chung nằm trong template. Sửa câu chữ = sửa template, không sửa bản prompt đã sinh.
2. Thứ tự prompt video: Cinematography → Subject → mốc `[mm:ss-mm:ss]` mỗi mốc **1 hành động** → Context → Style + khoá.
3. Mỗi cảnh dựng có đúng 1 mốc hành động trong clip (cột `shot` của `video.timeline`).
4. Tả cái muốn thấy; không bịa chi tiết ngoài ảnh sản phẩm.
5. Bối cảnh studio theo loại đồ, nền trung tính không trắng.
6. Tay không chạm áo ở mọi mốc; mắt ngoài khung; mốc cuối quay về dáng khung đầu.

## Lưu ở đâu (một mã cho tất cả)

| Cái gì | Ở đâu | Git |
|---|---|---|
| Thông tin áo, khung riêng | `products/<mã>/review.json` | commit |
| Ảnh sản phẩm, ảnh đầu, clip | `work/<mã>/source/` (`product.jpg`, `studio/still_raw.png`, `studio/start.png`, `main.mp4`) | không (ignore) |
| Thành phẩm | `work/<mã>/out/<mã>.mp4`, `_cover.png`, `_qa.png`, `_corner.png` | không |
| Bản lưu chính thức | Hub `<mã>`: Source = product.jpg, start.png, main.mp4; Kết quả = mp4 + bìa | Drive |
| Template + video mẫu | `templates/flow/clothing-review.json`, Video Studio "Clothing Review" | commit |

`~/Downloads` không giữ gì: `review-take.mjs` chuyển file vào đúng chỗ.

## Mẹo thao tác Flow

Chip cài đặt, nút radio và ô "Bắt đầu": dùng `locator(...).dispatchEvent('click')` (bấm bằng chuột hay trượt). Mỗi lần chỉ tải 1 file rồi chạy `review-take.mjs` ngay (lệnh lấy file mới nhất).
