# Quy tắc dựng (bắt buộc)

Quy tắc chung cho mọi template. Thứ tự phần và số cảnh của từng kiểu video nằm trong `edit.parts` của template dựng source trong Video Studio (xem `references/templates.md`). Đây là bản chuẩn, ưu tiên hơn `style-spec.md` (file đó là ghi chép phân tích mẫu ban đầu, có vài chi tiết đã bỏ như sticker mèo).

## Bố cục

- Tỉ lệ 1080x1920, 30fps, chuyển cảnh theo mục "Chuyển cảnh" (cut/soft/blur/slider), không hiệu ứng khác.
- Cảnh đầu là **hook** + tiêu đề 2 dòng (xem "Hook"). Luôn xuất kèm `cover.png` ở `coverFrame` (mặc định 66): frame trong hook, tiêu đề đã gõ xong, **mặt nhìn máy, mắt không bị tiêu đề che** – xem dải khung hook rồi chọn; take hook chỉ lấy đoạn mặt còn nhìn máy (xem từng 0.125 s; quay đi thì đổi take hoặc cắt ngắn, nhưng tiêu đề vẫn phải đọc trọn ≥ 0.5 s).
- Tiêu đề: dòng 1 là loại sản phẩm, dòng 2 là "Nhà <THƯƠNG HIỆU>". **Tên thương hiệu viết IN HOA.**
- Trình tự: theo `parts` của template đã chọn (thường: hook → sản phẩm → mở hàng → chi tiết → dùng thử → so sánh → kết quả → kết deal), cộng thêm `rules` riêng của template.
- **Đủ quy trình**: bước nào source có (mở hộp, món kèm, mở nắp, lột màng, lấy sản phẩm, thoa từng vùng…) thì video phải có, không bỏ đoạn cho ngắn. Thiếu bước nào trong source thì báo người dùng quay bổ sung.
- Sản phẩm là set/nguyên liệu (bánh, đồ ăn, mỹ phẩm…): **ưu tiên cảnh nguyên liệu thật** (mở hộp, các gói nguyên liệu, đổ/trộn) ngay sau bìa để tạo uy tín. Source không có thì báo người dùng và gợi ý quay bổ sung.

## Chọn cảnh như editor (bắt buộc, theo thứ tự)

