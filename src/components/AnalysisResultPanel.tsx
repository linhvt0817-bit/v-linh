import { useMemo, useState } from "react";
import {
  AlertTriangle,
  BookOpen,
  Check,
  CheckCircle2,
  ClipboardCheck,
  Copy,
  FileWarning,
  Info,
  Pill,
  ShieldAlert,
  Stethoscope,
} from "lucide-react";
import { DEFAULT_MEDICAL_DISCLAIMER } from "../data/clinicalPresets";
import type {
  DrugInteraction,
  InteractionAnalysisResult,
  SeverityLevel,
} from "../types/pharmacy";

interface AnalysisResultPanelProps {
  result: InteractionAnalysisResult | null;
  isLoading: boolean;
  error: string | null;
  onRetry: () => void;
}

type FilterOption = "Tất cả" | SeverityLevel;

const SEVERITY_ORDER: Record<SeverityLevel, number> = {
  "Nghiêm trọng": 0,
  "Trung bình": 1,
  "Nhẹ": 2,
};

function getSeverityMeta(severity: SeverityLevel) {
  switch (severity) {
    case "Nghiêm trọng":
      return {
        icon: ShieldAlert,
        badgeClass: "border-red-200 bg-red-50 text-red-800",
        cardBorderClass: "border-red-200/90",
        label: "Nghiêm trọng",
      };
    case "Trung bình":
      return {
        icon: AlertTriangle,
        badgeClass: "border-amber-200 bg-amber-50 text-amber-800",
        cardBorderClass: "border-amber-200/90",
        label: "Trung bình",
      };
    case "Nhẹ":
    default:
      return {
        icon: Info,
        badgeClass: "border-sky-200 bg-sky-50 text-sky-800",
        cardBorderClass: "border-sky-200/90",
        label: "Nhẹ",
      };
  }
}

