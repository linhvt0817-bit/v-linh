export type SeverityLevel = "Nghiêm trọng" | "Trung bình" | "Nhẹ";

export interface IdentifiedDrug {
  inputName: string;
  activeIngredient: string;
  pharmacologicalClass: string;
}

export interface DrugInteraction {
  drugA: string;
  drugB: string;
  severity: SeverityLevel;
  interactionType: string;
  mechanism: string;
  clinicalEffect: string;
  management: string;
  monitoring: string;
}

export interface InteractionAnalysisResult {
  drugsIdentified: IdentifiedDrug[];
  summary: string;
  interactions: DrugInteraction[];
  studyNotes: string[];
  disclaimer: string;
}

export interface ClinicalCasePreset {
  id: string;
  title: string;
  department: string;
  patientSummary: string;
  drugsText: string;
  patientContext: string[];
}

export interface AnalysisHistoryItem {
  id: string;
  timestamp: string;
  drugsText: string;
  patientContext: string[];
  result: InteractionAnalysisResult;
}