1. **Xem hết source trước** – `source.txt` có mọi file, mốc giây từng hành động. Chưa xong kiểm kê thì chưa chọn cảnh.
2. **Đủ quy trình (ưu tiên hơn ngắn)** – MỌI hành động có trong source đều phải có cảnh, với mọi loại sản phẩm (ví dụ mỹ phẩm hộp: cầm hộp, mặt sau, mở hộp, lấy từng món, **xé/bóc màng bọc**, mở nắp, lấy dụng cụ, mở nắp trong, lột màng, lấy sản phẩm, thấy sản phẩm trên dụng cụ; son/kem: mở nắp, vặn/bóp, lộ màu, quẹt thử… – bước nào source có). Chỉ bỏ: tay mò/chỉnh trước động tác, đoạn đứng yên, bản trùng, khung nhoè. Không bỏ cả 1 hành động vì nó dài hay khó nối – dài thì tua theo mục 6, khó nối thì lược thời gian bằng `blur` (mục 5). Thoa/dùng thử: mỗi vùng có trong source là 1 cảnh (vd má, dưới mắt, trán/thái dương, mũi, quanh miệng/cằm, môi). Người dùng không cần video ngắn: độ dài = đủ quy trình. Kiểm kê source phải liệt kê từng hành động; storyboard đối chiếu từng dòng. Cuối `source.txt` ghi `# THIẾU: …` các bước source chưa trọn (món lấy ra nhưng chưa mở/chưa thấy bên trong, vùng da chưa thoa, chưa có trước/sau…) – báo người dùng quay bổ sung, không bịa phụ đề cho phần không thấy (check.mjs bắt buộc dòng này).
3. **Không lặp** – 2 cảnh liền nhau không được mở bằng cùng khung (vd vỏ đã mở nắp → bông vẫn nằm trong hộp): cảnh sau vào lúc tay đã chạm vật; hook và kết quả phải khác động tác (vd hook có ngón chạm má → kết quả mặt không ngón); không 2 cảnh chung đoạn clip; không 2 cảnh cùng vùng/cùng việc (vd 2 lần dặm trán từ 2 đoạn của cùng clip – người xem thấy như quay lại cảnh cũ); nhiều clip cùng 1 việc → lấy 1 bản tốt nhất (nét → đứng yên → sáng đúng màu → hành động ở điểm cắt → thấy mặt), còn lại dự phòng.
4. **Điểm vào/ra** – **không cắt giữa cử chỉ**: tay đang đưa lên chỉ/chạm/nhấc thì cảnh phải kéo tới khi cử chỉ xong và giữ ≥ 0.3 s (vd hook: ngón vào → chạm má → giữ rồi mới cắt), hoặc cắt hẳn trước khi tay ló vào. Vào **lúc hành động đang diễn ra** (nắp đang bật, sản phẩm đang nhấc lên, bông đang chạm da). Đoạn tay mò, chỉnh, dừng ở đầu clip (thường 0.3–1 s, có khi 5–7 s như lột màng) **bỏ hết**. Ra trước khi tay rút về (cắt trước khung bị nhoè do tay kéo ra). Đầu clip quay selfie thường có **khung đang chỉnh/lia** (0.3–1 s) – bỏ, kể cả cảnh TRƯỚC của cặp so sánh: phần TRƯỚC đứng riêng (trước khi slider chạy) phải đã ổn khung và có động tác chính (chỉ tay vào vùng da); khung cuối của TRƯỚC (đoạn nằm dưới slider) không được có tay/bông mới đi vào. Khung cuối của **mọi** cảnh (kể cả SAU, cảnh kết quả) cũng không có tay/bông đi vào lại – xem tới hết đoạn cắt, thấy tay ló vào thì kết thúc sớm hơn (ghi mốc "tay vào lại" trong source.txt).
   - **Mở hộp = cắt theo hành động (cut on action)**: cảnh hộp vào ≤ 0.6 s trước lúc nắp bật, ra ngay khi nắp vừa mở hẳn → cảnh kế vào lúc món đồ **đang** được nhấc ra; không giữ hộp đứng yên, không giữ hộp đã mở. Mỗi món trong hộp (sản phẩm chính, lõi refill, quà) phải có cảnh – thiếu là mất bước. 2 món cùng clip mà đoạn giữa đứng yên → lược bằng `blur` hoặc chen 1 take khác.
   - **Không khựng**: cảnh đồ vật/tay không có đoạn hình đứng yên ≥ 0.5 s (tay ấn giữ, cầm đứng, hộp đứng yên, vuốt nhẹ chưa nhấc) – vào ngay trước động tác, ra ngay khi động tác xong. `scripts/motion.mjs` (build.sh tự chạy sau khi cắt) liệt kê đoạn ít chuyển động ≥ 0.5 s để QA xem khung – chỉ là lưu ý, vì động tác nhỏ (bóc màng, ấn phấn) đo ra cũng thấp; QA quyết khựng thật hay không. Khựng = hình không có hành động; một hành động chậm (xé màng, lột màng, ấn phấn) KHÔNG phải khựng – giữ (tốc độ theo mục 6). Không cắt cụt hành động để né khựng; cảnh ra khi thấy **kết quả** của hành động (mặt bông đầy phấn, lõi đã lộ hết).
