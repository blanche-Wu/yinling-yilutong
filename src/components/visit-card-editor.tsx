'use client';

import { useState, useCallback } from 'react';
import { Button } from '@/components/ui/button';
import { Input } from '@/components/ui/input';
import { Textarea } from '@/components/ui/textarea';
import { Badge } from '@/components/ui/badge';
import { Separator } from '@/components/ui/separator';
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card';
import {
  type VisitCard, type SymptomEntry, type PatientTemplate,
  createEmptySymptom, createEmptyCard, getTemplates, saveToHistory,
} from '@/lib/store';
import { BodyMap, getBodyPartLabels } from '@/components/body-map';
import { cn } from '@/lib/utils';

interface VisitCardEditorProps {
  card: VisitCard;
  onChange: (card: VisitCard) => void;
  onBack?: () => void;
  onBackToConsultation?: () => void;
  onReset?: () => void;
  onSave?: () => void;
  showBackToConsultation?: boolean;
}

export function VisitCardEditor({
  card, onChange, onBack, onBackToConsultation, onReset, onSave, showBackToConsultation,
}: VisitCardEditorProps) {
  const [editingField, setEditingField] = useState<string | null>(null);
  const [showBodyMapFor, setShowBodyMapFor] = useState<string | null>(null);
  const [templates, setTemplates] = useState<PatientTemplate[]>([]);
  const [showTemplates, setShowTemplates] = useState(false);

  // Load templates on mount
  useState(() => {
    if (typeof window !== 'undefined') {
      setTemplates(getTemplates());
    }
  });

  const updateCard = useCallback((updates: Partial<VisitCard>) => {
    onChange({ ...card, ...updates, updatedAt: new Date().toISOString() });
  }, [card, onChange]);

  const updateSymptom = useCallback((symptomId: string, updates: Partial<SymptomEntry>) => {
    const newSymptoms = card.symptoms.map(s =>
      s.id === symptomId ? { ...s, ...updates } : s
    );
    updateCard({ symptoms: newSymptoms });
  }, [card.symptoms, updateCard]);

  const addSymptom = useCallback(() => {
    const newSymptom = createEmptySymptom();
    updateCard({ symptoms: [...card.symptoms, newSymptom] });
    setShowBodyMapFor(newSymptom.id);
  }, [card.symptoms, updateCard]);

  const removeSymptom = useCallback((symptomId: string) => {
    updateCard({ symptoms: card.symptoms.filter(s => s.id !== symptomId) });
    if (showBodyMapFor === symptomId) setShowBodyMapFor(null);
  }, [card.symptoms, updateCard, showBodyMapFor]);

  const toggleBodyPartForSymptom = useCallback((symptomId: string, partId: string) => {
    const symptom = card.symptoms.find(s => s.id === symptomId);
    if (!symptom) return;
    const labels = getBodyPartLabels([partId]);
    const label = labels[0] || partId;
    if (symptom.bodyPart === partId) {
      updateSymptom(symptomId, { bodyPart: '', bodyPartLabel: '' });
    } else {
      updateSymptom(symptomId, { bodyPart: partId, bodyPartLabel: label });
    }
  }, [card.symptoms, updateSymptom]);

  const applyTemplate = useCallback((template: PatientTemplate) => {
    updateCard({
      allergies: template.allergies || card.allergies,
      medicalHistory: template.medicalHistory || card.medicalHistory,
      medication: template.medication || card.medication,
      notes: template.notes ? (card.notes ? card.notes + '\n' + template.notes : template.notes) : card.notes,
    });
    setShowTemplates(false);
  }, [card, updateCard]);

  const handleSaveAsTemplate = useCallback(() => {
    const name = window.prompt('为此模板命名（如"我的基本信息"）：');
    if (!name) return;
    const template: PatientTemplate = {
      id: crypto.randomUUID(),
      name,
      allergies: card.allergies,
      medicalHistory: card.medicalHistory,
      medication: card.medication,
      notes: '',
    };
    const existing = getTemplates();
    existing.unshift(template);
    if (typeof window !== 'undefined') {
      localStorage.setItem('patient-templates', JSON.stringify(existing));
    }
    setTemplates(existing);
  }, [card]);

  const handleSaveCard = useCallback(() => {
    saveToHistory(card);
    onSave?.();
  }, [card, onSave]);

  const displayOrPlaceholder = (value: string) => value.trim() || '待补充';
  const isEmpty = (value: string) => !value.trim();

  return (
    <div className="animate-fade-in space-y-4">
      {/* Card Header - Medical Record Style */}
      <Card className="border-primary/20">
        <CardHeader className="pb-3">
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-3">
              <div className="flex items-center justify-center w-9 h-9 rounded-lg bg-primary/10">
                <svg className="w-5 h-5 text-primary" fill="none" viewBox="0 0 24 24" stroke="currentColor" strokeWidth={1.5}>
                  <path strokeLinecap="round" strokeLinejoin="round" d="M9 12h3.75M9 15h3.75M9 18h3.75m3 .75H18a2.25 2.25 0 002.25-2.25V6.108c0-1.135-.845-2.098-1.976-2.192a48.424 48.424 0 00-1.123-.08m-5.801 0c-.065.21-.1.433-.1.664 0 .414.336.75.75.75h4.5a.75.75 0 00.75-.75 2.25 2.25 0 00-.1-.664m-5.8 0A2.251 2.251 0 0113.5 2.25H15c1.012 0 1.867.668 2.15 1.586m-5.8 0c-.376.023-.75.05-1.124.08C9.095 4.01 8.25 4.973 8.25 6.108V8.25m0 0H4.875c-.621 0-1.125.504-1.125 1.125v11.25c0 .621.504 1.125 1.125 1.125h9.75c.621 0 1.125-.504 1.125-1.125V9.375c0-.621-.504-1.125-1.125-1.125H8.25z" />
                </svg>
              </div>
              <div>
                <CardTitle className="text-base">就诊沟通卡</CardTitle>
                <p className="text-xs text-muted-foreground">
                  {card.createdAt ? new Date(card.createdAt).toLocaleDateString('zh-CN') : '新建'}
                  {' · '}就诊时出示此卡
                </p>
              </div>
            </div>
            <div className="flex gap-1.5">
              {templates.length > 0 && (
                <Button variant="outline" size="sm" onClick={() => setShowTemplates(!showTemplates)} className="text-xs">
                  填入模板
                </Button>
              )}
              <Button variant="outline" size="sm" onClick={handleSaveAsTemplate} className="text-xs">
                存为模板
              </Button>
            </div>
          </div>
        </CardHeader>

        <CardContent className="space-y-4">
          {/* Template selector */}
          {showTemplates && templates.length > 0 && (
            <div className="p-3 rounded-lg bg-secondary/50 border border-border animate-fade-in space-y-2">
              <p className="text-xs font-medium text-foreground">选择模板一键填入：</p>
              <div className="flex flex-wrap gap-2">
                {templates.map(t => (
                  <button
                    key={t.id}
                    onClick={() => applyTemplate(t)}
                    className="text-xs px-3 py-1.5 rounded-lg bg-primary/10 text-primary hover:bg-primary/20 transition-colors"
                  >
                    {t.name}
                  </button>
                ))}
              </div>
            </div>
          )}

          {/* Title - editable */}
          <div className="space-y-1">
            <label className="text-xs font-medium text-muted-foreground">标题</label>
            <Input
              value={card.title}
              onChange={(e) => updateCard({ title: e.target.value })}
              placeholder="例如：2024-01-15 头痛就诊"
              className="h-8 text-sm"
            />
          </div>

          <Separator />

          {/* Symptoms Section - Multi-symptom support */}
          <div className="space-y-3">
            <div className="flex items-center justify-between">
              <p className="text-sm font-medium text-foreground">症状描述</p>
              <Button variant="outline" size="sm" onClick={addSymptom} className="text-xs h-7">
                + 添加部位症状
              </Button>
            </div>

            {card.symptoms.length === 0 && (
              <div className="p-4 rounded-lg bg-muted/50 border border-dashed border-border text-center">
                <p className="text-sm text-muted-foreground">还没有添加症状</p>
                <p className="text-xs text-muted-foreground mt-1">点击上方按钮，按部位分别描述不同症状</p>
              </div>
            )}

            {card.symptoms.map((symptom) => (
              <div key={symptom.id} className="p-3 rounded-lg border border-border space-y-2.5 bg-card">
                {/* Symptom header */}
                <div className="flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    {symptom.bodyPartLabel ? (
                      <Badge variant="secondary" className="text-xs">{symptom.bodyPartLabel}</Badge>
                    ) : (
                      <Badge variant="outline" className="text-xs text-muted-foreground">未选部位</Badge>
                    )}
                  </div>
                  <div className="flex gap-1">
                    <Button
                      variant="ghost" size="sm" className="h-6 text-xs px-2"
                      onClick={() => setShowBodyMapFor(showBodyMapFor === symptom.id ? null : symptom.id)}
                    >
                      {showBodyMapFor === symptom.id ? '收起部位图' : '选部位'}
                    </Button>
                    <Button
                      variant="ghost" size="sm" className="h-6 w-6 p-0 text-destructive/60 hover:text-destructive"
                      onClick={() => removeSymptom(symptom.id)}
                    >
                      ×
                    </Button>
                  </div>
                </div>

                {/* Body map for this symptom */}
                {showBodyMapFor === symptom.id && (
                  <div className="p-3 rounded-lg bg-secondary/30 animate-fade-in">
                    <BodyMap
                      selectedParts={symptom.bodyPart ? [symptom.bodyPart] : []}
                      onToggle={(part) => toggleBodyPartForSymptom(symptom.id, part)}
                    />
                  </div>
                )}

                {/* Description - editable */}
                <div className="space-y-1">
                  <label className="text-xs text-muted-foreground">症状描述</label>
                  <Textarea
                    value={symptom.description}
                    onChange={(e) => updateSymptom(symptom.id, { description: e.target.value })}
                    placeholder="描述这个部位的不适..."
                    rows={2}
                    className="resize-none text-sm"
                  />
                </div>

                {/* Time and ongoing - inline editable */}
                <div className="flex gap-3">
                  <div className="flex-1 space-y-1">
                    <label className="text-xs text-muted-foreground">开始时间</label>
                    <Input
                      value={symptom.startTime}
                      onChange={(e) => updateSymptom(symptom.id, { startTime: e.target.value })}
                      placeholder="如：昨天下午3点"
                      className="h-7 text-sm"
                    />
                  </div>
                  <div className="flex-1 space-y-1">
                    <label className="text-xs text-muted-foreground">是否持续</label>
                    <Input
                      value={symptom.isOngoing}
                      onChange={(e) => updateSymptom(symptom.id, { isOngoing: e.target.value })}
                      placeholder="如：一直在疼"
                      className="h-7 text-sm"
                    />
                  </div>
                </div>
              </div>
            ))}
          </div>

          <Separator />

          {/* Fixed info fields - all editable */}
          <div className="space-y-3">
            <p className="text-sm font-medium text-foreground">基本信息</p>

            <EditableField
              label="正在使用的药物"
              value={card.medication}
              onChange={(v) => updateCard({ medication: v })}
              placeholder="如：布洛芬、阿莫西林..."
              editing={editingField === 'medication'}
              onEditToggle={() => setEditingField(editingField === 'medication' ? null : 'medication')}
            />

            <EditableField
              label="过敏史"
              value={card.allergies}
              onChange={(v) => updateCard({ allergies: v })}
              placeholder="如：青霉素过敏、无过敏史..."
              editing={editingField === 'allergies'}
              onEditToggle={() => setEditingField(editingField === 'allergies' ? null : 'allergies')}
            />

            <EditableField
              label="既往病史"
              value={card.medicalHistory}
              onChange={(v) => updateCard({ medicalHistory: v })}
              placeholder="如：高血压、糖尿病、无..."
              editing={editingField === 'medicalHistory'}
              onEditToggle={() => setEditingField(editingField === 'medicalHistory' ? null : 'medicalHistory')}
            />

            <EditableField
              label="备注"
              value={card.notes}
              onChange={(v) => updateCard({ notes: v })}
              placeholder="其他需要告诉医生的信息..."
              editing={editingField === 'notes'}
              onEditToggle={() => setEditingField(editingField === 'notes' ? null : 'notes')}
              multiline
            />
          </div>

          <Separator />

          {/* Summary preview */}
          <div className="p-3 rounded-lg bg-secondary/30 border border-border space-y-2">
            <p className="text-xs font-medium text-muted-foreground">预览（就诊时出示）</p>
            <div className="text-sm text-foreground space-y-1.5">
              {card.title && <p className="font-medium">{card.title}</p>}
              {card.symptoms.filter(s => s.description.trim() || s.bodyPartLabel).map(s => (
                <p key={s.id}>
                  {s.bodyPartLabel && <span className="text-primary font-medium">[{s.bodyPartLabel}] </span>}
                  {s.description.trim() || <span className="text-muted-foreground italic">待补充</span>}
                  {s.startTime && <span className="text-muted-foreground"> ({s.startTime})</span>}
                </p>
              ))}
              {card.symptoms.length === 0 && (
                <p className="text-muted-foreground italic">暂无症状描述</p>
              )}
              {card.allergies.trim() && <p className="text-xs text-muted-foreground">过敏史：{card.allergies}</p>}
              {card.medicalHistory.trim() && <p className="text-xs text-muted-foreground">病史：{card.medicalHistory}</p>}
              {card.medication.trim() && <p className="text-xs text-muted-foreground">用药：{card.medication}</p>}
            </div>
          </div>

          {/* Actions */}
          <div className="flex flex-col gap-2">
            <Button onClick={handleSaveCard} className="w-full">
              保存就诊卡
            </Button>
            <div className="flex gap-2">
              {showBackToConsultation && onBackToConsultation && (
                <Button variant="outline" onClick={onBackToConsultation} className="flex-1">
                  返回继续问诊
                </Button>
              )}
              {onBack && (
                <Button variant="ghost" onClick={onBack} className="flex-1">
                  返回
                </Button>
              )}
              {onReset && (
                <Button variant="ghost" onClick={onReset}>
                  新建就诊卡
                </Button>
              )}
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

