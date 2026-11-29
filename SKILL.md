---
name: video-editing-tools
description: Dựng video ngắn dọc 9:16 cho TikTok, Reels, Shorts (Remotion + ffmpeg) từ source quay thật, mỗi video theo 1 template có tên (trùng template trong Video Studio); lấy source và đẩy thành phẩm qua web Video Editing Tools (Google Drive). Dùng khi người dùng nói "dựng video", "làm video review", "edit video", "lấy source", "có source mới", "đẩy video lên", hoặc gửi file .MOV/.MP4. Cũng dựng video motion không cần quay (giọng AI, phụ đề từng từ) cho kênh cá nhân: "làm video tool AI", "video giới thiệu repo", "video TikTok cá nhân" từ ý tưởng ở Personal Socials.
---

# Video Editing Tools

Mỗi video **phải theo 1 template dựng source**: code của skill ở `templates/<slug>.json` (cùng tên template `edit` trong Video Studio; [references/templates.md](references/templates.md)). Quy tắc là code của skill (git) – không lưu trong DB/app. Template Flow (AI tạo clip) không dùng ở đây. Template quyết định thứ tự phần và số cảnh; `references/rules.md` quyết định khung chữ, phụ đề, âm thanh (chung cho mọi template). Không có video "không tên". Dựng xong, tự kiểm tra đạt thì **tự up thành phẩm lên Hub**, không cần chờ người dùng duyệt.

**Bắt buộc đọc trước:** [references/templates.md](references/templates.md), [references/rules.md](references/rules.md). Hub và lệnh: [references/hub.md](references/hub.md). Số đo mẫu: [references/style-spec.md](references/style-spec.md).

## Thư mục

```text
SKILL.md
templates/<slug>.json                 template dựng source (parts + rules) – code, commit
references/templates.md             template dựng source ở đâu, 2 loại (flow/edit), quy chuẩn train
references/rules.md                  quy tắc dựng chung (ưu tiên cao nhất), giọng phụ đề
references/hub.md                    Video Editing Tools: Drive, trạng thái, lệnh hub.mjs
references/style-spec.md             số đo từ video mẫu
products/<mã>/source.txt             kiểm kê mọi file source: phần, chọn/dự phòng/bỏ, lý do (commit)
products/<mã>/cuts.txt               cảnh đã chọn (commit)
products/<mã>/props.json             template + tiêu đề + cảnh (mỗi cảnh có "part") + phụ đề (commit)
scripts/check.mjs                    kiểm props theo template (build.sh tự gọi; --all mọi sản phẩm; --templates liệt kê template)
scripts/build.sh                     1 lệnh: kiểm → cắt → đo khựng → render → ảnh bìa [→ up]
scripts/motion.mjs                   liệt kê đoạn ít chuyển động trong cảnh đồ vật/tay cho QA xem (lưu ý, không chặn)
scripts/cut.sh                       cắt + chỉnh màu + giữ khung gốc (build.sh gọi)
scripts/hub.mjs                      lấy source / up thành phẩm (không cần mật khẩu)
scripts/extras/                      giọng đọc, nhạc tự tạo – chỉ khi được yêu cầu
remotion/                            khung dựng Remotion (composition "Review": giấy xé, phụ đề gõ chữ, chuyển cảnh mềm src/timeline.ts)
docs/                                web Video Editing Tools (GitHub Pages)
work/<mã>/source|out                 file tạm (gitignore)
```

`<mã>` luôn là mã sản phẩm trên Hub (vd `dep-suc-phoi-mau-zutaniq-z4pn`), dùng chung cho `products/`, `work/`, `remotion/public/clips/`.

## Quy trình (chạy trong thư mục skill)

1. **Lấy source**: `node scripts/hub.mjs list` → `node scripts/hub.mjs pull <mã>` (về `work/<mã>/source/`, kèm `note.txt`).
   Người dùng gửi file trực tiếp: `create "<tên>"`, chép file vào `work/<mã>/source/`, `push-source <mã> <file...>`.
**Nguyên tắc: XEM HẾT → LẬP KẾ HOẠCH → mới cắt.** Không chọn tới đâu cắt tới đó.

