# Option dựng mượt – nhẹ nhàng (research 2026-11-22, chưa áp dụng hết)

Chuẩn 30fps, 1080x1920. Đang dùng: cut, soft 3f, blur 8f, slider 36f (đã hiệu quả).

## Nên áp dụng tiếp (xếp hạng)

1. **Slider bám bông/tay**: vạch chạy theo mép bông/tay quét ngang (4–6 mốc `sliderKeys [[f,x]]`, cubic in-out); đoạn vào điểm dừng dùng ease-out `bezier(0.22,1,0.36,1)` để vạch giảm tốc êm (hiện in-out → hơi khựng). Cặp trước/sau phải cùng ánh sáng, khoảng cách, nét mặt.
2. **Push-in chậm 3–5%** cho cảnh tĩnh (chi tiết, kết quả, kết): 1.00→1.04 cả cảnh, `bezier(0.45,0,0.55,1)`, `transformOrigin` vào vùng chính; không trên so_sanh, không 2 cảnh liền cùng phóng, ≤4 cảnh/video. (Cần nới quy tắc "không phóng to" trong rules.md.)
3. **Speed ramp** cảnh thoa: 1x → 1.75x → 1x, đoạn chuyển 6–10f sine in-out, khoảnh khắc bông chạm da ở 1x; ≤1 ramp/cảnh, không trên mặt nhìn máy. Remotion: cộng dồn tốc độ để tính frame nguồn (docs "accelerated video").
4. **SFX đúng frame**: đỉnh tiếng trùng frame sự kiện (slider dừng, lộ kết quả) lệch ≤1f, ≤3 tiếng/video, volume ≤0.35.
5. **Hold 8–15f** ở khung SAU/kết quả, kèm push +1%; phụ đề vẫn đọc trọn ≥1s.

## Kỹ thuật nền

- **Cut on action / match cut**: cắt ở ~1/3 động tác; 2 góc cùng hành động lặp 2–3f. Rẻ nhất, chuyên nghiệp nhất.
- **J/L cut**: chỉ khi có giọng đọc/SFX (tiếng gốc tắt) – audio sớm 3–6f.
- Easing: chuyển cảnh in-out (cubic/sine); vật đi vào rồi dừng ease-out (quart/quint); spring damping 200 + overshootClamping; cấm back/elastic.
- Độ dài: soft 2–4f, blur 6–10f (≤16px), slider 30–40f dừng 15–20f, hold 8–15f.
- Ghosting: không hòa opacity >4f khi có mặt/tay – dùng cut hoặc clipPath. Flicker: mọi chuyển động từ `useCurrentFrame()`, không CSS animation, tránh mask-image.

## Không dùng cho style mộc này

Whip/zoom-through, light leak, flash, morph cut (hỏng khi có tay).
