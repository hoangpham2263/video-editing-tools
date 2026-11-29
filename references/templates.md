# Template dựng source

Template dựng source là **code của skill**: `templates/<slug>.json` (parts + rules), commit vào git – **không** lưu công thức trong DB hay thư mục `data/` của app (bị gitignore, có thể mất). Video Studio chỉ giữ template cùng tên (`mode: "edit"`, `edit.slug`, `edit.useFor`, `edit.skill` = đường dẫn file trong skill) để hiện trong thư viện.

Video Studio có 2 loại template, không bao giờ lẫn:

| Loại (`mode`) | Làm gì | Ai chạy |
|---|---|---|
| `flow` | AI tạo clip từ prompt từng cảnh (Flow) | app: Make video, product kit |
| `edit` | cắt từ video người dùng đã quay | skill này |
| `motion` | dựng từ kịch bản, không cần quay: giọng AI + phụ đề từng từ + thẻ hiệu ứng (`templates/motion/<slug>.json`) | skill này, [motion.md](motion.md) |

Skill dùng template `edit` và `motion`. `node scripts/check.mjs --templates` liệt kê cả 2 loại; `build.sh` dừng nếu props chọn template Flow.

## Công thức dựng (`templates/<slug>.json` trong skill)

```jsonc
{
  "slug": "women-apply-and-reveal-review",   // = "template" trong props.json
  "name": "Women Apply and Reveal Review",   // = tên template trong Video Studio
  "studioId": "<id template trong Video Studio>",
  "useFor": "khi nào chọn template này",
  "parts": [                                  // thứ tự phần, đúng như video mẫu gốc
    { "id": "hook", "title": "…", "shots": [1, 1], "pick": "chọn cảnh source nào", "caption": "phụ đề nói gì" }
  ],
  "rules": ["quy tắc riêng kiểu video này"]  // quy tắc chung ở references/rules.md
}
```

- `parts[0]` luôn là cảnh mở đầu (hook): đúng 1 cảnh, có tiêu đề, không phụ đề.
- `shots: [min, max]`: số cảnh ~3 giây. Ngoài khoảng chỉ là lưu ý; sai thứ tự hoặc phần không có trong template là lỗi.

## Quy chuẩn train 1 template (mọi template đi đúng các bước này)

1. **Video mẫu gốc thật** đưa vào Video Studio › Sources, vào collection theo kiểu video (tên hệ thống, không tên creator/nền tảng).
2. **Phân tích** (Analyse) → **Make our templates**: app tạo template, ghi lần train vào `trainings.jsonl`, dựng storyboard mẫu.
3. **Chọn loại**:
   - `flow`: giữ prompt từng cảnh, thêm Men/Women prompt.
   - `edit`: viết `templates/<slug>.json` trong skill từ video mẫu (xem từng giây, chia phần, ghi số cảnh + cách chọn cảnh + phụ đề); template Video Studio chỉ ghi `edit.slug` + `edit.useFor` + `edit.skill` (phần `scenes[]` của nó chỉ để hiện trong thư viện, không dùng khi dựng source).
   - `motion`: viết `templates/motion/<slug>.json` ([motion.md](motion.md)).
4. **Đăng ký vào Video Studio** (mọi template skill, mỗi lần sửa json): trong app `pnpm motion template ~/Workspace/video-editing-tools/templates/<slug>.json` (hoặc `templates/motion/<slug>.json`). Lệnh tạo/cập nhật template cùng tên, chỉ làm mới link công thức (giữ cảnh, mô tả, tag `verified`), ghi `studioId` vào file json.
   Template chỉ hiện trong thư viện khi có video mẫu: `pnpm motion sample <studioId> <referenceId|file.mp4>` (video mẫu gốc trong Sources; không còn video gốc thì dùng video thật đã dựng bằng template).
5. **Dựng 1 video thật** theo template (`flow`: Make video; `edit`, `motion`: skill này).
6. **Người dùng duyệt** video đó → gắn tag `verified` → template thành "Sẵn sàng".

Chưa qua bước 6 thì template vẫn "Đang phát triển" và không coi là chuẩn.

## Template Flow có dựng thêm bằng skill

`templates/flow/<slug>.json`: template mode `flow` (AI tạo clip trong Flow) kèm cách cắt theo beat bằng skill. Video Studio giữ cảnh + prompt; bản gốc của công thức là file này (`studioId`).

| Template | Dùng cho | Dựng |
|---|---|---|
| `angle-turn-try-on` | áo có 1 ảnh sản phẩm rõ: người mẫu AI mặc, 3 góc, cắt theo beat, thẻ giá cuối | `node scripts/angle-build.mjs <mã>` (`products/<mã>/angle.json`) |