// ====== Editable Field Component ======
function EditableField({
  label, value, onChange, placeholder, editing, onEditToggle, multiline,
}: {
  label: string;
  value: string;
  onChange: (v: string) => void;
  placeholder: string;
  editing: boolean;
  onEditToggle: () => void;
  multiline?: boolean;
}) {
  const isEmpty = !value.trim();

  return (
    <div className="space-y-1">
      <div className="flex items-center justify-between">
        <label className="text-xs font-medium text-muted-foreground">{label}</label>
        <button
          onClick={onEditToggle}
          className="text-xs text-primary hover:underline"
        >
          {editing ? '完成' : '编辑'}
        </button>
      </div>
      {editing ? (
        multiline ? (
          <Textarea
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            rows={2}
            className="resize-none text-sm"
            autoFocus
          />
        ) : (
          <Input
            value={value}
            onChange={(e) => onChange(e.target.value)}
            placeholder={placeholder}
            className="h-8 text-sm"
            autoFocus
          />
        )
      ) : (
        <div
          onClick={onEditToggle}
          className={cn(
            'p-2 rounded-lg text-sm cursor-pointer transition-colors min-h-[36px]',
            isEmpty
              ? 'bg-muted text-muted-foreground italic'
              : 'bg-secondary/50 text-foreground hover:bg-secondary/70'
          )}
        >
          {isEmpty ? placeholder : value}
        </div>
      )}
    </div>
  );
}

