/** cut = cắt thẳng (nối liền cùng clip); soft = hoà rất ngắn 5 frame (mặc định giữa 2 clip); blur = nhoè 8 frame; dip = lắng qua nền kem 12 frame; slider = vạch trắng quét ngang 24 frame, cảnh sau lộ dần (trước → sau, cùng góc) */
export type TransitionKind = 'cut' | 'soft' | 'blur' | 'dip' | 'slider';

export type Shot = {
  /** Chuyển cảnh VÀO cảnh này (bỏ trống = tự chọn theo phần, xem timeline.ts) */
  transition?: TransitionKind;
  /** Clip trong public/, vd "clips/dep/01.mp4" (đã cắt sẵn, 1080x1920) */
  file: string;
  /** Độ dài cảnh (giây) */
  duration: number;
  /** Bắt đầu từ giây thứ mấy trong file (mặc định 0) */
  start?: number;
  /** Tốc độ phát (mặc định 1). 1.25–2 cho đoạn thoa dài liền mạch thay vì cắt khúc; tiếng gốc tự tắt khi khác 1. cuts.txt cắt dài = duration × rate */
  rate?: number;
  /** Âm lượng tiếng gốc 0..1 – mặc định 0 (tắt): bản giao chỉ có tiếng tự thêm. Chỉ đặt khi người dùng muốn giữ tiếng gốc cảnh đó */
  volume?: number;
  /** Phần của template mà cảnh thuộc về, vd "bia", "hop", "ket" (templates/<mã>/template.json › parts[].id) */
  part?: string;
  /** Nhãn nhỏ dạng viên thuốc trên cảnh, vd "TRƯỚC" / "SAU" (cảnh so sánh nối tiếp) */
  label?: string;
  /** Khung nửa chưa/nửa rồi (1 khung thấy cả 2 bên mặt): 2 nhãn [trái, phải] theo hình, vd ["ĐÃ DẶM", "CHƯA DẶM"] */
  sideLabels?: [string, string];
  /** Cảnh vào bằng slider: vạch dừng ở bao nhiêu bề ngang (0.3–0.7, mặc định 0.5) – chọn sao cho má/vùng da cần so nằm ở cả 2 nửa */
  sliderStop?: number;
  /** Phụ đề của cảnh (để trống ở cảnh đầu vì đã có tiêu đề) */
  caption?: string;
  /** Phụ đề này kéo qua bao nhiêu cảnh liền nhau (mặc định 1) – cho chuỗi cảnh hành động ngắn; các cảnh được kéo qua không có caption riêng. */
  captionShots?: number;
  /** Giọng đọc của cảnh trong public/, vd "voice/dep/02.mp3" */
  voice?: string;
  /**
   * Cảnh so sánh trước/sau: màn hình chia đôi, trái = trước, phải = sau, mỗi bên giữ nguyên tỉ lệ (cắt 540px quanh tâm x, không phóng to),
   * vạch trắng giữa, nhãn TRƯỚC / SAU. Nên lấy 2 bên từ cùng clip/ánh sáng, cùng góc mặt. `file` = clip "sau" (để kiểm tra).
   */
  compare?: {
    before: string;
    after: string;
    /** Giữ đứng hình bên "trước" tại giây này của clip before (mặc định chạy bình thường) */
    beforeFreeze?: number;
    /** Tâm cắt theo chiều ngang 0..1 của từng bên (mặc định 0.5) */
    beforeX?: number;
    afterX?: number;
    labels?: [string, string];
  };
};

export type ReviewProps = {
  /** Mã template, khớp templates/<mã>/template.json, vd "women-apply-and-reveal-review" */
  template?: string;
  /** 2 dòng tiêu đề ở cảnh đầu, vd ["Combo gội xả bưởi", "Nhà Hyamin"] */
  title: string[];
  /** Các cảnh theo thứ tự. Cảnh đầu là cảnh "bìa" có tiêu đề. */
  shots: Shot[];
  /** Nhạc nền trong public/, vd "music/nhac.mp3". Bỏ trống nếu gắn nhạc trên TikTok */
  music?: {file: string; volume?: number; start?: number} | null;
  /** Thêm 1 tiếng "ting" nhẹ lúc tiêu đề hiện */
  sfx?: boolean;
};