2. **Kiểm kê toàn bộ source** (chưa chọn gì):
   - Mọi clip: dải khung hình 1 khung/giây (`ffmpeg -i X -vf fps=1,scale=96:-2,tile=15x4 -frames:v 1 X.png`), clip > 40 s xem hết, ảnh HEIC cũng xem.
   - Ghi mốc giây **từng hành động** (bắt đầu/kết thúc), đoạn tay mò, đoạn rung, ánh sáng, góc.
   - Tìm riêng: **so sánh quay sẵn** – đầu take thoa (mặt mộc + ngón chỉ) và **cuối cùng take** lặp lại đúng động tác trên da đã xong (xem hết 10–25 s cuối take dài); ghi `TRƯỚC:`/`SAU:` file + mốc; **take liền mạch dài** (1 clip chứa nhiều bước), **cảnh kết quả có mặt** (cho hook), bản trùng.
   - Ghi `products/<mã>/source.txt`: mọi file 1 dòng `file  phần  chọn|dự phòng|bỏ  mốc từng hành động + lý do` (check.mjs báo lỗi nếu thiếu file).
   - Cuối file: `# THIẾU: …` bước chưa trọn trong source (vd túi refill lấy ra nhưng không quay cảnh khui) hoặc `# THIẾU: không` – báo người dùng ở bước 9.
   - Đây là bộ quy tắc chung cho MỌI sản phẩm/source mới, không riêng sản phẩm mẫu.
3. **Chọn template**: `node scripts/check.mjs --templates`, chọn template dựng source khớp `useFor`; đọc `templates/<slug>.json` (parts + rules). Không khớp → báo người dùng, train template mới (`references/templates.md`). Sửa hay thêm template nào thì đăng ký lại vào Video Studio ngay (`pnpm motion template <json>` trong app) để lần sau dùng lại được.
4. **Lập kế hoạch cảnh (storyboard)** trước khi cắt – theo `rules.md` "Chọn cảnh như editor" + "Chuyển cảnh":
   - đi từng phần của template, mỗi phần chọn take tốt nhất từ `source.txt`;
   - **điểm vào = lúc hành động đang diễn ra** (nắp đang bật, bông đang chạm), cắt bỏ đoạn tay mò; **điểm ra** trước khi tay rút về;
   - 2 cảnh liền nhau cùng clip phải **nối đúng khung** (liền mạch); nhảy thời gian trong cùng góc = jump cut → cấm;
   - take dài (thoa) → giữ liền, tua `rate` 1.5–1.75x thay vì cắt khúc; tốc độ khác theo rules.md mục 6;
   - so sánh (người xem tự so): TRƯỚC = da **hoàn toàn chưa dùng** (đầu take thoa, trước khi bông chạm) → SAU = vùng đó **đã dùng xong** (cuối take/take kế cùng góc; mảng vừa dặm 1 lần không phải SAU) → `slider` (`sliderStop` để cùng vùng da ở 2 nửa) + `label`; khung nửa chưa/nửa rồi chỉ khi bên đã dùng xong và thấy khác rõ (`sideLabels`); không có mới chia đôi (`compare`) – xem `rules.md` "So sánh trước/sau";
   - chuyển cảnh: để trống cho khung dựng tự chọn (đồ vật/tay → soft 3 frame, mặt → mặt → cut; không dip); chỉ ghi khi cần `cut` nối liền cùng clip hoặc 2 take cùng khung, `blur` cạnh cảnh tĩnh hoặc lược thời gian cùng take, `slider` trước → sau;
   - **đủ quy trình trước, ngắn sau**: mọi hành động trong source.txt (kể cả xé/bóc màng bọc, mở nắp trong) có cảnh; chỉ bỏ tay mò, đứng yên, trùng; thường 18–24 cảnh, 35–60 s.
5. **Viết `cuts.txt` + `props.json` theo kế hoạch** (mẫu: `products/cushion-mistine-velvet-soft-lf110-hhl3/`):
   - `cuts.txt`: `file bắt-đầu độ-dài tên-xuất`; cảnh tua: độ-dài = `duration × rate`.
   - `props.json`: `template` (= `edit.slug`), `title` 2 dòng, `shots[]`: `file`, `duration`, `part`, `caption` (cảnh đầu không có), `rate` (nếu tua), `label` (TRƯỚC/SAU ở cảnh so sánh), `transition` (bỏ trống = tự chọn; cut/soft/blur/slider), `captionShots` (1 câu kéo qua n cảnh ngắn), `music: null`, `sfx: true`.
