export interface FertilizerFormData {
  soilType: string;
  nitrogen: string;
  phosphorus: string;
  potassium: string;
  phLevel?: string;
  crop?: string;
  cropType?: string;
  growthStage?: string;
}

export interface TeamMember {
  name: string;
  role?: string;
  title?: string;
  bio: string;
  image?: string;
  img?: string;
  photoUrl?: string;
}

export interface Solution {
  title: string;
  description?: string;
  desc?: string;
  features: string[];
  statLabel?: string;
  reverse?: boolean;
}

export interface ImpactStat {
  value: string;
  unit: string;
  label: string;
}

export interface DiseaseResult {
  diseaseName: string;
  severity: string;
  confidence: number;
  preventiveMeasures: string[];
  treatmentProducts: string[];
  treatmentPlan: string;
}

export interface ScanResult {
  id: string;
  createdAt: string;
  cropType: string;
  diseaseName: string;
  severity: string;
}

export interface SpeechRecognitionInstance {
  continuous: boolean;
  interimResults: boolean;
  lang: string;
  onresult: ((event: SpeechRecognitionEvent) => void) | null;
  onerror: ((event: Event) => void) | null;
  onend: (() => void) | null;
  start: () => void;
  stop: () => void;
  abort: () => void;
}

export type SpeechRecognitionConstructor = new () => SpeechRecognitionInstance;

declare global {
  interface Window {
    SpeechRecognition?: SpeechRecognitionConstructor;
    webkitSpeechRecognition?: SpeechRecognitionConstructor;
  }
}

export interface SpeechRecognitionEvent extends Event {
  resultIndex: number;
  results: {
    [index: number]: {
      [index: number]: {
        transcript: string;
      };
      isFinal: boolean;
    };
    length: number;
  };
}