5. **Không jump cut** – 2 cảnh liền nhau cùng 1 clip chỉ được nối đúng khung (bỏ/thêm 1 cảnh xong phải xem lại 2 cảnh hai bên có cùng clip không) (liền mạch, dùng để đổi phụ đề). Muốn bỏ đoạn giữa → tua nhanh cả đoạn, chen cảnh của clip khác, hoặc – chỉ cảnh đồ vật/tay, 2 hành động khác nhau của cùng take (vd nhấc bông → mở nắp trong, ấn phấn → nhấc bông đầy phấn) – nối `blur` 8 frame để **lược thời gian** (hoà mờ = thời gian trôi, check.mjs cho phép); không dùng cho mặt. **2 take khác nhau nhưng cùng vật, cùng cỡ, cùng chỗ trong khung** (vd mặt trước hộp ở 2 take liền nhau) cũng là jump: cảnh sau phải vào lúc bố cục đã khác hẳn (vật mới chiếm khung), và nối bằng `cut` – hoà soft sẽ hiện 2 lớp chữ/logo chồng nhau.
6. **Take liền thay vì cắt khúc** – bước dài (thoa) giữ 1 take, tua `rate` (tiếng gốc tự tắt). Tốc độ theo loại hành động: hành động **lộ màu/kết cấu/kết quả** (lột màng lõi, lấy sản phẩm, quẹt màu) và so sánh giữ 1x; hành động đồ vật chậm và dài > 3 s (bóc màng bọc) tối đa 1.25x, ngắn hơn giữ 1x; thoa take dài > 3 s tua 1.5–1.75x (tối đa 2x), vùng ngắn < 2.5 s giữ 1x.
7. **Xem từng 0.25 s của đoạn đã chọn, tới tận khung cuối** (người quay hay lùi/đổi khung ở cuối take), không đoán theo ảnh 1 khung/giây: phụ đề phải nói đúng vùng/hành động có trong cả đoạn (vd đoạn tưởng là trán nhưng thật ra là má → mũi); không có "khoảng chết" > 0.7 s (tay rời mặt, đứng yên) – cắt bỏ hoặc tua lướt.
8. **Cùng ánh sáng đứng cạnh nhau** – cảnh khác ánh sáng (nền gỗ ấm vs tường sáng) không đặt liền cảnh khác tông; dùng nó cho hook hoặc đổi take.
9. **Nhịp** – số cảnh và độ dài do đủ quy trình quyết định (thường 18–24 cảnh, 35–60 s). Cảnh đồ vật 1.2–3.6 s theo độ dài động tác; thoa/so sánh ≤ 5 s.

## Cảnh mặt người (hook, kết quả, kết)

- Chọn take có **góc mặt đẹp nhất** (chính diện/hơi nghiêng, mắt nhìn máy, cười) cho hook và cảnh kết – 2 vị trí người xem nhớ nhất. Góc mặt từ dưới lên, mặt bị che, nheo mắt → không dùng dù có cầm sản phẩm.
- Kết quả + kết có thể là 1 take nối liền đúng khung (ngón chạm má → quay thẳng mặt cười) – đổi phụ đề giữa take, không giật.

## Hook (2 giây đầu)

- Khung đầu tiên phải đáng xem: **kết quả trên mặt người** (da đã dặm, ngón chạm má), kèm tiêu đề giấy xé. Flat lay sản phẩm để ngay sau (cảnh 2), không mở video bằng ảnh tĩnh.
- Tiêu đề ≤ 8–10 chữ: dòng 1 lợi ích/loại sản phẩm, dòng 2 "Nhà <THƯƠNG HIỆU>".
- Cảnh hook và cảnh kết quả phải là 2 take khác nhau.
- Tiêu đề gõ xong cả 2 dòng trong ~0.9 s, mép trên giấy xé ở ~15.5% (dưới vùng cấm 14%) – khung dựng tự làm; hook đủ dài để tiêu đề **đọc trọn ≥ 0.5 s** trước chuyển cảnh ra (thường 1.8–2.4 s, check.mjs kiểm).

## So sánh trước/sau (theo thứ tự ưu tiên)

