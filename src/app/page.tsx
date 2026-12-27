'use client';

import { useState, useCallback, useRef, useEffect } from 'react';
import { Button } from '@/components/ui/button';
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { hospitals, findHospitalsBySymptoms, type HospitalInfo } from '@/lib/hospital-data';
import { BodyMap, getBodyPartLabels } from '@/components/body-map';
import { VisitCardEditor, formDataToCard } from '@/components/visit-card-editor';
import {
  type VisitCard, type PatientTemplate, type HistoryRecord,
  getHistory, deleteFromHistory, getTemplates, saveTemplate, deleteTemplate,
  createEmptyCard, createEmptyTemplate, saveToHistory,
} from '@/lib/store';

// Emergency keywords
const EMERGENCY_KEYWORDS = ['胸痛', '严重呼吸困难', '呼吸困难', '口齿不清', '脸歪', '肢体无力', '意识丧失', '大量出血'];

type View = 'welcome' | 'describe' | 'emergency' | 'guide' | 'consultation' | 'card' | 'history' | 'template';

interface ConsultationMessage {
  role: 'user' | 'assistant';
  content: string;
}

interface FormData {
  symptomDescription: string;
  bodyParts: string[];
  startTime: string;
  isOngoing: string;
  medication: string;
  allergies: string;
  medicalHistory: string;
  userAddress: string;
}

const initialFormData: FormData = {
  symptomDescription: '',
  bodyParts: [],
  startTime: '',
  isOngoing: '',
  medication: '',
  allergies: '',
  medicalHistory: '',
  userAddress: '',
};

function checkEmergency(text: string): string[] {
  const matched: string[] = [];
  for (const keyword of EMERGENCY_KEYWORDS) {
    if (text.includes(keyword)) matched.push(keyword);
  }
  return matched;
}

