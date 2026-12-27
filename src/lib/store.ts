// ====== Types ======

export interface SymptomEntry {
  id: string;
  bodyPart: string;       // body part id or ''
  bodyPartLabel: string;  // display label
  description: string;    // symptom description for this part
  startTime: string;      // when it started
  isOngoing: string;      // is it still ongoing
}

export interface VisitCard {
  id: string;
  createdAt: string;      // ISO date
  updatedAt: string;      // ISO date
  title: string;          // user-editable title, e.g. "2024-01-15 头痛就诊"
  symptoms: SymptomEntry[];
  medication: string;
  allergies: string;
  medicalHistory: string;
  notes: string;          // free-form notes
}

export interface PatientTemplate {
  id: string;
  name: string;           // e.g. "我的基本信息"
  allergies: string;
  medicalHistory: string;
  medication: string;
  notes: string;
}

export interface HistoryRecord {
  id: string;
  card: VisitCard;
  savedAt: string;
}

// ====== Storage Keys ======
const HISTORY_KEY = 'visit-card-history';
const TEMPLATE_KEY = 'patient-templates';

// ====== History ======
export function getHistory(): HistoryRecord[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(HISTORY_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveToHistory(card: VisitCard): void {
  const history = getHistory();
  const existing = history.findIndex(h => h.card.id === card.id);
  const record: HistoryRecord = { id: card.id, card, savedAt: new Date().toISOString() };
  if (existing >= 0) {
    history[existing] = record;
  } else {
    history.unshift(record);
  }
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

export function deleteFromHistory(id: string): void {
  const history = getHistory().filter(h => h.card.id !== id);
  localStorage.setItem(HISTORY_KEY, JSON.stringify(history));
}

// ====== Patient Templates ======
export function getTemplates(): PatientTemplate[] {
  if (typeof window === 'undefined') return [];
  try {
    const raw = localStorage.getItem(TEMPLATE_KEY);
    return raw ? JSON.parse(raw) : [];
  } catch {
    return [];
  }
}

export function saveTemplate(template: PatientTemplate): void {
  const templates = getTemplates();
  const existing = templates.findIndex(t => t.id === template.id);
  if (existing >= 0) {
    templates[existing] = template;
  } else {
    templates.unshift(template);
  }
  localStorage.setItem(TEMPLATE_KEY, JSON.stringify(templates));
}

export function deleteTemplate(id: string): void {
  const templates = getTemplates().filter(t => t.id !== id);
  localStorage.setItem(TEMPLATE_KEY, JSON.stringify(templates));
}

// ====== Helpers ======
function newId(): string {
  if (typeof crypto.randomUUID === 'function') return crypto.randomUUID();
  const bytes = crypto.getRandomValues(new Uint8Array(16));
  bytes[6] = (bytes[6] & 0x0f) | 0x40;
  bytes[8] = (bytes[8] & 0x3f) | 0x80;
  const hex = Array.from(bytes, b => b.toString(16).padStart(2, '0')).join('');
  return [hex.slice(0, 8), hex.slice(8, 12), hex.slice(12, 16), hex.slice(16, 20), hex.slice(20)].join('-');
}
export function createEmptyCard(): VisitCard {
  const now = new Date().toISOString();
  return {
    id: newId(),
    createdAt: now,
    updatedAt: now,
    title: '',
    symptoms: [],
    medication: '',
    allergies: '',
    medicalHistory: '',
    notes: '',
  };
}

export function createEmptySymptom(): SymptomEntry {
  return {
    id: newId(),
    bodyPart: '',
    bodyPartLabel: '',
    description: '',
    startTime: '',
    isOngoing: '',
  };
}

export function createEmptyTemplate(): PatientTemplate {
  return {
    id: newId(),
    name: '我的基本信息',
    allergies: '',
    medicalHistory: '',
    medication: '',
    notes: '',
  };
}
