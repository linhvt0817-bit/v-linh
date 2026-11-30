import { useEffect, useMemo, useState } from "react";
import {
  ArrowRight,
  Clock,
  FlaskConical,
  Plus,
  Search,
  Trash2,
  X,
} from "lucide-react";
import { AnalysisResultPanel } from "./components/AnalysisResultPanel";
import { SeverityClassificationGuide } from "./components/SeverityClassificationGuide";
import { TopBar } from "./components/TopBar";
import {
  CLINICAL_CASE_PRESETS,
  PATIENT_CONTEXT_OPTIONS,
} from "./data/clinicalPresets";
import type {
  AnalysisHistoryItem,
  ClinicalCasePreset,
  InteractionAnalysisResult,
} from "./types/pharmacy";

const HISTORY_STORAGE_KEY = "duoc_lam_sang_history_v1";

function parseDrugTokens(raw: string): string[] {
  return raw
    .split(/[\n,;]+/)
    .map((item) => item.trim())
    .filter((item) => item.length > 0);
}

export default function App() {
  const [drugsText, setDrugsText] = useState<string>(
    "Warfarin 5mg\nAspirin 81mg\nOmeprazole 20mg",
  );
  const [quickDrugInput, setQuickDrugInput] = useState<string>("");
  const [selectedContext, setSelectedContext] = useState<string[]>([
    "Người cao tuổi (≥ 65 tuổi)",
  ]);
  const [result, setResult] = useState<InteractionAnalysisResult | null>(null);
  const [isLoading, setIsLoading] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);
  const [history, setHistory] = useState<AnalysisHistoryItem[]>(() => {
    try {
      const saved = localStorage.getItem(HISTORY_STORAGE_KEY);
      if (!saved) return [];
      const parsed = JSON.parse(saved);
      return Array.isArray(parsed) ? parsed : [];
    } catch {
      return [];
    }
  });

  useEffect(() => {
    try {
      localStorage.setItem(HISTORY_STORAGE_KEY, JSON.stringify(history));
    } catch {
      // Ignore storage quota errors
    }
  }, [history]);

  const parsedDrugs = useMemo(() => parseDrugTokens(drugsText), [drugsText]);

  const toggleContextOption = (option: string) => {
    setSelectedContext((prev) =>
      prev.includes(option) ? prev.filter((item) => item !== option) : [...prev, option],
    );
  };

  const handleAddSingleDrug = () => {
    const trimmed = quickDrugInput.trim();
    if (!trimmed) return;
    setDrugsText((prev) => {
      const existing = prev.trim();
      return existing ? `${existing}\n${trimmed}` : trimmed;
    });
    setQuickDrugInput("");
  };

  const handleRemoveToken = (indexToRemove: number) => {
    const remaining = parsedDrugs.filter((_, idx) => idx !== indexToRemove);
    setDrugsText(remaining.join("\n"));
  };

  const handleSelectPreset = (preset: ClinicalCasePreset) => {
    setDrugsText(preset.drugsText);
    setSelectedContext(preset.patientContext);
    setError(null);
  };

  const handleResetAll = () => {
    setDrugsText("");
    setQuickDrugInput("");
    setSelectedContext([]);
    setResult(null);
    setError(null);
  };

  const handleAnalyze = async () => {
    if (parsedDrugs.length < 2) {
      setError(
        "Vui lòng nhập ít nhất 2 loại thuốc (cách nhau bằng dấu phẩy hoặc xuống dòng) để kiểm tra tương tác.",
      );
      return;
    }

    setIsLoading(true);
    setError(null);

    try {
      const response = await fetch("/api/analyze-interactions", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          drugsText,
          patientContext: selectedContext,
        }),
      });

      const data = await response.json();
      if (!response.ok) {
        throw new Error(
          typeof data?.error === "string"
            ? data.error
            : "Đã xảy ra lỗi khi phân tích tương tác thuốc.",
        );
      }

      const typedResult = data as InteractionAnalysisResult;
      setResult(typedResult);

      const newEntry: AnalysisHistoryItem = {
        id: `${Date.now()}`,
        timestamp: new Date().toLocaleTimeString("vi-VN", {
          hour: "2-digit",
          minute: "2-digit",
        }),
        drugsText,
        patientContext: selectedContext,
        result: typedResult,
      };
      setHistory((prev) => [newEntry, ...prev].slice(0, 6));
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : "Không thể kết nối tới máy chủ phân tích. Vui lòng thử lại.",
      );
    } finally {
      setIsLoading(false);
    }
  };

  const handleRestoreHistory = (item: AnalysisHistoryItem) => {
    setDrugsText(item.drugsText);
    setSelectedContext(item.patientContext);
    setResult(item.result);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-slate-50 text-slate-900">
      <TopBar
        onResetAll={handleResetAll}
        hasActiveContent={Boolean(drugsText.trim() || result || error)}
      />

      <main className="mx-auto max-w-[1440px] px-4 py-6 sm:px-6 sm:py-8 lg:px-8">
        {/* Focused Page Intro */}
        <section id="tra-cuu" className="mb-6 border-b border-slate-200 pb-6">
          <div className="flex flex-col gap-4 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-3xl">
              <p className="text-xs font-semibold tracking-wide text-teal-700">
                Trợ lý học tập dành cho sinh viên Dược
              </p>
              <h1 className="mt-1.5 text-2xl font-bold tracking-tight text-slate-900 sm:text-3xl text-balance">
                Tra cứu &amp; Cảnh báo Tương tác Thuốc Lâm sàng
              </h1>
              <p className="mt-2 text-sm leading-relaxed text-slate-600 sm:text-base">
                Nhập danh sách thuốc bệnh nhân đang sử dụng để kiểm tra tương tác tiềm ẩn, phân loại mức độ nghiêm trọng và xem giải thích cơ chế dược lý ngắn gọn từ góc độ dược sĩ lâm sàng.
              </p>
            </div>

            <div className="shrink-0 rounded-lg border border-slate-200 bg-white px-4 py-3 text-sm">
              <div className="text-xs font-medium text-slate-500">Sinh viên thực hiện</div>
              <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-slate-900">
                <span className="font-semibold">Vũ Thùy Linh</span>
                <span aria-hidden="true" className="text-slate-300">·</span>
                <span className="text-slate-600">
                  MSSV:{" "}
                  <span className="font-mono font-semibold tabular-nums text-slate-900">
                    26250031
                  </span>
                </span>
              </div>
            </div>
          </div>
        </section>

        {/* Main 2-Column Clinical Workspace */}
        <div className="grid grid-cols-1 gap-6 lg:grid-cols-12 lg:items-start">
          {/* Left Column: Medication Input & Presets */}
          <div className="space-y-6 lg:col-span-5">
            <section
              aria-label="Nhập danh sách thuốc bệnh nhân đang dùng"
              className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div className="flex items-center justify-between gap-3">
                <label
                  htmlFor="drug-list-input"
                  className="text-base font-semibold text-slate-900"
                >
                  Danh sách thuốc bệnh nhân đang dùng
                </label>
                <span className="font-mono text-xs tabular-nums text-slate-500">
                  {parsedDrugs.length} thuốc
                </span>
              </div>

              <p className="mt-1 text-xs leading-relaxed text-slate-500">
                Nhập tên hoạt chất hoặc biệt dược, cách nhau bằng dấu phẩy hoặc mỗi thuốc một dòng. Nhấn{" "}
                <kbd className="rounded border border-slate-200 bg-slate-50 px-1 py-0.5 font-mono text-[11px] text-slate-700">
                  Ctrl + Enter
                </kbd>{" "}
                để phân tích nhanh.
              </p>

              <div className="mt-3">
                <textarea
                  id="drug-list-input"
                  rows={5}
                  value={drugsText}
                  onChange={(e) => setDrugsText(e.target.value)}
                  onKeyDown={(e) => {
                    if ((e.ctrlKey || e.metaKey) && e.key === "Enter") {
                      e.preventDefault();
                      handleAnalyze();
                    }
                  }}
                  placeholder="Ví dụ: Warfarin 5mg, Aspirin 81mg, Omeprazole 20mg..."
                  className="w-full rounded-lg border border-slate-300 bg-white px-3.5 py-2.5 text-sm leading-relaxed text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
              </div>

              {/* Quick single drug append */}
              <div className="mt-3 flex gap-2">
                <input
                  type="text"
                  value={quickDrugInput}
                  onChange={(e) => setQuickDrugInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === "Enter") {
                      e.preventDefault();
                      handleAddSingleDrug();
                    }
                  }}
                  aria-label="Thêm nhanh một thuốc vào danh sách"
                  placeholder="Thêm nhanh một thuốc (vd: Clarithromycin 500mg)"
                  className="min-w-0 flex-1 rounded-lg border border-slate-300 bg-slate-50 px-3 py-2 text-sm text-slate-900 placeholder:text-slate-400 focus:border-teal-700 focus:bg-white focus:outline-none focus:ring-2 focus:ring-teal-700/15"
                />
                <button
                  type="button"
                  onClick={handleAddSingleDrug}
                  disabled={!quickDrugInput.trim()}
                  className="inline-flex items-center gap-1 rounded-lg border border-slate-300 bg-white px-3 py-2 text-sm font-medium text-slate-700 hover:bg-slate-50 hover:text-slate-900 disabled:opacity-45 disabled:pointer-events-none transition-colors whitespace-nowrap shrink-0 cursor-pointer"
                >
                  <Plus className="h-4 w-4" aria-hidden="true" />
                  <span>Thêm</span>
                </button>
              </div>

              {/* Interactive parsed drugs list with delete buttons */}
              {parsedDrugs.length > 0 && (
                <div className="mt-4 border-t border-slate-100 pt-3.5">
                  <div className="mb-2 flex items-center justify-between">
                    <span className="text-xs font-medium text-slate-500">
                      Thuốc đã nhận diện trong ô nhập
                    </span>
                    <button
                      type="button"
                      onClick={() => setDrugsText("")}
                      className="inline-flex items-center gap-1 text-xs font-medium text-slate-500 hover:text-red-700 transition-colors cursor-pointer"
                    >
                      <Trash2 className="h-3 w-3" aria-hidden="true" />
                      <span>Xóa hết</span>
                    </button>
                  </div>
                  <div className="flex flex-wrap gap-1.5">
                    {parsedDrugs.map((drug, idx) => (
                      <button
                        key={`${drug}-${idx}`}
                        type="button"
                        onClick={() => handleRemoveToken(idx)}
                        title={`Xóa ${drug}`}
                        className="group inline-flex items-center gap-1.5 rounded-md border border-slate-200 bg-slate-50 px-2.5 py-1 text-xs font-medium text-slate-800 hover:border-red-200 hover:bg-red-50 hover:text-red-800 transition-colors cursor-pointer"
                      >
                        <span className="max-w-[180px] truncate">{drug}</span>
                        <X
                          className="h-3 w-3 text-slate-400 group-hover:text-red-700"
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                  </div>
                </div>
              )}

              {/* Optional Patient Context */}
              <div className="mt-4 border-t border-slate-100 pt-4">
                <div className="text-xs font-semibold text-slate-700">
                  Yếu tố nguy cơ lâm sàng đi kèm (tùy chọn)
                </div>
                <div className="mt-2 grid grid-cols-1 gap-1.5 sm:grid-cols-2">
                  {PATIENT_CONTEXT_OPTIONS.map((option) => {
                    const checked = selectedContext.includes(option);
                    return (
                      <label
                        key={option}
                        className={`flex cursor-pointer items-center gap-2 rounded-lg border px-2.5 py-2 text-xs transition-colors ${
                          checked
                            ? "border-teal-300 bg-teal-50/70 text-teal-950 font-medium"
                            : "border-slate-200 bg-white text-slate-700 hover:bg-slate-50"
                        }`}
                      >
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleContextOption(option)}
                          className="h-3.5 w-3.5 rounded border-slate-300 text-teal-700 focus:ring-teal-700"
                        />
                        <span className="leading-snug">{option}</span>
                      </label>
                    );
                  })}
                </div>
              </div>

              {/* Primary CTA Button: Phân tích */}
              <div className="mt-5">
                <button
                  type="button"
                  onClick={handleAnalyze}
                  disabled={isLoading || parsedDrugs.length === 0}
                  className="flex w-full items-center justify-center gap-2 rounded-lg bg-teal-700 px-5 py-3 text-sm font-semibold text-white hover:bg-teal-800 disabled:opacity-50 disabled:pointer-events-none transition-colors whitespace-nowrap cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-teal-700"
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isLoading ? "Đang phân tích tương tác..." : "Phân tích"}</span>
                </button>
              </div>
            </section>

            {/* Sample Clinical Cases for Students */}
            <section
              id="ca-lam-sang"
              aria-labelledby="clinical-presets-heading"
              className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
            >
              <div className="flex items-center gap-2">
                <FlaskConical className="h-4 w-4 text-teal-700" aria-hidden="true" />
                <h2 id="clinical-presets-heading" className="text-base font-semibold text-slate-900">
                  Ca lâm sàng mẫu để thực hành
                </h2>
              </div>
              <p className="mt-1 text-xs leading-relaxed text-slate-600">
                Chọn nhanh một đơn thuốc điển hình để quan sát cơ chế tương tác và cách xử trí của dược sĩ lâm sàng.
              </p>

              <div className="mt-3.5 divide-y divide-slate-100 border-t border-slate-100">
                {CLINICAL_CASE_PRESETS.map((preset) => (
                  <button
                    key={preset.id}
                    type="button"
                    onClick={() => handleSelectPreset(preset)}
                    className="group flex w-full items-start justify-between gap-3 py-3 text-left transition-colors hover:bg-slate-50/80 px-2 -mx-2 rounded-lg cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-xs text-slate-500">
                        <span>{preset.department}</span>
                        <span aria-hidden="true" className="mx-1.5">·</span>
                        <span className="font-mono tabular-nums">
                          {parseDrugTokens(preset.drugsText).length} thuốc
                        </span>
                      </div>
                      <div className="mt-0.5 text-sm font-semibold text-slate-900 group-hover:text-teal-800">
                        {preset.title}
                      </div>
                      <div className="mt-0.5 text-xs text-slate-600 line-clamp-1">
                        {preset.patientSummary}
                      </div>
                    </div>
                    <ArrowRight
                      className="mt-2 h-4 w-4 shrink-0 text-slate-400 group-hover:text-teal-700 transition-transform group-hover:translate-x-0.5"
                      aria-hidden="true"
                    />
                  </button>
                ))}
              </div>
            </section>

            {/* Recent Local History */}
            {history.length > 0 && (
              <section
                aria-label="Lịch sử tra cứu gần đây"
                className="rounded-xl border border-slate-200 bg-white p-5 sm:p-6"
              >
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2">
                    <Clock className="h-4 w-4 text-slate-500" aria-hidden="true" />
                    <h2 className="text-sm font-semibold text-slate-900">
                      Tra cứu gần đây
                    </h2>
                  </div>
                  <button
                    type="button"
                    onClick={() => setHistory([])}
                    className="text-xs font-medium text-slate-500 hover:text-slate-900 cursor-pointer"
                  >
                    Xóa lịch sử
                  </button>
                </div>

                <div className="mt-3 divide-y divide-slate-100 border-t border-slate-100">
                  {history.map((item) => {
                    const tokens = parseDrugTokens(item.drugsText);
                    return (
                      <button
                        key={item.id}
                        type="button"
                        onClick={() => handleRestoreHistory(item)}
                        className="flex w-full items-center justify-between gap-3 py-2.5 text-left hover:bg-slate-50 px-2 -mx-2 rounded-lg transition-colors cursor-pointer"
                      >
                        <div className="min-w-0">
                          <div className="truncate text-xs font-medium text-slate-800">
                            {tokens.join(" + ")}
                          </div>
                          <div className="mt-0.5 text-[11px] text-slate-500">
                            <span className="font-mono tabular-nums">{item.timestamp}</span>
                            <span aria-hidden="true" className="mx-1.5">·</span>
                            <span className="font-mono tabular-nums">
                              {item.result.interactions.length} tương tác
                            </span>
                          </div>
                        </div>
                        <ArrowRight className="h-3.5 w-3.5 shrink-0 text-slate-400" aria-hidden="true" />
                      </button>
                    );
                  })}
                </div>
              </section>
            )}
          </div>

          {/* Right Column: Clinical Pharmacist Result Panel */}
          <div className="lg:col-span-7">
            <AnalysisResultPanel
              result={result}
              isLoading={isLoading}
              error={error}
              onRetry={handleAnalyze}
            />
          </div>
        </div>

        {/* Severity Classification Guide Section */}
        <SeverityClassificationGuide />
      </main>
    </div>
  );
}