6. **Dựng**: `zsh scripts/build.sh <mã>` → kiểm (thiếu phần, trùng đoạn, jump cut, source.txt thiếu file, cảnh dài hơn đoạn cắt, tua > 2x → dừng) → `work/<mã>/out/<mã>.mp4` + `<mã>_cover.png`.
7. **QA** (bắt buộc trước khi up) – giao cho 1 agent QA độc lập (không phải người dựng): xuất khung đầu + giữa mỗi cảnh **và** giữa mỗi chuyển cảnh, xem từng khung, đối chiếu props/source.txt/rules.md, trả PASS/FAIL + lỗi có mốc giây. FAIL → sửa kế hoạch, dựng lại, QA lại tới khi PASS:
   - hook: khung đầu đã đáng xem (mặt/kết quả), tiêu đề đọc được;
   - không cảnh nào mở bằng tay mò/khung trống; không 2 lớp tay chồng nhau; không jump cut;
   - đủ mọi bước trong `source.txt`; so sánh rõ ràng, cùng ánh sáng;
   - phụ đề khớp hình, đúng màu/tên IN HOA, nằm trong vùng an toàn (không ở 35% dưới);
   - màu đồng đều giữa các cảnh; kết thúc mềm.
   Chưa đạt → sửa kế hoạch (bước 4), không vá lẻ.
8. **Up thành phẩm**: `node scripts/hub.mjs push <mã> work/<mã>/out/<mã>.mp4 work/<mã>/out/<mã>_cover.png` (hoặc bước 6 với `--push`). Hub tự chuyển "Đã edit".
9. **Báo người dùng**: các dòng `# THIẾU` (nếu có, đề nghị quay bổ sung), link `https://hoangpham.is-a.dev/video-editing-tools/#/p/<mã>`, **tên template**, cảnh theo từng phần và phụ đề, mở `work/<mã>/out/`.
10. **Lưu cách dựng**: `products/<mã>/` là dữ liệu của repo – commit và push khi người dùng yêu cầu commit.

Người dùng góp ý: sửa `cuts.txt`/`props.json`, chạy lại `build.sh <mã> --push`. Quy tắc chung mới → `references/rules.md`; quy tắc riêng một kiểu video → sửa `templates/<slug>.json` (không sửa DB/app).

## Video motion (không cần quay, kênh cá nhân)

Ý tưởng ở Personal Socials (link repo/tool) → video 9:16 giọng AI tiếng Việt + phụ đề từng từ + thẻ hiệu ứng. Chi tiết: [references/motion.md](references/motion.md).

1. `pnpm motion ideas` (trong app) chọn ý tưởng; đọc README/trang chính thức của tool.
2. Viết `products/<mã>/script.json` theo `templates/motion/<slug>.json` (mẫu: `products/markitdown-ai-tool-spotlight/`).
3. `node scripts/motion-build.mjs <mã>` (kiểm → số sao → giọng → nhạc → render → ảnh bìa + ảnh QA).
4. QA bằng agent độc lập tới PASS, rồi `node scripts/motion-build.mjs <mã> --reuse-voice --attach <ideaId>`.

## Review quần áo (người mẫu AI) – 1 template duy nhất

Đọc [references/clothing-review.md](references/clothing-review.md) (10 bước, cổng kiểm) trước khi làm. Template `templates/flow/clothing-review.json` (Video Studio: **Clothing Review**); `<mã>` = mã Hub (`hub.mjs create` trước). Prompt: `node scripts/review-prompt.mjs <mã>`; tải từ Flow về: `node scripts/review-take.mjs <mã> still|clip`; dựng: `node scripts/review-build.mjs <mã>`; QA PASS rồi lưu: `… --push`. Muốn đổi kiểu: sửa chính template này, không tạo biến thể.

## Không làm

- Không dựng video không có template, không dùng template Flow để dựng source quay thật (riêng `clothing-review` dựng từ clip AI, xem mục trên), không tự bịa template không có video mẫu gốc.
- Không ghi tên creator/nền tảng bên ngoài ở bất kỳ đâu (template, tiêu đề, ghi chú, commit).
- Không thêm nhạc, giọng đọc, emoji, sticker nếu không được yêu cầu.
- Không commit `work/`, video, clip cắt (đã gitignore).
- Không đổi trạng thái "Đã đăng" – việc của người đăng.