export default function Home() {
  const [view, setView] = useState<View>('welcome');
  const [formData, setFormData] = useState<FormData>(initialFormData);
  const [emergencyKeywords, setEmergencyKeywords] = useState<string[]>([]);
  const [consultationMessages, setConsultationMessages] = useState<ConsultationMessage[]>([]);
  const [consultationInput, setConsultationInput] = useState('');
  const [isConsulting, setIsConsulting] = useState(false);
  const [streamingText, setStreamingText] = useState('');
  const [consultationStarted, setConsultationStarted] = useState(false);
  const [currentCard, setCurrentCard] = useState<VisitCard>(createEmptyCard());
  const [historyRecords, setHistoryRecords] = useState<HistoryRecord[]>([]);
  const [templates, setTemplates] = useState<PatientTemplate[]>([]);
  const messagesEndRef = useRef<HTMLDivElement>(null);

  const updateForm = useCallback((field: keyof FormData, value: string | string[]) => {
    setFormData(prev => ({ ...prev, [field]: value }));
  }, []);

  // Load history and templates on mount
  useEffect(() => {
    setHistoryRecords(getHistory());
    setTemplates(getTemplates());
  }, []);

  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [consultationMessages, streamingText]);

  // Navigation
  const handleDescribeSubmit = useCallback(() => {
    if (!formData.symptomDescription.trim()) return;
    const matched = checkEmergency(formData.symptomDescription);
    if (matched.length > 0) {
      setEmergencyKeywords(matched);
      setView('emergency');
    } else {
      setView('guide');
    }
  }, [formData.symptomDescription]);

  const handleGoToConsultation = useCallback(() => setView('consultation'), []);

  const handleGoToCard = useCallback(() => {
    // Convert formData to visit card
    const card = formDataToCard(formData);
    const replies = consultationMessages.filter(m => m.role === 'user' && m.content.trim() !== '跳过')
      .map(m => m.content.trim()).filter(Boolean);
    if (replies.length) card.notes = '就诊准备补充（本人填写，请核对）：\n' + replies.join('\n');
    // Preserve existing card data if we already have one
    if (currentCard.symptoms.length > 0 || currentCard.allergies || currentCard.medicalHistory) {
      setCurrentCard(prev => ({
        ...prev,
        symptoms: card.symptoms.length > 0 ? card.symptoms : prev.symptoms,
        medication: formData.medication || prev.medication,
        allergies: formData.allergies || prev.allergies,
        medicalHistory: formData.medicalHistory || prev.medicalHistory,
        notes: prev.notes ? [prev.notes, ...replies.filter(reply => !prev.notes.split('\n').includes(reply))].join('\n') : card.notes,
      }));
    } else {
      setCurrentCard(card);
    }
    setView('card');
  }, [formData, currentCard, consultationMessages]);

  const handleBackToConsultation = useCallback(() => setView('consultation'), []);

  const handleBack = useCallback(() => {
    if (view === 'guide') {
      setView(emergencyKeywords.length > 0 ? 'emergency' : 'describe');
    } else if (view === 'consultation') {
      setView('guide');
    } else if (view === 'describe') {
      setView('welcome');
    } else if (view === 'emergency') {
      setView('describe');
    } else if (view === 'card' || view === 'history' || view === 'template') {
      setView('welcome');
    }
  }, [view, emergencyKeywords.length]);

  const handleReset = useCallback(() => {
    setView('welcome');
    setFormData(initialFormData);
    setEmergencyKeywords([]);
    setConsultationMessages([]);
    setConsultationStarted(false);
    setStreamingText('');
    setCurrentCard(createEmptyCard());
  }, []);

  // Load a history record
  const handleLoadHistory = useCallback((record: HistoryRecord) => {
    setCurrentCard({ ...record.card });
    setView('card');
  }, []);

  // Apply template to form data
  const handleApplyTemplate = useCallback((template: PatientTemplate) => {
    setFormData(prev => ({
      ...prev,
      allergies: template.allergies || prev.allergies,
      medicalHistory: template.medicalHistory || prev.medicalHistory,
      medication: template.medication || prev.medication,
    }));
    setView('describe');
  }, []);

  // LLM consultation - sends existing fields to avoid re-asking
  const callLLM = useCallback(async (messages: ConsultationMessage[], desc: string, parts: string[]) => {
    setIsConsulting(true);
    setStreamingText('');

    // Build existing fields context
    const existingFields: Record<string, string> = {};
    if (formData.startTime.trim()) existingFields['开始时间'] = formData.startTime;
    if (formData.isOngoing.trim()) existingFields['是否持续'] = formData.isOngoing;
    if (formData.medication.trim()) existingFields['正在使用的药物'] = formData.medication;
    if (formData.allergies.trim()) existingFields['过敏史'] = formData.allergies;
    if (formData.medicalHistory.trim()) existingFields['既往病史'] = formData.medicalHistory;
    if (parts.length > 0) existingFields['不适部位'] = getBodyPartLabels(parts).join('、');

    try {
      const response = await fetch('/api/consultation', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          messages,
          symptomDescription: desc,
          existingFields,
        }),
      });

      if (!response.ok) {
        const problem = await response.json().catch(() => ({}));
        throw new Error(typeof problem.error === 'string' ? problem.error : '请求失败，请手动补充信息。');
      }

      const reader = response.body?.getReader();
      if (!reader) throw new Error('无法读取响应流');

      const decoder = new TextDecoder();
      let fullText = '';
      let buffer = '';
      let finished = false;

      try {
        while (true) {
          const { done, value } = await reader.read();
          buffer += done ? decoder.decode() : decoder.decode(value, { stream: true });
          const lines = buffer.split('\n');
          buffer = lines.pop() ?? '';
          if (done && buffer) lines.push(buffer);
          for (const line of lines) {
            if (!line.startsWith('data:')) continue;
            const data = line.slice(5).trim();
            if (data === '[DONE]') { finished = true; continue; }
            if (!data) continue;
            const parsed = JSON.parse(data);
            if (typeof parsed.error === 'string') throw new Error(parsed.error);
            if (typeof parsed.content === 'string') {
              fullText += parsed.content;
              setStreamingText(fullText);
            }
          }
          if (done || finished) break;
        }
      } finally {
        await reader.cancel().catch(() => {});
        reader.releaseLock();
      }
      if (!finished || !fullText.trim()) throw new Error('模型未能完整回复，您可以手动补充信息。');

      setConsultationMessages(prev => [...prev, { role: 'assistant', content: fullText }]);
      setStreamingText('');
    } catch (error) {
      setConsultationMessages(prev => [...prev, {
        role: 'assistant',
        content: error instanceof Error ? error.message : '抱歉，连接出现了问题。您可以手动补充信息，或稍后再试。',
      }]);
      setStreamingText('');
    } finally {
      setIsConsulting(false);
    }
  }, [formData]);

  const startConsultation = useCallback(async () => {
    if (consultationStarted || isConsulting) return;
    setConsultationStarted(true);
    const desc = formData.symptomDescription +
      (formData.bodyParts.length > 0
        ? `\n不适部位：${getBodyPartLabels(formData.bodyParts).join('、')}`
        : '');
    await callLLM([], desc, formData.bodyParts);
  }, [consultationStarted, isConsulting, formData, callLLM]);

  const sendConsultationMessage = useCallback(async () => {
    if (!consultationInput.trim() || isConsulting) return;
    const userMsg = consultationInput.trim();
    setConsultationInput('');
    setConsultationMessages(prev => [...prev, { role: 'user', content: userMsg }]);
    const allMessages = [...consultationMessages, { role: 'user' as const, content: userMsg }];
    await callLLM(allMessages, formData.symptomDescription, formData.bodyParts);
  }, [consultationInput, isConsulting, consultationMessages, formData, callLLM]);

  const handleSkipConsultation = useCallback(() => {
    setConsultationMessages(prev => [...prev,
      { role: 'user', content: '跳过' },
      { role: 'assistant', content: '好的，没问题。如果后续想补充，随时可以回来继续。您可以现在生成就诊沟通卡。' },
    ]);
  }, []);

  // ====== Render ======
  return (
    <div className="min-h-screen bg-background flex flex-col">
      {/* Header */}
      <header className="border-b border-border bg-card/80 backdrop-blur-sm sticky top-0 z-10">
        <div className="max-w-2xl mx-auto px-4 py-4 flex items-center justify-between">
          <h1 className="text-lg font-semibold text-foreground cursor-pointer" onClick={() => setView('welcome')}>
            就医助手
          </h1>
          {view !== 'welcome' && <ViewIndicator currentView={view} />}
        </div>
      </header>

      {/* Main */}
      <main className="flex-1 flex items-start justify-center px-4 py-6">
        <div className="w-full max-w-2xl">
          {view === 'welcome' && (
            <WelcomeView
              onStart={() => setView('describe')}
              onOpenCard={() => setView('card')}
              onOpenHistory={() => { setHistoryRecords(getHistory()); setView('history'); }}
              onOpenTemplate={() => { setTemplates(getTemplates()); setView('template'); }}
              hasExistingCard={currentCard.symptoms.length > 0 || !!currentCard.allergies || !!currentCard.medicalHistory}
              historyCount={historyRecords.length}
            />
          )}
          {view === 'describe' && (
            <DescribeStep
              value={formData.symptomDescription}
              onChange={(v) => updateForm('symptomDescription', v)}
              onSubmit={handleDescribeSubmit}
              onBack={handleBack}
              templates={templates}
              onApplyTemplate={handleApplyTemplate}
            />
          )}
          {view === 'emergency' && (
            <EmergencyStep
              keywords={emergencyKeywords}
              onContinue={() => setView('guide')}
              onBack={() => { setView('welcome'); setFormData(initialFormData); setConsultationMessages([]); setConsultationStarted(false); }}
            />
          )}
          {view === 'guide' && (
            <GuideStep
              formData={formData}
              onUpdate={updateForm}
              onNext={handleGoToConsultation}
              onBack={handleBack}
            />
          )}
          {view === 'consultation' && (
            <ConsultationStep
              formData={formData}
              onUpdate={updateForm}
              messages={consultationMessages}
              streamingText={streamingText}
              input={consultationInput}
              onInputChange={setConsultationInput}
              onSend={sendConsultationMessage}
              onSkip={handleSkipConsultation}
              onStartConsultation={startConsultation}
              consultationStarted={consultationStarted}
              isConsulting={isConsulting}
              onGoToCard={handleGoToCard}
              onBack={handleBack}
              messagesEndRef={messagesEndRef}
            />
          )}
          {view === 'card' && (
            <VisitCardEditor
              card={currentCard}
              onChange={setCurrentCard}
              onBack={handleBack}
              onBackToConsultation={handleBackToConsultation}
              onReset={handleReset}
              onSave={() => {
                saveToHistory(currentCard);
                setHistoryRecords(getHistory());
              }}
              showBackToConsultation={consultationStarted}
            />
          )}
          {view === 'history' && (
            <HistoryView
              records={historyRecords}
              onLoad={handleLoadHistory}
              onDelete={(id) => { deleteFromHistory(id); setHistoryRecords(getHistory()); }}
              onBack={() => setView('welcome')}
              onNewCard={() => { setCurrentCard(createEmptyCard()); setView('card'); }}
            />
          )}
          {view === 'template' && (
            <TemplateView
              templates={templates}
              onBack={() => setView('welcome')}
              onUpdate={() => setTemplates(getTemplates())}
            />
          )}
        </div>
      </main>

      {/* Footer */}
      <footer className="border-t border-border py-3">
        <p className="text-center text-xs text-muted-foreground">
          本工具仅供参考，不替代专业医疗诊断。如有紧急情况，请拨打 120。
        </p>
      </footer>
    </div>
  );
}

