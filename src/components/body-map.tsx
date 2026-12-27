'use client';

import { cn } from '@/lib/utils';

interface BodyMapProps {
  selectedParts: string[];
  onToggle: (part: string) => void;
}

const bodyParts = [
  { id: 'head', label: '头部', x: 100, y: 28, rx: 22, ry: 26 },
  { id: 'neck', label: '颈部', x: 100, y: 62, rx: 10, ry: 8 },
  { id: 'chest', label: '胸部', x: 100, y: 95, rx: 28, ry: 20 },
  { id: 'abdomen', label: '腹部', x: 100, y: 130, rx: 24, ry: 18 },
  { id: 'left-arm', label: '左臂', x: 55, y: 100, rx: 10, ry: 30 },
  { id: 'right-arm', label: '右臂', x: 145, y: 100, rx: 10, ry: 30 },
  { id: 'left-leg', label: '左腿', x: 82, y: 185, rx: 12, ry: 38 },
  { id: 'right-leg', label: '右腿', x: 118, y: 185, rx: 12, ry: 38 },
  { id: 'back', label: '背部/腰部', x: 170, y: 110, rx: 14, ry: 22 },
];

export function BodyMap({ selectedParts, onToggle }: BodyMapProps) {
  return (
    <div className="flex flex-col items-center gap-3">
      <p className="text-sm text-muted-foreground">点击选择不适部位（可多选）</p>
      <div className="relative">
        <svg
          viewBox="0 0 200 260"
          className="w-48 h-64"
          aria-label="人体部位选择图"
        >
          {/* Body outline - simple silhouette */}
          <g opacity="0.15" fill="currentColor" className="text-foreground">
            {/* Head */}
            <ellipse cx="100" cy="28" rx="18" ry="22" />
            {/* Neck */}
            <rect x="93" y="48" width="14" height="14" rx="4" />
            {/* Torso */}
            <path d="M72 62 Q70 62 68 70 L60 140 Q58 155 72 158 L80 160 L80 162 Q78 165 80 168 L120 168 Q122 165 120 162 L120 160 L128 158 Q142 155 140 140 L132 70 Q130 62 128 62 Z" />
            {/* Left arm */}
            <path d="M68 70 Q55 72 48 90 L42 130 Q40 140 46 142 L52 140 L58 100 Q60 85 68 78 Z" />
            {/* Right arm */}
            <path d="M132 70 Q145 72 152 90 L158 130 Q160 140 154 142 L148 140 L142 100 Q140 85 132 78 Z" />
            {/* Left leg */}
            <path d="M80 162 L76 230 Q75 245 82 248 L90 248 Q94 245 92 230 L96 168 Z" />
            {/* Right leg */}
            <path d="M120 162 L124 230 Q125 245 118 248 L110 248 Q106 245 108 230 L104 168 Z" />
          </g>

          {/* Clickable regions */}
          {bodyParts.map((part) => {
            const isSelected = selectedParts.includes(part.id);
            return (
              <g key={part.id}>
                <ellipse
                  cx={part.x}
                  cy={part.y}
                  rx={part.rx}
                  ry={part.ry}
                  className={cn(
                    'cursor-pointer transition-all duration-200',
                    isSelected
                      ? 'fill-primary/30 stroke-primary stroke-2'
                      : 'fill-transparent stroke-transparent hover:fill-primary/10 hover:stroke-primary/30 hover:stroke-1'
                  )}
                  onClick={() => onToggle(part.id)}
                />
                <text
                  x={part.x}
                  y={part.y + 1}
                  textAnchor="middle"
                  dominantBaseline="middle"
                  className={cn(
                    'text-[8px] pointer-events-none select-none transition-colors duration-200',
                    isSelected ? 'fill-primary font-medium' : 'fill-muted-foreground'
                  )}
                >
                  {part.label}
                </text>
              </g>
            );
          })}
        </svg>
      </div>
      {selectedParts.length > 0 && (
        <div className="flex flex-wrap gap-1.5 justify-center">
          {selectedParts.map((partId) => {
            const part = bodyParts.find((p) => p.id === partId);
            return part ? (
              <button
                key={partId}
                onClick={() => onToggle(partId)}
                className="text-xs px-2 py-0.5 rounded-full bg-primary/10 text-primary border border-primary/20 hover:bg-primary/20 transition-colors"
              >
                {part.label} x
              </button>
            ) : null;
          })}
        </div>
      )}
    </div>
  );
}

export function getBodyPartLabels(ids: string[]): string[] {
  return ids
    .map((id) => bodyParts.find((p) => p.id === id)?.label)
    .filter((l): l is string => !!l);
}
