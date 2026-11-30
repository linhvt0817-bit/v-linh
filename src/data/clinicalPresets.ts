import type { ClinicalCasePreset } from "../types/pharmacy";

export const PATIENT_CONTEXT_OPTIONS = [
  "Người cao tuổi (≥ 65 tuổi)",
  "Suy giảm chức năng thận",
  "Suy giảm chức năng gan",
  "Nguy cơ xuất huyết tiêu hóa",
  "Phụ nữ có thai / cho con bú",
];

export const CLINICAL_CASE_PRESETS: ClinicalCasePreset[] = [
  {
    id: "cardio-anticoag",
    title: "Rung nhĩ & Bệnh mạch vành",
    department: "Tim mạch",
    patientSummary: "Nam 71 tuổi, đang duy trì chống đông và dự phòng huyết khối.",
    drugsText: "Warfarin 5mg\nAspirin 81mg\nAmiodarone 200mg\nOmeprazole 20mg",
    patientContext: ["Người cao tuổi (≥ 65 tuổi)", "Nguy cơ xuất huyết tiêu hóa"],
  },
  {
    id: "antibiotic-statin",
    title: "Nhiễm khuẩn hô hấp trên nền rối loạn lipid máu",
    department: "Nội tổng hợp",
    patientSummary: "Nữ 58 tuổi đang điều trị hạ mỡ máu và tăng huyết áp.",
    drugsText: "Clarithromycin 500mg, Simvastatin 40mg, Amlodipine 5mg",
    patientContext: [],
  },
  {
    id: "cns-serotonin",
    title: "Trầm cảm & Đau sau phẫu thuật",
    department: "Thần kinh",
    patientSummary: "Bệnh nhân 45 tuổi dùng thuốc giảm đau phối hợp thuốc chống trầm cảm.",
    drugsText: "Sertraline 50mg, Tramadol 50mg, Diazepam 5mg",
    patientContext: [],
  },
  {
    id: "renal-triple-whammy",
    title: "Tăng huyết áp, Suy tim & Đau khớp",
    department: "Cơ xương khớp",
    patientSummary: "Nữ 67 tuổi tự mua thêm thuốc giảm đau chống viêm.",
    drugsText: "Enalapril 10mg\nFurosemide 40mg\nIbuprofen 400mg\nMetformin 850mg",
    patientContext: ["Người cao tuổi (≥ 65 tuổi)", "Suy giảm chức năng thận"],
  },
];

export const DEFAULT_MEDICAL_DISCLAIMER =
  "Cảnh báo miễn trừ trách nhiệm y khoa: Kết quả phân tích này được tạo bởi hệ thống AI hỗ trợ học tập dành cho sinh viên Dược, chỉ mang tính chất tham khảo chuyên môn và giáo dục. Thông tin không thay thế cho chẩn đoán y khoa, quyết định kê đơn hoặc tư vấn trực tiếp của bác sĩ và dược sĩ lâm sàng có chứng chỉ hành nghề. Luôn đối chiếu với Dược thư Quốc gia Việt Nam, tờ hướng dẫn sử dụng thuốc chính thức và tình trạng lâm sàng cụ thể của người bệnh trước khi áp dụng.";