// ====== Helper: convert FormData to VisitCard ======
export function formDataToCard(formData: {
  symptomDescription: string;
  bodyParts: string[];
  startTime: string;
  isOngoing: string;
  medication: string;
  allergies: string;
  medicalHistory: string;
}): VisitCard {
  const card = createEmptyCard();
  const labels = getBodyPartLabels(formData.bodyParts);

  // If there are body parts, create one symptom per part
  if (formData.bodyParts.length > 0) {
    card.symptoms = formData.bodyParts.map((partId, i) => ({
      id: crypto.randomUUID(),
      bodyPart: partId,
      bodyPartLabel: labels[i] || partId,
      description: formData.symptomDescription,
      startTime: formData.startTime,
      isOngoing: formData.isOngoing,
    }));
  } else if (formData.symptomDescription.trim()) {
    // Single symptom without body part
    card.symptoms = [{
      id: crypto.randomUUID(),
      bodyPart: '',
      bodyPartLabel: '',
      description: formData.symptomDescription,
      startTime: formData.startTime,
      isOngoing: formData.isOngoing,
    }];
  }

  card.medication = formData.medication;
  card.allergies = formData.allergies;
  card.medicalHistory = formData.medicalHistory;
  card.title = new Date().toLocaleDateString('zh-CN') + ' 就诊记录';

  return card;
}
