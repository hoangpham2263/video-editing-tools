# Video Editing Tools

Skill Claude Code dựng video review sản phẩm TikTok Shop. Mỗi video theo 1 template dựng source – code của skill ở `templates/<slug>.json` (cùng tên trong Video Studio) ([references/templates.md](references/templates.md)). Khung chung: hook có tiêu đề giấy xé, phụ đề gõ chữ, cắt trên hành động với chuyển cảnh rất ngắn, không nhạc. Quy trình: xem hết source → kiểm kê → kế hoạch cảnh → dựng → QA độc lập.

```text
"có source mới"  → pull source → chọn template → dựng (build.sh kiểm theo template) → AI tự kiểm tra → tự up lên Hub
```

- Các bước của AI: [SKILL.md](SKILL.md)
- Template + quy chuẩn train: [references/templates.md](references/templates.md)
- Quy tắc dựng chung (đã thống nhất): [references/rules.md](references/rules.md)
- Hub, Drive, trạng thái, lệnh: [references/hub.md](references/hub.md)
- Web Video Editing Tools cho người quay up source / tải kết quả: https://hoangpham.is-a.dev/video-editing-tools/ (mã: `docs/`). File lưu ở Google Drive qua Worker `tools-hub-api`.

## Cài lần đầu

```bash
git clone git@github.com:hoangpham2263/video-editing-tools.git ~/Workspace/video-editing-tools
ln -s ~/Workspace/video-editing-tools ~/.claude/skills/video-editing-tools
cd ~/Workspace/video-editing-tools/remotion && npm install
```

Cần: Node 20+, ffmpeg, Python 3 (numpy, scipy nếu tạo nhạc; `pip install edge-tts` cho video motion).

## Cấu trúc

```text
products/<mã>/cuts.txt, props.json   cách dựng từng sản phẩm, props có "template" (commit)
scripts/check.mjs [<mã>|--all|--templates]  kiểm sản phẩm theo templates/<slug>.json
scripts/build.sh <mã> [--push]       cắt → render → ảnh bìa [→ up Hub]
products/<mã>/script.json            kịch bản video motion (không cần quay), theo templates/motion/<slug>.json
scripts/motion-build.mjs <mã>        giọng AI → nhạc → render Motion → ảnh bìa + ảnh QA [--attach <ideaId>] (references/motion.md)
scripts/cut.sh, scripts/hub.mjs      cắt clip / CLI Hub (không cần mật khẩu, không cần gh)
scripts/extras/                      giọng đọc, nhạc – chỉ khi được yêu cầu
remotion/                            khung dựng Remotion
docs/                                web Hub (GitHub Pages)
work/<mã>/source|out                 file tạm (gitignore)
```

## Lệnh Hub

```bash
H="node ~/Workspace/video-editing-tools/scripts/hub.mjs"
$H list
$H pull <slug>                 # source về work/<slug>/source
zsh scripts/build.sh <slug> --push   # dựng + up thành phẩm
$H status <slug> posted
```

Video gốc và kết quả không nằm trong repo; chúng ở Google Drive `Tools Hub/Video Editing Tools/` (tối đa 5 GB/file).