// ====== View Indicator ======
function ViewIndicator({ currentView }: { currentView: View }) {
  const steps: { key: View; label: string }[] = [
    { key: 'describe', label: '描述' },
    { key: 'guide', label: '挂号' },
    { key: 'consultation', label: '问诊' },
    { key: 'card', label: '沟通卡' },
  ];
  const viewOrder: View[] = ['describe', 'emergency', 'guide', 'consultation', 'card'];
  const currentIdx = viewOrder.indexOf(currentView);

  return (
    <div className="flex items-center gap-1.5">
      {steps.map((s, i) => {
        const sIdx = viewOrder.indexOf(s.key);
        const isActive = currentView === s.key || (s.key === 'describe' && currentView === 'emergency');
        const isPast = currentIdx > sIdx;
        return (
          <div key={s.key} className="flex items-center gap-1.5">
            <div className={`w-2 h-2 rounded-full transition-colors duration-300 ${
              isActive ? 'bg-primary scale-125' : isPast ? 'bg-primary/50' : 'bg-border'
            }`} />
            {i < steps.length - 1 && (
              <div className={`w-4 h-px ${isPast ? 'bg-primary/50' : 'bg-border'}`} />
            )}
          </div>
        );
      })}
    </div>
  );
}

// ====== Welcome View ======
function WelcomeView({
  onStart, onOpenCard, onOpenHistory, onOpenTemplate, hasExistingCard, historyCount,
}: {
  onStart: () => void;
  onOpenCard: () => void;
  onOpenHistory: () => void;
  onOpenTemplate: () => void;
  hasExistingCard: boolean;
  historyCount: number;
}) {
  return (
    <div className="animate-fade-in text-center space-y-6 py-8">
      <div className="space-y-4">
        <div className="inline-flex items-center justify-center w-16 h-16 rounded-2xl bg-secondary">
          <svg className="w-8 h-8 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
            <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z" />
          </svg>
        </div>
        <h2 className="text-2xl font-semibold text-foreground">就医助手</h2>
        <p className="text-muted-foreground max-w-md mx-auto leading-relaxed">
          帮您整理症状、推荐医院、AI辅助追问，生成就诊沟通卡。
        </p>
      </div>

      <Button size="lg" onClick={onStart} className="px-8">开始新的就诊</Button>

      {/* Quick access grid */}
      <div className="grid grid-cols-3 gap-3 max-w-sm mx-auto pt-4">
        <button
          onClick={onOpenCard}
          className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-secondary/50 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-primary/10 flex items-center justify-center">
            <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M19.5 14.25v-2.625a3.375 3.375 0 00-3.375-3.375h-1.5A1.125 1.125 0 0113.5 7.125v-1.5a3.375 3.375 0 00-3.375-3.375H8.25m0 12.75h7.5m-7.5 3H12M10.5 2.25H5.625c-.621 0-1.125.504-1.125 1.125v17.25c0 .621.504 1.125 1.125 1.125h12.75c.621 0 1.125-.504 1.125-1.125V11.25a9 9 0 00-9-9z" />
            </svg>
          </div>
          <span className="text-xs text-foreground font-medium">
            {hasExistingCard ? '我的就诊卡' : '新建就诊卡'}
          </span>
        </button>

        <button
          onClick={onOpenHistory}
          className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-secondary/50 transition-colors relative"
        >
          <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
            <svg className="w-5 h-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </div>
          <span className="text-xs text-foreground font-medium">历史记录</span>
          {historyCount > 0 && (
            <span className="absolute top-2 right-2 w-5 h-5 rounded-full bg-primary text-primary-foreground text-[10px] flex items-center justify-center">
              {historyCount}
            </span>
          )}
        </button>

        <button
          onClick={onOpenTemplate}
          className="flex flex-col items-center gap-2 p-4 rounded-xl border border-border hover:bg-secondary/50 transition-colors"
        >
          <div className="w-10 h-10 rounded-lg bg-secondary flex items-center justify-center">
            <svg className="w-5 h-5 text-muted-foreground" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M15.75 6a3.75 3.75 0 11-7.5 0 3.75 3.75 0 017.5 0zM4.501 20.118a7.5 7.5 0 0114.998 0A17.933 17.933 0 0112 21.75c-2.676 0-5.216-.584-7.499-1.632z" />
            </svg>
          </div>
          <span className="text-xs text-foreground font-medium">患者模板</span>
        </button>
      </div>

      <p className="text-xs text-muted-foreground">本工具不替代专业医疗建议</p>
    </div>
  );
}

