import { AlertTriangle, Info, ShieldAlert } from "lucide-react";

const SEVERITY_TIERS = [
  {
    level: "Nghiêm trọng",
    icon: ShieldAlert,
    surfaceClass: "bg-red-50 border-red-200 text-red-800",
    titleClass: "text-red-900",
    criteria: "Chống chỉ định hoặc nguy cơ độc tính cao",
    action: "Tránh phối hợp hoặc đề xuất hoạt chất thay thế an toàn hơn; nếu bắt buộc dùng phải có giám sát y tế chặt chẽ.",
  },
  {
    level: "Trung bình",
    icon: AlertTriangle,
    surfaceClass: "bg-amber-50 border-amber-200 text-amber-800",
    titleClass: "text-amber-900",
    criteria: "Ảnh hưởng đáng kể đến hiệu quả hoặc độ an toàn",
    action: "Theo dõi sát triệu chứng và xét nghiệm cận lâm sàng; cân nhắc hiệu chỉnh liều hoặc giãn cách giờ uống thuốc.",
  },
  {
    level: "Nhẹ",
    icon: Info,
    surfaceClass: "bg-sky-50 border-sky-200 text-sky-800",
    titleClass: "text-sky-900",
    criteria: "Ảnh hưởng lâm sàng tối thiểu hoặc không hằng định",
    action: "Thường không cần thay đổi phác đồ điều trị; hướng dẫn bệnh nhân theo dõi các biểu hiện bất thường nhẹ nếu có.",
  },
];

export function SeverityClassificationGuide() {
  return (
    <section
      id="thang-phan-loai"
      aria-labelledby="severity-guide-heading"
      className="mt-10 border-t border-slate-200 pt-8"
    >
      <div className="mb-5 flex flex-col gap-1 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h2 id="severity-guide-heading" className="text-lg font-semibold text-slate-900">
            Thang phân loại mức độ tương tác thuốc
          </h2>
          <p className="text-sm text-slate-600">
            Quy chuẩn đánh giá nguy cơ lâm sàng áp dụng trong phân tích đơn thuốc cho sinh viên Dược.
          </p>
        </div>
      </div>

      <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
        {SEVERITY_TIERS.map((tier) => {
          const Icon = tier.icon;
          return (
            <div
              key={tier.level}
              className="rounded-xl border border-slate-200 bg-white p-5"
            >
              <div className="mb-3 flex items-center gap-2.5">
                <span
                  className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold ${tier.surfaceClass}`}
                >
                  <Icon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{tier.level}</span>
                </span>
              </div>
              <p className={`text-sm font-semibold ${tier.titleClass}`}>{tier.criteria}</p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{tier.action}</p>
            </div>
          );
        })}
      </div>
    </section>
  );
}