Người xem tự so: TRƯỚC = da **hoàn toàn chưa dùng**, SAU = vùng đó **đã dùng xong hết** (không phải 1 mảng nhỏ vừa dặm). Điều kiện: cùng 1 vùng da, cùng góc/ánh sáng gần nhau, thấy khác rõ bằng mắt (đỏ, lỗ chân lông, bóng dầu → sáng, đều màu, che đỏ). QA đặt 2 khung cạnh nhau ở cỡ điện thoại: không thấy khác = FAIL, tìm cặp khác.

**Cách tìm cặp (bài học 2026-11-22, IMG_4523 0:01 ↔ 1:10–1:13 – người dùng chỉ ra, agent đã bỏ sót):** người quay thường **dàn sẵn** trước/sau trong 1 take dài: đầu take = mặt mộc + 1 động tác (ngón chỉ má/cằm), cuối take (sau khi thoa xong mọi vùng, thường 10–25 s cuối) = **lặp lại đúng động tác đó** trên da đã dùng xong. Kiểm kê phải xem hết đuôi take dài, ghi `TRƯỚC: file mốc` và `SAU: file mốc` trong source.txt; tìm theo "động tác lặp lại cùng góc" trước, rồi mới tới các cách khác. Không lấy mảng vừa dặm, nửa mặt, hay take khác góc khi cặp dàn sẵn tồn tại. Kiểm **cùng bên má** (tai, nốt ruồi, hướng mũi cùng phía): cuối take thường có cả cảnh khoe má bên kia – không ghép TRƯỚC má này với SAU má kia. Đặt 2 khung cạnh nhau (crop cùng vùng) trước khi chọn.

1. **CHƯA dùng → ĐÃ dùng xong cùng vùng**: TRƯỚC = đầu take thoa vùng đó, trước khi bông chạm (có thể có ngón chỉ); SAU = khung sau khi thoa xong (ưu tiên cuối **cùng take** với TRƯỚC, cùng động tác/góc; không có mới lấy take kế cùng góc). 2 cảnh `part: "so_sanh"`, nối `slider`, `label` "TRƯỚC" / "SAU". Cỡ mặt lệch (khác take) → phóng nhẹ bên nhỏ 1.03–1.1x (cột zoom cuts.txt). `sliderStop` đặt sao cho **cùng vùng da** nằm ở cả 2 nửa (xem khung giữa slider, không để 1 bên chỉ có mũi/tai).
2. **1 khung nửa chưa/nửa rồi** – chỉ dùng khi bên "đã" đã dùng xong cả vùng và người xem tự thấy khác ở cỡ điện thoại (`sideLabels`); bên "đã" chỉ có 1 mảng nhỏ hoặc còn bóng như bên chưa → không dùng.
3. Không có cả 2 → chia đôi `compare` (cùng clip, cùng góc, bên trước đứng hình, nhãn TRƯỚC/SAU).

- **Đặt mình vào người xem**: không làm vội – TRƯỚC đứng riêng ≥ 1 s trước khi vạch chạy, SAU đứng riêng ≥ 1 s sau khi vạch quét xong; phụ đề chỉ tả cái thấy được trên khung (crop từng bên ở cỡ điện thoại), không tả cái sản phẩm hứa.
- Mảng vừa dặm 1 lần (bông vừa rời) **không phải SAU** – chỉ là cảnh thoa.
- Đầu và cuối của 1 take dài thường nhìn gần như y hệt (lớp nền mỏng) – chỉ dùng khi QA thấy khác rõ.
- Không hoà (soft/blur) giữa trước và sau: mặt lệch nhẹ sẽ thành 2 lớp mắt.
- Không làm mịn, không lọc riêng bên "sau"; cùng ánh sáng, cùng màu.
- Cảnh SAU dừng trước khi tay/bông vào lại hoặc chớp/nháy mắt. Không đủ chỗ cho phụ đề → bỏ phụ đề SAU, nhãn TRƯỚC/SAU tự nói.

## Màu

- Mọi clip qua cùng 1 bộ chỉnh màu (`cut.sh`: sáng +0.03, tương phản 0.93, bão hoà 0.92, ám kem nhẹ) – không chỉnh riêng từng cảnh.
- Cảnh màu lõi/shade không đổi màu: màu phải đúng sản phẩm thật.

