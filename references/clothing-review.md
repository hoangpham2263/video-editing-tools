# Review quần áo: quy trình A → Z (chuẩn cố định)

Nguồn duy nhất: `templates/flow/clothing-review.json`. Prompt **không viết tay**: `node scripts/review-prompt.mjs <mã> [image|video]`.

| # | Bước | Ai | Vào | Ra | Cổng (đạt mới đi tiếp) |
|---|------|----|-----|----|------------------------|
| 1 | Chọn sản phẩm, tạo mã | người + AI | sản phẩm đã research trong app (Research Affiliate, có bài nháp) + 1 ảnh rõ, đúng 1 món | `node scripts/hub.mjs create "<tên>"` → **mã Hub** dùng cho mọi thư mục; ảnh → `work/<mã>/source/product.jpg` | ảnh nhiều màu → cắt lấy 1 áo 1 màu; chữ nhỏ trên áo → báo trước |
| 2 | Điền `products/<mã>/review.json` | AI | ảnh, tên | name, setting, short, garment, inner, bottom, lock | chỉ tả cái thấy trong ảnh |
| 3 | Chọn bối cảnh | AI | loại đồ | `setting`: casual / office / street / sport | studio, nền trung tính, không trắng |
| 4 | Ảnh đầu (0 credit) | Flow Nano Banana | prompt `image` + product.jpg | tải 1K → `node scripts/review-take.mjs <mã> still` | đúng màu, cổ, túi, chữ; không mắt; không trang sức/đồng hồ; **khung cằm tới dưới gối, máy lùi xa một chút; tường hai bên tay ≥ ~8–10% bề ngang** (sai thì tạo lại, miễn phí) |
| 5 | **Gỡ dấu trên ảnh** | `python3 scripts/unsparkle_video.py still_raw.png start.png` (gỡ cả ngôi sao lẫn nhãn "AI") | PNG bước 4 | `start.png` | nhìn lại góc dưới phải; còn dấu → dừng |
| 6 | Video (60 credit + 5 tải 1080p) | Flow Omni 1.2 Flash | `start.png` làm khung đầu (15 s không nhận khung cuối) + prompt `video` | 1 clip 15 s, tải 1080p → `node scripts/review-take.mjs <mã> clip` | không mắt, không quay lưng, tay không kéo/véo áo, không nhảy hình, áo không đổi; lỗi → tạo lại tối đa 1 lần, lặp lại lỗi cũ → sửa template |
| 7 | Dựng | `node scripts/review-build.mjs <mã>` | clip | mp4, `_qa.png`, `_corner.png` | build tự gỡ dấu cố định của clip |
| 8 | Kiểm góc | AI | `_corner.png` | sạch | còn dấu → dừng, không giao |
| 9 | QA | agent độc lập | video + ảnh sản phẩm | PASS / FAIL | FAIL → sửa `camera` (hoặc `beats` để dừng sớm) trong `review.json`, dựng lại |
| 10 | Lưu + gắn bài | `node scripts/review-build.mjs <mã> --push` | sau khi PASS | Hub (nguồn + thành phẩm) **và** app: video + bìa gắn vào bài nháp của sản phẩm (`review.json` → `item` = id sản phẩm trong app; lệnh app `pnpm motion review`) | bản trùng tên + cỡ không up lại; thiếu `item` → báo |
| 11 | Đăng | người | video trên Hub | trạng thái Đã đăng | bật nhãn nội dung AI, kiểm chữ trên áo |

## Mốc giây của clip ↔ cảnh dựng

| Clip | Hành động | Cảnh dựng |
|---|---|---|
| 0–2 s | bước tới | hook |
| 2–5 s | xoay 3/4 | turn, hem |
| 5–8 s | quay lại, đứng yên | chest (tên áo) |
| 8–11 s | đưa cẳng tay ra | cuff |
| 11–13 s | buông tay, xoay vai | open |
| 13–15 s | tay buông, lùi về chỗ đầu | loop (đuôi clip hỏng → `beats: 26` dừng ở 13 s) |

Clip lệch mốc → ghi `from` trong `review.json`, không sửa template.

## Dựng mượt