export function AnalysisResultPanel({
  result,
  isLoading,
  error,
  onRetry,
}: AnalysisResultPanelProps) {
  const [severityFilter, setSeverityFilter] = useState<FilterOption>("Tất cả");
  const [copied, setCopied] = useState(false);

  const sortedInteractions = useMemo(() => {
    if (!result) return [];
    return [...result.interactions].sort(
      (a, b) => (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9),
    );
  }, [result]);

  const counts = useMemo(() => {
    const initial = {
      total: sortedInteractions.length,
      "Nghiêm trọng": 0,
      "Trung bình": 0,
      "Nhẹ": 0,
    };
    for (const item of sortedInteractions) {
      if (item.severity in initial) {
        initial[item.severity] += 1;
      }
    }
    return initial;
  }, [sortedInteractions]);

  const filteredInteractions = useMemo(() => {
    if (severityFilter === "Tất cả") return sortedInteractions;
    return sortedInteractions.filter((item) => item.severity === severityFilter);
  }, [sortedInteractions, severityFilter]);

  const handleCopyReport = async () => {
    if (!result) return;
    const disclaimerText = result.disclaimer?.trim() || DEFAULT_MEDICAL_DISCLAIMER;
    const lines = [
      "BÁO CÁO PHÂN TÍCH TƯƠNG TÁC THUỐC (DƯỢC LÂM SÀNG)",
      `Thuốc nhận diện: ${result.drugsIdentified
        .map((d) => `${d.activeIngredient} (${d.pharmacologicalClass})`)
        .join("; ")}`,
      `Đánh giá tổng quan: ${result.summary}`,
      "",
      sortedInteractions.length === 0
        ? "Không phát hiện tương tác thuốc đáng kể."
        : sortedInteractions
            .map(
              (ix: DrugInteraction, idx: number) =>
                `${idx + 1}. ${ix.drugA} × ${ix.drugB} [${ix.severity} · ${ix.interactionType}]\n   - Cơ chế: ${ix.mechanism}\n   - Hậu quả lâm sàng: ${ix.clinicalEffect}\n   - Xử trí: ${ix.management}\n   - Theo dõi: ${ix.monitoring}`,
            )
            .join("\n\n"),
      "",
      disclaimerText,
    ];

    try {
      await navigator.clipboard.writeText(lines.join("\n"));
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      setCopied(false);
    }
  };

  if (isLoading) {
    return (
      <div
        aria-live="polite"
        className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8"
      >
        <div className="flex items-center gap-3 border-b border-slate-100 pb-5">
          <div className="flex h-10 w-10 items-center justify-center rounded-lg border border-teal-200 bg-teal-50 text-teal-700">
            <Stethoscope className="h-5 w-5" aria-hidden="true" />
          </div>
          <div>
            <h2 className="text-base font-semibold text-slate-900">
              Dược sĩ lâm sàng đang phân tích phác đồ...
            </h2>
            <p className="text-sm text-slate-500">
              Đang đối chiếu hoạt chất, kiểm tra cặp tương tác dược động học &amp; dược lực học.
            </p>
          </div>
        </div>

        <div className="mt-6 space-y-4">
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
            {[0, 1, 2, 3].map((slot) => (
              <div
                key={slot}
                className="h-16 rounded-lg border border-slate-200 bg-slate-50 animate-pulse"
              />
            ))}
          </div>
          <div className="h-28 rounded-lg border border-slate-200 bg-slate-50 animate-pulse" />
          <div className="h-36 rounded-lg border border-slate-200 bg-slate-50 animate-pulse" />
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div
        role="alert"
        className="rounded-xl border border-red-200 bg-white p-6 sm:p-8"
      >
        <div className="flex items-start gap-3.5">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-lg border border-red-200 bg-red-50 text-red-700">
            <ShieldAlert className="h-5 w-5" aria-hidden="true" />
          </div>
          <div className="flex-1">
            <h2 className="text-base font-semibold text-slate-900">
              Không thể hoàn tất phân tích tương tác
            </h2>
            <p className="mt-1.5 text-sm leading-relaxed text-slate-700">{error}</p>
            <div className="mt-4">
              <button
                type="button"
                onClick={onRetry}
                className="inline-flex items-center gap-2 rounded-lg bg-teal-700 px-4 py-2 text-sm font-medium text-white hover:bg-teal-800 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
              >
                Thử phân tích lại
              </button>
            </div>
          </div>
        </div>

        <div className="mt-6 border-t border-slate-200 pt-4 text-xs leading-relaxed text-slate-600">
          {DEFAULT_MEDICAL_DISCLAIMER}
        </div>
      </div>
    );
  }

  if (!result) {
    return (
      <div className="rounded-xl border border-slate-200 bg-white p-6 sm:p-8">
        <div className="flex flex-col justify-between gap-6">
          <div>
            <div className="flex h-11 w-11 items-center justify-center rounded-lg border border-slate-200 bg-slate-50 text-teal-700">
              <Stethoscope className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="mt-4 text-xl font-semibold text-slate-900">
              Kết quả đánh giá từ Dược sĩ lâm sàng
            </h2>
            <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-600">
              Nhập danh sách thuốc bệnh nhân đang sử dụng ở khung bên trái hoặc chọn một ca lâm sàng mẫu, sau đó nhấn{" "}
              <span className="font-semibold text-slate-900">Phân tích</span> để kiểm tra các tương tác thuốc tiềm ẩn.
            </p>
          </div>

          <div className="grid grid-cols-1 gap-4 border-t border-slate-200 pt-6 sm:grid-cols-3">
            <div>
              <p className="text-sm font-semibold text-slate-900">1. Chuẩn hóa hoạt chất</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Nhận diện tên gốc (INN) và nhóm dược lý từ biệt dược hoặc tên hoạt chất bạn nhập.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">2. Phân tầng mức độ</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Xếp loại rõ ràng theo 3 mức: Nhẹ, Trung bình và Nghiêm trọng để ưu tiên xử trí.
              </p>
            </div>
            <div>
              <p className="text-sm font-semibold text-slate-900">3. Cơ chế &amp; Theo dõi</p>
              <p className="mt-1 text-sm leading-relaxed text-slate-600">
                Giải thích cơ chế dược động học/dược lực học ngắn gọn kèm chỉ số cận lâm sàng cần theo dõi.
              </p>
            </div>
          </div>

          <div
            id="mien-tru-y-khoa"
            className="rounded-lg border border-amber-200 bg-amber-50/70 p-4"
          >
            <div className="flex items-start gap-2.5">
              <FileWarning className="mt-0.5 h-4 w-4 shrink-0 text-amber-800" aria-hidden="true" />
              <p className="text-xs leading-relaxed text-slate-700">
                {DEFAULT_MEDICAL_DISCLAIMER}
              </p>
            </div>
          </div>
        </div>
      </div>
    );
  }

  const disclaimerText = result.disclaimer?.trim() || DEFAULT_MEDICAL_DISCLAIMER;

  return (
    <div className="space-y-5">
      {/* Summary & KPI Header */}
      <section
        aria-label="Tổng quan kết quả phân tích"
        className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
      >
        <div className="flex flex-wrap items-start justify-between gap-4 border-b border-slate-100 pb-4">
          <div>
            <h2 className="text-lg font-semibold text-slate-900">
              Báo cáo tương tác thuốc lâm sàng
            </h2>
            <p className="mt-1 text-sm text-slate-500">
              Phân tích đóng vai trò Dược sĩ lâm sàng · Hỗ trợ học tập cho sinh viên Dược
            </p>
          </div>

          <button
            type="button"
            onClick={handleCopyReport}
            className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 bg-white px-3 py-1.5 text-xs font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 transition-colors whitespace-nowrap shrink-0 cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
          >
            {copied ? (
              <>
                <Check className="h-3.5 w-3.5 text-teal-700" aria-hidden="true" />
                <span>Đã sao chép</span>
              </>
            ) : (
              <>
                <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                <span>Sao chép báo cáo</span>
              </>
            )}
          </button>
        </div>

        {/* Tabular Metrics Strip */}
        <div className="mt-4 grid grid-cols-2 gap-3 sm:grid-cols-5">
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="text-xs font-medium text-slate-500">Số thuốc</div>
            <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-slate-900">
              {result.drugsIdentified.length}
            </div>
          </div>
          <div className="rounded-lg border border-slate-200 bg-slate-50 px-3.5 py-2.5">
            <div className="text-xs font-medium text-slate-500">Cặp tương tác</div>
            <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-slate-900">
              {counts.total}
            </div>
          </div>
          <div className="rounded-lg border border-red-200 bg-red-50/70 px-3.5 py-2.5">
            <div className="text-xs font-medium text-red-800">Nghiêm trọng</div>
            <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-red-900">
              {counts["Nghiêm trọng"]}
            </div>
          </div>
          <div className="rounded-lg border border-amber-200 bg-amber-50/70 px-3.5 py-2.5">
            <div className="text-xs font-medium text-amber-800">Trung bình</div>
            <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-amber-900">
              {counts["Trung bình"]}
            </div>
          </div>
          <div className="col-span-2 sm:col-span-1 rounded-lg border border-sky-200 bg-sky-50/70 px-3.5 py-2.5">
            <div className="text-xs font-medium text-sky-800">Nhẹ</div>
            <div className="mt-0.5 font-mono text-xl font-semibold tabular-nums text-sky-900">
              {counts["Nhẹ"]}
            </div>
          </div>
        </div>

        {/* Clinical Summary */}
        <div className="mt-4 border-t border-slate-100 pt-4">
          <h3 className="text-xs font-semibold tracking-wide text-slate-500">
            Nhận định của dược sĩ lâm sàng
          </h3>
          <p className="mt-1.5 text-sm leading-relaxed text-slate-800">{result.summary}</p>
        </div>

        {/* Identified Drugs Table/List */}
        {result.drugsIdentified.length > 0 && (
          <div className="mt-4 border-t border-slate-100 pt-4">
            <h3 className="text-xs font-semibold tracking-wide text-slate-500">
              Hoạt chất &amp; nhóm dược lý nhận diện
            </h3>
            <div className="mt-2 divide-y divide-slate-100 rounded-lg border border-slate-200 bg-slate-50/50">
              {result.drugsIdentified.map((drug, idx) => (
                <div
                  key={`${drug.inputName}-${idx}`}
                  className="flex flex-col gap-0.5 px-3.5 py-2 text-sm sm:flex-row sm:items-center sm:justify-between"
                >
                  <div className="flex items-center gap-2 font-medium text-slate-900">
                    <Pill className="h-3.5 w-3.5 shrink-0 text-teal-700" aria-hidden="true" />
                    <span>{drug.activeIngredient}</span>
                    {drug.inputName.toLowerCase() !== drug.activeIngredient.toLowerCase() && (
                      <span className="text-xs font-normal text-slate-500">
                        (nhập: {drug.inputName})
                      </span>
                    )}
                  </div>
                  <div className="text-xs text-slate-600">{drug.pharmacologicalClass}</div>
                </div>
              ))}
            </div>
          </div>
        )}
      </section>

      {/* Interactions Section */}
      <section aria-label="Chi tiết các cặp tương tác thuốc" className="space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h3 className="text-base font-semibold text-slate-900">
            Chi tiết tương tác tiềm ẩn
          </h3>

          {sortedInteractions.length > 0 && (
            <div
              role="tablist"
              aria-label="Lọc theo mức độ nghiêm trọng"
              className="flex flex-wrap items-center gap-1 rounded-lg border border-slate-200 bg-slate-100 p-1"
            >
              {(["Tất cả", "Nghiêm trọng", "Trung bình", "Nhẹ"] as FilterOption[]).map(
                (tab) => {
                  const count = tab === "Tất cả" ? counts.total : counts[tab];
                  const isActive = severityFilter === tab;
                  return (
                    <button
                      key={tab}
                      type="button"
                      role="tab"
                      aria-selected={isActive}
                      onClick={() => setSeverityFilter(tab)}
                      className={`px-3 py-1 text-xs font-medium rounded-md transition-colors whitespace-nowrap shrink-0 cursor-pointer ${
                        isActive
                          ? "bg-white text-slate-900 shadow-xs"
                          : "text-slate-600 hover:text-slate-900"
                      }`}
                    >
                      <span>{tab}</span>
                      <span className="ml-1.5 font-mono tabular-nums text-slate-500">
                        {count}
                      </span>
                    </button>
                  );
                },
              )}
            </div>
          )}
        </div>

        {sortedInteractions.length === 0 ? (
          <div className="rounded-xl border border-emerald-200 bg-white p-6">
            <div className="flex items-start gap-3">
              <CheckCircle2
                className="mt-0.5 h-5 w-5 shrink-0 text-emerald-700"
                aria-hidden="true"
              />
              <div>
                <h4 className="text-sm font-semibold text-slate-900">
                  Không phát hiện tương tác thuốc có ý nghĩa lâm sàng
                </h4>
                <p className="mt-1 text-sm leading-relaxed text-slate-600">
                  Các thuốc trong danh sách hiện không ghi nhận cặp tương tác dược động học hoặc dược lực học đáng ngại. Vẫn cần kiểm tra liều dùng theo chức năng gan, thận và tiền sử dị ứng của người bệnh.
                </p>
              </div>
            </div>
          </div>
        ) : filteredInteractions.length === 0 ? (
          <div className="rounded-xl border border-slate-200 bg-white p-6 text-center text-sm text-slate-600">
            Không có cặp tương tác nào thuộc mức độ{" "}
            <span className="font-semibold text-slate-900">{severityFilter}</span> trong đơn thuốc này.
          </div>
        ) : (
          <div className="space-y-4">
            {filteredInteractions.map((ix, index) => {
              const meta = getSeverityMeta(ix.severity);
              const SeverityIcon = meta.icon;
              return (
                <article
                  key={`${ix.drugA}-${ix.drugB}-${index}`}
                  className={`rounded-xl border ${meta.cardBorderClass} bg-white p-5 sm:p-6`}
                >
                  <div className="flex flex-wrap items-start justify-between gap-3 border-b border-slate-100 pb-3.5">
                    <div>
                      <h4 className="text-base font-semibold text-slate-900">
                        {ix.drugA} <span className="text-slate-400">×</span> {ix.drugB}
                      </h4>
                      <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                        <span>{ix.interactionType}</span>
                        <span aria-hidden="true">·</span>
                        <span className="font-mono tabular-nums">
                          Cặp #{String(index + 1).padStart(2, "0")}
                        </span>
                      </div>
                    </div>

                    <span
                      className={`inline-flex items-center gap-1.5 rounded-md border px-2.5 py-1 text-xs font-semibold whitespace-nowrap shrink-0 ${meta.badgeClass}`}
                    >
                      <SeverityIcon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>{meta.label}</span>
                    </span>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 sm:grid-cols-2">
                    <div>
                      <div className="text-xs font-semibold text-slate-500">
                        Cơ chế tương tác
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-800">
                        {ix.mechanism}
                      </p>
                    </div>

                    <div>
                      <div className="text-xs font-semibold text-slate-500">
                        Hậu quả lâm sàng tiềm ẩn
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-800">
                        {ix.clinicalEffect}
                      </p>
                    </div>
                  </div>

                  <div className="mt-4 grid grid-cols-1 gap-4 border-t border-slate-100 pt-4 sm:grid-cols-2">
                    <div>
                      <div className="text-xs font-semibold text-teal-800">
                        Hướng dẫn xử trí lâm sàng
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-700">
                        {ix.management}
                      </p>
                    </div>

                    <div>
                      <div className="flex items-center gap-1.5 text-xs font-semibold text-slate-600">
                        <ClipboardCheck className="h-3.5 w-3.5 text-slate-500" aria-hidden="true" />
                        <span>Thông số cần theo dõi</span>
                      </div>
                      <p className="mt-1 text-sm leading-relaxed text-slate-700">
                        {ix.monitoring}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </section>

      {/* Study Notes for Pharmacy Students */}
      {result.studyNotes && result.studyNotes.length > 0 && (
        <section
          aria-label="Ghi chú ôn tập cho sinh viên Dược"
          className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
        >
          <div className="flex items-center gap-2 text-sm font-semibold text-slate-900">
            <BookOpen className="h-4 w-4 text-teal-700" aria-hidden="true" />
            <h3>Ghi chú học tập cho sinh viên Dược</h3>
          </div>
          <ul className="mt-3 space-y-2 text-sm leading-relaxed text-slate-700">
            {result.studyNotes.map((note, idx) => (
              <li key={idx} className="flex items-start gap-2.5">
                <span className="mt-0.5 font-mono text-xs font-semibold tabular-nums text-teal-700">
                  {String(idx + 1).padStart(2, "0")}.
                </span>
                <span>{note}</span>
              </li>
            ))}
          </ul>
        </section>
      )}

      {/* Mandatory Medical Disclaimer Footer at the End of Results */}
      <aside
        id="mien-tru-y-khoa"
        aria-label="Cảnh báo miễn trừ trách nhiệm y khoa"
        className="rounded-xl border border-amber-300 bg-amber-50 p-5"
      >
        <div className="flex items-start gap-3">
          <FileWarning className="mt-0.5 h-5 w-5 shrink-0 text-amber-800" aria-hidden="true" />
          <div>
            <h3 className="text-sm font-semibold text-amber-950">
              Cảnh báo miễn trừ trách nhiệm y khoa
            </h3>
            <p className="mt-1 text-xs leading-relaxed text-amber-900/90 sm:text-sm">
              {disclaimerText}
            </p>
          </div>
        </div>
      </aside>
    </div>
  );
}