## Chuyển cảnh (style riêng: mộc, mềm, ít hiệu ứng)

Như editor chuyên nghiệp: **cắt đúng lúc hành động** (cut on action), nối bằng hoà rất ngắn 3 frame cho mượt (5 frame đã thấy 2 lớp chữ/tay), hiệu ứng chỉ ở chỗ đổi chủ thể, và rất ngắn. Hoà dài giữa 2 cảnh có tay sẽ thấy 2 lớp tay chồng nhau – cấm.

Khung dựng **tự chọn** theo bảng dưới (`remotion/src/timeline.ts`); props chỉ ghi `transition` khi cần `cut` nối liền cùng clip hoặc 2 take cùng khung, `blur` cạnh cảnh tĩnh hoặc lược thời gian cùng take, `slider` trước → sau.

| Kiểu | Dài | Dùng khi |
|---|---|---|
| `cut` | 0 | nối 2 đoạn liền khung của cùng clip; và **mặt → mặt** (2 cảnh mặt người khác cỡ/góc: hoà dù ngắn cũng hiện 2 đôi mắt) – cắt đúng lúc tay đang chuyển động |
| `soft` | 3 frame | **mặc định giữa 2 clip khác nhau** khi là cảnh đồ vật/tay: vẫn cắt trên hành động nhưng không khựng |
| `blur` | 8 frame | 1 trong 2 cảnh là cảnh tĩnh không có tay (hook → flat lay); hoặc **lược thời gian** giữa 2 hành động của cùng take đồ vật/tay (cảnh sau vào khi bố cục đã khác) |
| `slider` | 36 frame | trước → sau: vạch trắng đi tới `sliderStop` (0.3–0.7 bề ngang, chọn bằng cách xem khung TRƯỚC và SAU: má/vùng da cần so phải nằm ở **cả 2 nửa**, không để 1 bên chỉ có tai/tóc), **dừng ~0.6 s** cho 2 nửa đứng cạnh nhau (mỗi nửa có nhãn riêng: trái SAU, phải TRƯỚC), rồi quét hết. Không chồng 2 lớp như hoà. Cặp theo mục "So sánh trước/sau" (cùng vùng da, cùng khung, thấy khác rõ) + `label` TRƯỚC/SAU |

- **Không dùng dip/lắng qua nền kem giữa các cảnh** (2 lần QA: trông như chớp sáng giữa 2 cảnh tối). Kết video chỉ mờ dần ở 0.5 s cuối.
- Phụ đề tự tắt trước khi chuyển cảnh bắt đầu (không đè chữ lên cảnh sau), nên phụ đề phải **gõ xong (≤ 0.9 s) + đọc trọn câu ≥ 1 s** trong phần cảnh còn lại (check.mjs tính). Cảnh TRƯỚC đứng trước slider không cần phụ đề – nhãn đã nói.
- Tiếng gốc (nếu bật bằng `volume`) tự hoà theo chuyển cảnh; cảnh tua nhanh luôn tắt tiếng gốc; 0.5 s cuối phủ nền kem.
- KHÔNG dùng: lau/trượt/xoay/lật, zoom, lắc, flash, glitch, chữ nhảy, khung viền.

## Phụ đề

- Mỗi câu ngắn (≤ 8 chữ khi hiện ~2 s, ≤ 12 chữ khi hiện ≥ 3 s), câu đầy đủ đọc được ≥ 1 s – check.mjs tính theo thời gian hiện; cảnh sau slider: phụ đề gõ ngay khi vạch dừng, nằm trên lớp cắt (vạch không che chữ).
- Chuỗi cảnh hành động ngắn (< 2 s) liền nhau: 1 câu kéo qua nhiều cảnh bằng `captionShots: n` ở cảnh đầu (các cảnh sau không có caption riêng), chữ đứng yên khi hình đổi; chỉ kéo qua cảnh cùng loại (đồ vật → đồ vật), không qua slider; câu phải đúng với hình của **mọi** cảnh trong khoảng (vd bông + nắp trong → "Bông mút có quai, nắp trong giữ ẩm"), không để câu của cảnh trước chạy trên cảnh khác nội dung.
- Vùng an toàn TikTok/Reels: không đặt chữ ở 14% trên cùng, 35% dưới cùng, 6% hai bên (cột icon bên phải ≥ 12%).