Clip gốc chạy **hết một lần, không cắt**. Chỉ có **một đường máy chậm** qua các mốc `camera` trong template (mỗi lần đổi cỡ cảnh 1,5–2 s, zoom khoảng 1,03–1,07 (1,03–1,05 lúc đưa cẳng tay ra, 8–11 s), **hai vai và tay áo luôn trọn trong khung**; mốc cuối = mốc đầu để lặp liền). Không zoom nhanh, không nhoè giả, không rung, không chớp. 24 fps.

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
6. Tay không chạm áo ở mọi mốc (cuối clip tay buông, **không đút túi** vì AI hay véo vạt áo); mắt ngoài khung.
7. Ảnh đầu: cằm tới dưới gối, máy lùi xa một chút. Đừng dùng phần trăm bề ngang (model bỏ qua) hay toàn thân chụp xa (model xoá mất đầu). Không trang sức/đồng hồ.

## Lưu ở đâu (một mã cho tất cả)

| Cái gì | Ở đâu | Git |
|---|---|---|
| Thông tin áo, id sản phẩm app (`item`), khung riêng (`camera`), dừng sớm (`beats`) | `products/<mã>/review.json` | commit |
| Ảnh sản phẩm, ảnh đầu, clip | `work/<mã>/source/` (`product.jpg`, `studio/still_raw.png`, `studio/start.png`, `main.mp4`) | không (ignore) |
| Thành phẩm | `work/<mã>/out/<mã>.mp4`, `_cover.png`, `_qa.png`, `_corner.png` | không |
| Bản lưu chính thức | Hub `<mã>`: Source = product.jpg, start.png, main.mp4; Kết quả = mp4 + bìa | Drive |
| Để đăng | App: bài nháp của sản phẩm (`/automation/workflows` → Approve), file ở `project/data/posts/<brand>/` | app DB |
| Template + video mẫu | `templates/flow/clothing-review.json`, Video Studio "Clothing Review" | commit |

`~/Downloads` không giữ gì: `review-take.mjs` chuyển file vào đúng chỗ.

## Mẹo thao tác Flow

Chip cài đặt, nút radio và ô "Bắt đầu": dùng `locator(...).dispatchEvent('click')` (bấm bằng chuột hay trượt). Mỗi lần chỉ tải 1 file rồi chạy `review-take.mjs` ngay (lệnh lấy file mới nhất).

## Credit (tài khoản Flow khongqua977, PRO)

Ảnh 0 · clip 15 s 60 · tải 1080p 5 → **một áo suôn sẻ ≈ 65 credit**. Hết credit thì dừng, không mua.

## Điền review.json cho ra ảnh đúng ngay lần đầu

Prompt ảnh cố định trong template; ảnh đúng hay sai phụ thuộc vào `review.json` (danh sách trường ở `review_fields` trong template).

1. **Ảnh sản phẩm sạch:** cắt lấy đúng 1 áo 1 màu; bỏ người mẫu có cà vạt, đồng hồ, chữ shop nếu cắt được.
2. **`garment` mở đầu bằng loại áo không thể nhầm:** "long-sleeve button-up shirt with buttons all the way down the front, not a polo" (áo dệt nổi hay ra polo nếu không ghi). Sau đó màu, chất, cổ, cúc, túi, hoạ tiết, tay dài/ngắn, sơ vin hay thả.
3. **Phóng to ảnh sản phẩm trước khi tả** (màu cúc, chỉ, nhãn cổ): ảnh shop nhỏ dễ nhìn nhầm, prompt video sẽ kéo sai theo chữ.
4. **Chỉ tả cái thấy:** không thêm túi, logo, chữ không có trong ảnh. Chữ nhỏ trên áo: tả là "small dark embroidered signature", không ghi nguyên văn.
5. **`inner`/`bottom` hợp đồ**, màu tương phản với áo để áo nổi (áo trắng → quần xám than/navy; áo xanh nhạt → quần be).
6. **Khung trong prompt tả bằng vật cụ thể** ("khuỷu tay cách mép một bàn tay"), không dùng phần trăm; mặt được giấu ở bước dựng.

### Kiểm ảnh đầu (một lần nhìn, đạt hết mới làm video)

- [ ] đúng loại áo, màu, cổ, cúc, túi như ảnh sản phẩm
- [ ] không thấy mắt; không trang sức, đồng hồ, cà vạt
- [ ] cả hai khuỷu tay có tường bên ngoài, không chạm mép
- [ ] tay đút túi, người đứng thẳng chính diện
- [ ] góc dưới phải sạch sau `unsparkle_video.py`

Thường đạt trong 1–2 ảnh. Quá 3 ảnh vẫn sai cùng một lỗi → sửa `review.json` hoặc template, đừng tạo tiếp.
