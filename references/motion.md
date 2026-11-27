# Video motion (dựng từ kịch bản)

Không cần quay: mọi thứ trên màn hình là thẻ chữ/hiệu ứng (Remotion composition `Motion`, `remotion/src/motion/`), giọng đọc Edge TTS tiếng Việt có mốc từng từ, phụ đề sáng theo từ đang nói. Dùng cho kênh cá nhân (TikTok, Reels, Shorts), đầu vào là 1 ý tưởng ở Personal Socials của app.

## Template

`templates/motion/<slug>.json`: `parts` (thứ tự + số cảnh mỗi loại), `rules`, `voice`, `accent`, `seconds`, `scenes`. Video Studio chỉ giữ link (mode `motion`, `edit.slug`, `edit.skill`) – đăng ký/cập nhật bằng `pnpm motion template <file>` trong app. Template mới ở trạng thái "Đang phát triển" cho tới khi người dùng xem video thật và duyệt (tag `verified`).

| Template | Dùng cho |
|---|---|
| `ai-tool-spotlight` | giới thiệu 1 tool / repo AI, 28–55 s, 5–8 cảnh |

## Loại cảnh (`kind`)

| kind | trường bắt buộc |
|---|---|
| `hook` | `title`, (`big` + `strike` khi có "cách cũ") |
| `repo` | `owner`, `repo`, `stars` (build tự lấy lại từ GitHub), `chips` ≤ 3 |
| `grid` | `title`, `items[{title, sub}]` |
| `list` | `title`, `items[{title, sub}]` |
| `terminal` | `title`, `lines[{type: cmd|out, text}]`, `stats` |
| `compare` | `title`, `before{label, lines}`, `after{label, lines}`, `note` |
| `cta` | `title`, `items[{label, code}]`, `button` |

Mọi cảnh: `label` (thanh trên), `spoken` (câu đọc: số viết bằng chữ, không có chữ số), `display` (phụ đề nếu khác `spoken`, được dùng ký hiệu), `accent` (≤ 3 từ nhấn).

## Lệnh

```bash
node scripts/motion-build.mjs --templates            # liệt kê template motion
node scripts/motion-build.mjs <mã> --check           # chỉ kiểm kịch bản
node scripts/motion-build.mjs <mã>                   # dựng: work/<mã>/out/<mã>.mp4, _cover.png, _qa.png, props.json
node scripts/motion-build.mjs <mã> --reuse-voice     # dựng lại, giữ giọng nếu câu không đổi
node scripts/motion-build.mjs <mã> --reuse-voice --attach <ideaId>   # gắn video + kịch bản vào ý tưởng (pnpm motion attach)
```

Độ dài cảnh = lúc đọc xong từ cuối + 0,35 s (cta + 1,4 s), tối thiểu 2,6 s. Phụ đề: cụm ≤ 4 từ, ngắt ở dấu câu khi cụm đã ≥ 3 từ.

## QA (agent độc lập, tới PASS)

- Mọi thông tin khớp README/trang chính thức hôm dựng (số sao, lệnh, giấy phép, tính năng); không bịa app/hãng không có trong nguồn.
- Khung đầu/giữa/cuối mỗi cảnh và mỗi chuyển cảnh: không tràn, không đè, phụ đề trong vùng an toàn.
- Phụ đề đúng chữ, có dấu câu, khớp giọng (≤ 0,25 s); không cụm 1 từ lẻ.
- Giọng to hơn nhạc ≥ 10 dB, không vỡ tiếng, không khoảng lặng dài.