// ====== Describe Step ======
function DescribeStep({
  value, onChange, onSubmit, onBack, templates, onApplyTemplate,
}: {
  value: string;
  onChange: (v: string) => void;
  onSubmit: () => void;
  onBack: () => void;
  templates: PatientTemplate[];
  onApplyTemplate: (t: PatientTemplate) => void;
}) {
  return (
    <div className="animate-fade-in space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>描述您的不适</CardTitle>
          <CardDescription>请用自己的话描述您目前不舒服的情况，尽量详细。包含时间信息会自动记录。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          {/* Template quick fill */}
          {templates.length > 0 && (
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-xs text-muted-foreground">快速填入：</span>
              {templates.map(t => (
                <button
                  key={t.id}
                  onClick={() => onApplyTemplate(t)}
                  className="text-xs px-2.5 py-1 rounded-full bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                >
                  {t.name}
                </button>
              ))}
            </div>
          )}

          <Textarea
            placeholder="例如：今天下午3点开始头痛，主要集中在后脑勺，伴有恶心..."
            value={value}
            onChange={(e) => onChange(e.target.value)}
            rows={5}
            className="resize-none text-base leading-relaxed"
          />
          <div className="flex justify-between gap-3">
            <Button variant="ghost" onClick={onBack}>返回</Button>
            <Button onClick={onSubmit} disabled={!value.trim()}>下一步</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ====== Emergency Step ======
function EmergencyStep({
  keywords, onContinue, onBack,
}: {
  keywords: string[];
  onContinue: () => void;
  onBack: () => void;
}) {
  return (
    <div className="animate-fade-in space-y-6">
      <Card className="border-destructive/30 bg-destructive/5">
        <CardHeader>
          <div className="flex items-center gap-3">
            <div className="flex items-center justify-center w-10 h-10 rounded-full bg-destructive/10 animate-pulse-slow">
              <svg className="w-5 h-5 text-destructive" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                <path strokeLinecap="round" strokeLinejoin="round" d="M12 9v3.75m-9.303 3.376c-.866 1.5.217 3.374 1.948 3.374h14.71c1.73 0 2.813-1.874 1.948-3.374L13.949 3.378c-.866-1.5-3.032-1.5-3.898 0L2.697 16.126zM12 15.75h.007v.008H12v-.008z" />
              </svg>
            </div>
            <CardTitle className="text-destructive">紧急提示</CardTitle>
          </div>
          <CardDescription className="text-destructive/80">您的描述中包含以下关键词：</CardDescription>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex flex-wrap gap-2">
            {keywords.map((kw) => (
              <Badge key={kw} variant="destructive" className="text-sm py-1 px-3">{kw}</Badge>
            ))}
          </div>
          <div className="p-4 rounded-lg bg-destructive/10 border border-destructive/20">
            <p className="text-foreground font-medium text-base leading-relaxed">请拨打 120 或请身边人协助求助。</p>
            <p className="text-muted-foreground text-sm mt-2">以上判断基于简单关键词匹配，不能替代专业急救判断。</p>
          </div>
          <div className="flex flex-col gap-3 pt-2">
            <Button variant="destructive" size="lg" className="w-full" onClick={() => { window.location.href = 'tel:120'; }}>拨打 120</Button>
            <Button variant="outline" onClick={onContinue}>我的情况不紧急，继续填写</Button>
            <Button variant="ghost" onClick={onBack}>返回修改描述</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ====== Guide Step (unchanged from previous) ======
function GuideStep({
  formData, onUpdate, onNext, onBack,
}: {
  formData: FormData;
  onUpdate: (field: keyof FormData, value: string | string[]) => void;
  onNext: () => void;
  onBack: () => void;
}) {
  const [activeTab, setActiveTab] = useState<'nearby' | 'recommended'>('recommended');
  const matchedHospitals = findHospitalsBySymptoms(formData.symptomDescription);

  return (
    <div className="animate-fade-in space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>挂号指导</CardTitle>
          <CardDescription>选择就医方式，查看挂号信息和预约入口。</CardDescription>
        </CardHeader>
        <CardContent className="space-y-5">
          <div className="flex gap-2">
            <button onClick={() => setActiveTab('nearby')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'nearby' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'}`}>
              就近就医
            </button>
            <button onClick={() => setActiveTab('recommended')}
              className={`px-4 py-2 rounded-lg text-sm font-medium transition-colors ${activeTab === 'recommended' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'}`}>
              推荐医院
            </button>
          </div>

          {activeTab === 'nearby' && (
            <div className="space-y-3">
              <div>
                <label className="text-sm font-medium text-foreground">填写您的地址</label>
                <p className="text-xs text-muted-foreground mt-0.5">用于查找附近医院（后续可接入地图）</p>
                <Input placeholder="例如：北京市朝阳区建国路88号" value={formData.userAddress}
                  onChange={(e) => onUpdate('userAddress', e.target.value)} className="mt-2" />
              </div>
              {formData.userAddress.trim() ? (
                <div className="p-4 rounded-lg bg-secondary/50 border border-border">
                  <p className="text-sm text-muted-foreground">地图功能即将上线。目前您可以先查看「推荐医院」列表。</p>
                </div>
              ) : (
                <div className="p-4 rounded-lg bg-secondary/50 border border-border text-center">
                  <p className="text-sm text-muted-foreground">请输入地址以查找附近医院</p>
                </div>
              )}
            </div>
          )}

          {activeTab === 'recommended' && (
            <div className="space-y-3">
              <p className="text-sm text-muted-foreground">根据您的症状描述，为您推荐以下医院：</p>
              <div className="space-y-3 max-h-[400px] overflow-y-auto pr-1">
                {matchedHospitals.map((hospital) => (
                  <HospitalGuideCard key={hospital.name} hospital={hospital} />
                ))}
              </div>
            </div>
          )}

          <Separator />
          <div className="flex justify-between gap-3">
            <Button variant="ghost" onClick={onBack}>返回</Button>
            <Button onClick={onNext}>开始AI辅助追问</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

function HospitalGuideCard({ hospital }: { hospital: HospitalInfo }) {
  const [expanded, setExpanded] = useState(false);
  const [reminderSet, setReminderSet] = useState(false);

  const handleReminder = useCallback(() => {
    if (!hospital.bookingTime) return;
    if ('Notification' in window) {
      Notification.requestPermission().then((permission) => {
        if (permission === 'granted') {
          setReminderSet(true);
          new Notification('挂号提醒已设置', { body: `${hospital.name} - ${hospital.bookingTime}`, icon: '/favicon.ico' });
        }
      });
    } else {
      setReminderSet(true);
    }
  }, [hospital]);

  return (
    <div className="border border-border rounded-lg p-4 space-y-3">
      <div className="flex items-start justify-between gap-2">
        <div className="flex-1">
          <h3 className="font-medium text-foreground text-sm">{hospital.name}</h3>
          <div className="flex flex-wrap gap-1 mt-1.5">
            {hospital.keyDepartments.slice(0, 3).map((dept) => (
              <Badge key={dept} variant="secondary" className="text-xs">{dept}</Badge>
            ))}
            {hospital.keyDepartments.length > 3 && (
              <Badge variant="outline" className="text-xs">+{hospital.keyDepartments.length - 3}</Badge>
            )}
          </div>
        </div>
        <Button variant="ghost" size="sm" onClick={() => setExpanded(!expanded)}>
          {expanded ? '收起' : '展开'}
        </Button>
      </div>
      <div className="flex flex-wrap gap-2 text-xs text-muted-foreground">
        {hospital.bookingTime && (
          <span className="inline-flex items-center gap-1">
            <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
              <path strokeLinecap="round" strokeLinejoin="round" d="M12 6v6h4.5m4.5 0a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
            {hospital.bookingTime.slice(0, 30)}{hospital.bookingTime.length > 30 ? '...' : ''}
          </span>
        )}
      </div>
      {expanded && (
        <div className="space-y-3 pt-2 border-t border-border animate-fade-in">
          <div>
            <p className="text-xs font-medium text-foreground">医院地址：</p>
            {hospital.address.map((addr, i) => (<p key={i} className="text-xs text-muted-foreground mt-0.5">{addr}</p>))}
          </div>
          <div>
            <p className="text-xs font-medium text-foreground">预约方式：</p>
            <div className="flex flex-wrap gap-1 mt-1">
              {hospital.bookingChannels.map((ch, i) => (
                <span key={i} className="text-xs px-2 py-0.5 rounded bg-secondary text-secondary-foreground">{ch}</span>
              ))}
            </div>
          </div>
          {hospital.bookingTime && (
            <div>
              <p className="text-xs font-medium text-foreground">放号时间：</p>
              <p className="text-xs text-muted-foreground mt-0.5">{hospital.bookingTime}</p>
            </div>
          )}
          {hospital.phone.length > 0 && (
            <div>
              <p className="text-xs font-medium text-foreground">咨询电话：</p>
              {hospital.phone.map((p, i) => (<p key={i} className="text-xs text-muted-foreground mt-0.5">{p}</p>))}
            </div>
          )}
          {hospital.elderlyDepartments && hospital.elderlyDepartments.length > 0 && (
            <div>
              <p className="text-xs font-medium text-foreground">老年重点科室：</p>
              <div className="flex flex-wrap gap-1 mt-1">
                {hospital.elderlyDepartments.map((dept) => (
                  <span key={dept} className="text-xs px-2 py-0.5 rounded bg-primary/10 text-primary">{dept}</span>
                ))}
              </div>
            </div>
          )}
          <div className="flex flex-wrap gap-2 pt-1">
            {hospital.bookingUrl && (
              <a href={hospital.bookingUrl} target="_blank" rel="noopener noreferrer"
                className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-primary text-primary-foreground text-xs font-medium hover:bg-primary/90 transition-colors">
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M13.5 6H5.25A2.25 2.25 0 003 8.25v10.5A2.25 2.25 0 005.25 21h10.5A2.25 2.25 0 0018 18.75V10.5m-10.5 6L21 3m0 0h-5.25M21 3v5.25" />
                </svg>
                前往挂号
              </a>
            )}
            <a href="https://www.114yygh.com/" target="_blank" rel="noopener noreferrer"
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-secondary text-secondary-foreground text-xs font-medium hover:bg-secondary/80 transition-colors">
              114平台挂号
            </a>
            {hospital.bookingTime && (
              <button onClick={handleReminder}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium transition-colors ${reminderSet ? 'bg-primary/10 text-primary' : 'bg-secondary text-secondary-foreground hover:bg-secondary/80'}`}>
                <svg className="w-3 h-3" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={2}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M14.857 17.082a23.848 23.848 0 005.454-1.31A8.967 8.967 0 0118 9.75v-.7V9A6 6 0 006 9v.75a8.967 8.967 0 01-2.312 6.022c1.733.64 3.56 1.085 5.455 1.31m5.714 0a24.255 24.255 0 01-5.714 0m5.714 0a3 3 0 11-5.714 0" />
                </svg>
                {reminderSet ? '已设置提醒' : '设置放号提醒'}
              </button>
            )}
          </div>
          <p className="text-[10px] text-muted-foreground">信息来源：{hospital.source} | 核实日期：{hospital.verifyDate}</p>
        </div>
      )}
    </div>
  );
}

// ====== Consultation Step ======
function ConsultationStep({
  formData, onUpdate, messages, streamingText, input, onInputChange,
  onSend, onSkip, onStartConsultation, consultationStarted, isConsulting,
  onGoToCard, onBack, messagesEndRef,
}: {
  formData: FormData;
  onUpdate: (field: keyof FormData, value: string | string[]) => void;
  messages: ConsultationMessage[];
  streamingText: string;
  input: string;
  onInputChange: (v: string) => void;
  onSend: () => void;
  onSkip: () => void;
  onStartConsultation: () => void;
  consultationStarted: boolean;
  isConsulting: boolean;
  onGoToCard: () => void;
  onBack: () => void;
  messagesEndRef: React.RefObject<HTMLDivElement | null>;
}) {
  const [showBodyMap, setShowBodyMap] = useState(false);
  const [showExtraFields, setShowExtraFields] = useState(false);

  const toggleBodyPart = useCallback((part: string) => {
    const current = formData.bodyParts;
    if (current.includes(part)) {
      onUpdate('bodyParts', current.filter(p => p !== part));
    } else {
      onUpdate('bodyParts', [...current, part]);
    }
  }, [formData.bodyParts, onUpdate]);

  return (
    <div className="animate-fade-in space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>AI辅助追问</CardTitle>
              <CardDescription>辅助整理就诊信息，不提供诊断或用药建议。</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={onGoToCard}>跳至沟通卡</Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="flex gap-2 flex-wrap">
            <Button variant={showBodyMap ? 'secondary' : 'outline'} size="sm" onClick={() => setShowBodyMap(!showBodyMap)}>
              {showBodyMap ? '收起部位图' : '选择不适部位'}
            </Button>
            <Button variant={showExtraFields ? 'secondary' : 'outline'} size="sm" onClick={() => setShowExtraFields(!showExtraFields)}>
              {showExtraFields ? '收起补充信息' : '手动补充信息'}
            </Button>
          </div>

          {showBodyMap && (
            <div className="p-4 rounded-lg bg-secondary/30 border border-border animate-fade-in">
              <BodyMap selectedParts={formData.bodyParts} onToggle={toggleBodyPart} />
            </div>
          )}

          {showExtraFields && (
            <div className="space-y-3 p-4 rounded-lg bg-secondary/30 border border-border animate-fade-in">
              <div>
                <label className="text-xs font-medium text-foreground">开始时间</label>
                <Input placeholder="例如：昨天下午" value={formData.startTime}
                  onChange={(e) => onUpdate('startTime', e.target.value)} className="mt-1 h-8 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground">正在使用的药物</label>
                <Input placeholder="例如：布洛芬" value={formData.medication}
                  onChange={(e) => onUpdate('medication', e.target.value)} className="mt-1 h-8 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground">过敏史</label>
                <Input placeholder="例如：青霉素过敏" value={formData.allergies}
                  onChange={(e) => onUpdate('allergies', e.target.value)} className="mt-1 h-8 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground">既往病史</label>
                <Input placeholder="例如：高血压、糖尿病" value={formData.medicalHistory}
                  onChange={(e) => onUpdate('medicalHistory', e.target.value)} className="mt-1 h-8 text-sm" />
              </div>
            </div>
          )}

          <Separator />

          {/* Chat area */}
          <div className="space-y-3 min-h-[200px] max-h-[400px] overflow-y-auto">
            {!consultationStarted && messages.length === 0 && (
              <div className="text-center py-8 space-y-3">
                <p className="text-sm text-muted-foreground">点击开始后，系统将根据已填写的信息辅助追问。若启用云端模型，相关内容将发送至模型服务商。原型演示请勿填写真实姓名、证件、联系方式或真实病历；也可跳过并手动整理。</p>
                <Button onClick={onStartConsultation} disabled={isConsulting}>开始辅助追问</Button>
              </div>
            )}

            {messages.map((msg, i) => (
              <div key={i} className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'}`}>
                <div className={`max-w-[85%] px-3 py-2 rounded-lg text-sm leading-relaxed ${
                  msg.role === 'user' ? 'bg-primary text-primary-foreground' : 'bg-secondary text-secondary-foreground'
                }`}>
                  {msg.content}
                </div>
              </div>
            ))}

            {streamingText && (
              <div className="flex justify-start">
                <div className="max-w-[85%] px-3 py-2 rounded-lg text-sm leading-relaxed bg-secondary text-secondary-foreground">
                  {streamingText}
                  <span className="inline-block w-1 h-4 ml-0.5 bg-primary/50 animate-pulse align-middle" />
                </div>
              </div>
            )}

            {isConsulting && !streamingText && (
              <div className="flex justify-start">
                <div className="px-3 py-2 rounded-lg bg-secondary">
                  <div className="flex gap-1">
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '0ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '150ms' }} />
                    <span className="w-1.5 h-1.5 rounded-full bg-muted-foreground/50 animate-bounce" style={{ animationDelay: '300ms' }} />
                  </div>
                </div>
              </div>
            )}
            <div ref={messagesEndRef} />
          </div>

          {/* Input area */}
          {consultationStarted && (
            <div className="flex gap-2">
              <Input placeholder="回答追问，或输入补充信息..." value={input}
                onChange={(e) => onInputChange(e.target.value)}
                onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); onSend(); } }}
                disabled={isConsulting} className="text-sm" />
              <Button onClick={onSend} disabled={isConsulting || !input.trim()} size="sm">发送</Button>
            </div>
          )}

          <div className="flex flex-wrap gap-2">
            {consultationStarted && (
              <Button variant="outline" size="sm" onClick={onSkip} disabled={isConsulting}>跳过此问</Button>
            )}
            <Button variant="ghost" size="sm" onClick={onGoToCard}>直接生成就诊沟通卡</Button>
          </div>

          <Separator />
          <div className="flex justify-between">
            <Button variant="ghost" onClick={onBack}>返回</Button>
            <Button onClick={onGoToCard}>生成就诊沟通卡</Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ====== History View ======
function HistoryView({
  records, onLoad, onDelete, onBack, onNewCard,
}: {
  records: HistoryRecord[];
  onLoad: (record: HistoryRecord) => void;
  onDelete: (id: string) => void;
  onBack: () => void;
  onNewCard: () => void;
}) {
  return (
    <div className="animate-fade-in space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>历史记录</CardTitle>
              <CardDescription>查看和管理之前的就诊卡</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={onNewCard}>新建就诊卡</Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {records.length === 0 && (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">暂无历史记录</p>
              <p className="text-xs text-muted-foreground mt-1">保存就诊卡后会自动记录在这里</p>
            </div>
          )}
          {records.map((record) => (
            <div key={record.id} className="p-3 rounded-lg border border-border space-y-2">
              <div className="flex items-start justify-between">
                <div>
                  <p className="text-sm font-medium text-foreground">
                    {record.card.title || '未命名就诊卡'}
                  </p>
                  <p className="text-xs text-muted-foreground">
                    {new Date(record.savedAt).toLocaleString('zh-CN')}
                  </p>
                </div>
                <div className="flex gap-1.5">
                  <Button variant="outline" size="sm" className="h-7 text-xs" onClick={() => onLoad(record)}>
                    打开编辑
                  </Button>
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive/60 hover:text-destructive"
                    onClick={() => { if (confirm('确定删除此记录？')) onDelete(record.id); }}>
                    ×
                  </Button>
                </div>
              </div>
              {/* Preview */}
              <div className="text-xs text-muted-foreground space-y-0.5">
                {record.card.symptoms.filter(s => s.description.trim()).slice(0, 2).map(s => (
                  <p key={s.id}>
                    {s.bodyPartLabel && <span className="text-primary">[{s.bodyPartLabel}] </span>}
                    {s.description.length > 50 ? s.description.slice(0, 50) + '...' : s.description}
                  </p>
                ))}
                {record.card.allergies && <p>过敏史：{record.card.allergies}</p>}
              </div>
            </div>
          ))}
          <Button variant="ghost" onClick={onBack} className="w-full">返回首页</Button>
        </CardContent>
      </Card>
    </div>
  );
}

// ====== Template View ======
function TemplateView({
  templates, onBack, onUpdate,
}: {
  templates: PatientTemplate[];
  onBack: () => void;
  onUpdate: () => void;
}) {
  const [editingId, setEditingId] = useState<string | null>(null);
  const [editForm, setEditForm] = useState<PatientTemplate | null>(null);

  const startEdit = (t: PatientTemplate) => {
    setEditingId(t.id);
    setEditForm({ ...t });
  };

  const saveEdit = () => {
    if (!editForm) return;
    saveTemplate(editForm);
    setEditingId(null);
    setEditForm(null);
    onUpdate();
  };

  const handleDelete = (id: string) => {
    deleteTemplate(id);
    onUpdate();
  };

  const handleCreate = () => {
    const t = createEmptyTemplate();
    setEditingId(t.id);
    setEditForm(t);
  };

  return (
    <div className="animate-fade-in space-y-4">
      <Card>
        <CardHeader>
          <div className="flex items-center justify-between">
            <div>
              <CardTitle>患者模板</CardTitle>
              <CardDescription>保存过敏史、慢性病等固定信息，下次一键填入</CardDescription>
            </div>
            <Button variant="outline" size="sm" onClick={handleCreate}>新建模板</Button>
          </div>
        </CardHeader>
        <CardContent className="space-y-3">
          {templates.length === 0 && !editingId && (
            <div className="text-center py-8">
              <p className="text-sm text-muted-foreground">暂无模板</p>
              <p className="text-xs text-muted-foreground mt-1">保存常用信息（过敏史、慢性病等），下次就诊一键填入</p>
            </div>
          )}

          {/* Edit form */}
          {editingId && editForm && (
            <div className="p-4 rounded-lg border border-primary/30 bg-primary/5 space-y-3 animate-fade-in">
              <div>
                <label className="text-xs font-medium text-foreground">模板名称</label>
                <Input value={editForm.name} onChange={(e) => setEditForm({ ...editForm, name: e.target.value })}
                  placeholder="如：我的基本信息" className="mt-1 h-8 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground">过敏史</label>
                <Input value={editForm.allergies} onChange={(e) => setEditForm({ ...editForm, allergies: e.target.value })}
                  placeholder="如：青霉素过敏" className="mt-1 h-8 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground">慢性病/既往病史</label>
                <Input value={editForm.medicalHistory} onChange={(e) => setEditForm({ ...editForm, medicalHistory: e.target.value })}
                  placeholder="如：高血压、糖尿病" className="mt-1 h-8 text-sm" />
              </div>
              <div>
                <label className="text-xs font-medium text-foreground">长期用药</label>
                <Input value={editForm.medication} onChange={(e) => setEditForm({ ...editForm, medication: e.target.value })}
                  placeholder="如：降压药" className="mt-1 h-8 text-sm" />
              </div>
              <div className="flex gap-2">
                <Button size="sm" onClick={saveEdit}>保存</Button>
                <Button variant="ghost" size="sm" onClick={() => { setEditingId(null); setEditForm(null); }}>取消</Button>
              </div>
            </div>
          )}

          {/* Template list */}
          {templates.map((t) => (
            <div key={t.id} className="p-3 rounded-lg border border-border space-y-2">
              <div className="flex items-start justify-between">
                <p className="text-sm font-medium text-foreground">{t.name}</p>
                <div className="flex gap-1.5">
                  <Button variant="ghost" size="sm" className="h-7 text-xs" onClick={() => startEdit(t)}>编辑</Button>
                  <Button variant="ghost" size="sm" className="h-7 w-7 p-0 text-destructive/60 hover:text-destructive"
                    onClick={() => { if (confirm('确定删除此模板？')) handleDelete(t.id); }}>×</Button>
                </div>
              </div>
              <div className="text-xs text-muted-foreground space-y-0.5">
                {t.allergies && <p>过敏史：{t.allergies}</p>}
                {t.medicalHistory && <p>病史：{t.medicalHistory}</p>}
                {t.medication && <p>用药：{t.medication}</p>}
                {!t.allergies && !t.medicalHistory && !t.medication && <p className="italic">暂无内容</p>}
              </div>
            </div>
          ))}

          <Button variant="ghost" onClick={onBack} className="w-full">返回首页</Button>
        </CardContent>
      </Card>
    </div>
  );
}