## Khung hình

- Giữ nguyên khung như lúc quay, **không phóng to, không cắt gần**. Ngoại lệ duy nhất: khớp cỡ mặt trong cặp so sánh (≤ 1.1x, source 4K).
- Video dọc 9:16: để tràn khung như gốc.
- Video ngang: nền mờ phía trên và dưới, ở giữa 2 bản giống nhau đặt cạnh nhau (trái 50%, phải 50%), mỗi bản cắt đều 2 bên (`scripts/cut.sh` tự làm).

## Cảnh có người

- Nếu source có cảnh người thật review (cầm, mang, dùng thử) thì chọn **1–2 cảnh** đưa vào cho có cảm giác thật, trừ khi template quy định khác (vd Women Apply and Reveal Review có 3 phần người thật). Không lạm dụng, không bỏ hẳn.
- Ưu tiên cảnh lộ mặt nếu có và hợp lý.
- Người dùng chỉ định cảnh nào thì dùng đúng cảnh đó.

## Chữ

- Tiêu đề: chữ hồng `#e8478c` trên mảnh giấy kem mép xé, gõ từng ký tự (~32 ký tự/giây, xong 2 dòng trong ~0.9 s), kèm 1 hoa + 1 tim nhỏ.
- Phụ đề: chữ có chân vàng nhạt viền nâu, gõ từng ký tự, 2 sao hồng nhỏ hai bên, xuống dòng cân đối.
- KHÔNG thêm icon/emoji/sticker kiểu mèo meme, tay chỉ. Chỉ có hoa/tim/sao nhỏ như trên.

## Nội dung phụ đề

- Mỗi cảnh 1 câu, đúng với hình đang hiện.
- **Kiểm tra đúng màu, chất liệu, tên thương hiệu** bằng cách nhìn khung hình gốc, không đoán.
- Giọng thân thiện nhưng **tiết chế**:
  - Cả video chỉ 2–3 câu kiểu dễ thương (có nha, nè, á, luôn, xỉu, mấy bà...), các câu còn lại nói bình thường, nêu đặc điểm thật.
  - Từ khen (dễ thương, cưng, xinh, dịu mắt...) tối đa 1 lần.
  - "mấy bà" tối đa 1–2 lần, không lặp cùng từ đệm ở 2 câu liền nhau.
- Câu kết thường là: "Đang có deal, mấy bà hốt lẹ nha".

Ví dụ đã được duyệt (dép sục):

```
Hàng về được gói trong túi kỹ càng
Dép màu xanh pastel, quai phối hồng
Quai có gắn ngôi sao nhỏ, cưng xỉu nha
Kèm thêm một bộ charm để trang trí
Charm gắn thẳng vô lỗ dép, rất dễ
Gắn đủ charm là có thể lên đồ
Mang thử lên chân nè, nhìn hợp ghê
Đang có deal, mấy bà hốt lẹ nha
```

## Âm thanh

- Bản giao chính: **tắt hết tiếng gốc** (mặc định `volume` 0), chỉ giữ tiếng tự thêm: 1 tiếng "ting" nhẹ lúc tiêu đề hiện (+ nhạc/giọng đọc nếu được yêu cầu). Người dùng tự ghép nhạc trend trên TikTok/CapCut. Muốn giữ tiếng gốc 1 cảnh thì đặt `volume` cho cảnh đó.
- Không lạm dụng hiệu ứng âm thanh (không tách tiếng từng chữ).
- Bản có nhạc hoặc giọng đọc (Adam/ElevenLabs, edge-tts) chỉ làm khi được yêu cầu.
