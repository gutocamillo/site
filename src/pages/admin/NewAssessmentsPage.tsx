// NewAssessmentsPage.tsx — versão corrigida
import React, { useEffect, useMemo, useState, useRef } from 'react';
import {
  collection,
  addDoc,
  onSnapshot,
  query,
  orderBy,
  where,
  Timestamp,
  getDocs,
} from 'firebase/firestore';
import { db } from '../../config/firebase';
import { useAuth } from '../../context/AuthContext';
import {
  PlusCircle,
  Grid,
  List,
  Search,
  Stethoscope,
  Calendar,
  Save,
  X,
  Download,
  ChevronLeft,
  ChevronRight,
  Check,
  Info,
  Play,
  Pause,
  RotateCcw,
  Minus,
  Plus,
  FileText,
  Heart,
  Activity,
  TrendingUp,
} from 'lucide-react';
import { toast } from 'react-toastify';
import { format } from 'date-fns';
import { ptBR } from 'date-fns/locale';

type Role = 'admin' | 'doctor' | 'patient' | string;

interface Patient {
  id: string;
  prontuario?: string;
  nome?: string;
  sobrenome?: string;
}

export interface Assessment {
  id: string;
  patientId: string;
  patientName: string;
  doctorId?: string;
  doctorName?: string;
  type: string;
  tests?: string[];
  datetime: string;
  notes?: string;
  createdAt: Timestamp;
  createdBy?: string;
  data?: Record<string, any>;
}

const TEST_TYPES: { value: string; label: string }[] = [
  { value: 'CAT', label: 'Questionário CAT' },
  { value: 'mMRC', label: 'Escala mMRC' },
  { value: 'PFSDQ-M', label: 'PFSDQ-M (Status Funcional e Dispneia)' },
  { value: 'TC6', label: 'Teste de Caminhada de 6 minutos (TC6)' },
  { value: '5xSTS', label: 'Sentar-Levantar 5x' },
  { value: 'HADS', label: 'HADS (Ansiedade/Depressão)' },
  { value: 'PIMAX_SINDEX', label: 'PImax e S-Index' },
  { value: 'SGRQ', label: 'Saint George (SGRQ)' },
  { value: 'LCADL', label: 'LCADL' },
];

// ===================== CAT =====================
interface CatTestProps {
  initial?: number[];
  onPrev?: () => void;
  onCancel?: () => void;
  onNext: (result: { answers: number[]; total: number }) => void;
}
const CAT_QUESTIONS: { left: string; right: string }[] = [
  { left: 'Nunca tenho tosse', right: 'Tenho tosse o tempo todo' },
  { left: 'Não tenho nenhum catarro (secreção) no peito', right: 'O meu peito está cheio de catarro (secreção)' },
  { left: 'Não sinto nenhuma pressão no peito', right: 'Sinto uma grande pressão no peito' },
  { left: 'Não sinto falta de ar quando subo uma ladeira ou um andar de escada', right: 'Sinto bastante falta de ar quando subo uma ladeira ou um andar de escada' },
  { left: 'Não sinto nenhuma limitação nas minhas atividades em casa', right: 'Sinto-me muito limitado nas minhas atividades em casa' },
  { left: 'Sinto-me confiante para sair de casa, apesar da minha doença pulmonar', right: 'Não me sinto nada confiante para sair de casa, por causa da minha doença pulmonar' },
  { left: 'Durmo profundamente', right: 'Não durmo profundamente devido à minha doença pulmonar' },
  { left: 'Tenho muita energia (disposição)', right: 'Não tenho nenhuma energia (disposição)' },
];
const CatTest: React.FC<CatTestProps> = ({ initial, onCancel, onNext }) => {
  const [answers, setAnswers] = useState<number[]>(initial ?? Array(8).fill(-1));
  const [step, setStep] = useState(0);
  const allAnswered = answers.every((a) => a >= 0);
  const total = answers.reduce((acc, cur) => (cur >= 0 ? acc + cur : acc), 0);
  const setAnswer = (idx: number, val: number) => {
    setAnswers((prev) => { const next = [...prev]; next[idx] = val; return next; });
  };
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 p-3 rounded-md bg-blue-50 text-blue-900">
        <Info className="w-5 h-5 mt-0.5" />
        <div>
          <p className="font-medium">COPD Assessment Test™ (CAT) — Português (Brasil)</p>
          <p className="text-sm opacity-90">Selecione 0–5 para cada item. Total 0–40.</p>
        </div>
      </div>

      <div className="p-4 border rounded-lg">
        <p className="font-medium mb-3">Item {step + 1} de 8</p>
        <div className="grid grid-cols-2 gap-4 text-sm mb-3">
          <div className="p-3 rounded-md bg-gray-50 border">{CAT_QUESTIONS[step].left}</div>
          <div className="p-3 rounded-md bg-gray-50 border text-right">{CAT_QUESTIONS[step].right}</div>
        </div>

        <div className="flex items-center justify-between gap-2">
          {Array.from({ length: 6 }).map((_, i) => (
            <label key={i} className={`flex-1 flex items-center justify-center border rounded-md px-3 py-3 cursor-pointer select-none text-lg ${answers[step] === i ? 'bg-blue-600 text-white' : 'bg-white hover:bg-gray-50'}`}>
              <input type="radio" className="hidden" name={`cat_q_${step}`} value={i} checked={answers[step] === i} onChange={() => setAnswer(step, i)} />
              {i}
            </label>
          ))}
        </div>

        <div className="flex items-center justify-between mt-4">
          <button type="button" className="inline-flex items-center px-3 py-2 rounded-md bg-gray-100 hover:bg-gray-200" onClick={() => setStep((s) => Math.max(0, s - 1))} disabled={step === 0}>
            <ChevronLeft className="w-4 h-4 mr-1" /> Anterior
          </button>
          <div className="text-sm text-gray-600">Selecionado: {answers[step] >= 0 ? answers[step] : '—'}</div>
          {step < 7 ? (
            <button type="button" className="inline-flex items-center px-3 py-2 rounded-md bg-blue-600 text-white hover:bg-blue-700" onClick={() => setStep((s) => Math.min(7, s + 1))} disabled={answers[step] < 0}>
              Próxima <ChevronRight className="w-4 h-4 ml-1" />
            </button>
          ) : (
            <button type="button" className="inline-flex items-center px-3 py-2 rounded-md bg-green-600 text-white hover:bg-green-700" onClick={() => allAnswered && onNext({ answers, total })} disabled={!allAnswered}>
              Concluir CAT <Check className="w-4 h-4 ml-1" />
            </button>
          )}
        </div>
      </div>

      <div className="flex items-center justify-between">
        <button type="button" className="text-sm text-gray-600 hover:text-gray-800" onClick={onCancel}>Cancelar</button>
        <div className="text-sm text-gray-700">Pontuação total: {total}</div>
      </div>
    </div>
  );
};

// ===================== mMRC =====================
interface MmrcTestProps { initial?: number; onCancel?: () => void; onNext: (result: { grade: number; description: string }) => void; }
const MMRC_ITEMS = [
  { grade: 1, text: 'Só sofre de falta de ar durante exercícios intensos.' },
  { grade: 2, text: 'Falta de ar ao andar apressado ou subir rampa leve.' },
  { grade: 3, text: 'Anda mais devagar que pares ou para ao andar devagar.' },
  { grade: 4, text: 'Para após <100 m ou alguns minutos.' },
  { grade: 5, text: 'Não sai de casa ou sente ao se vestir.' },
];
const MmrcTest: React.FC<MmrcTestProps> = ({ initial, onCancel, onNext }) => {
  const [selected, setSelected] = useState<number | null>(initial ?? null);
  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 p-3 rounded-md bg-blue-50 text-blue-900">
        <Info className="w-5 h-5 mt-0.5" />
        <div><p className="font-medium">Escala mMRC — Grau de dispnéia</p><p className="text-sm opacity-90">Selecione 1–5.</p></div>
      </div>
      <div className="space-y-2">
        {MMRC_ITEMS.map((it) => (
          <label key={it.grade} className={`flex gap-3 p-3 border rounded-md cursor-pointer ${selected === it.grade ? 'bg-blue-600 text-white border-blue-600' : 'bg-white hover:bg-gray-50'}`}>
            <input type="radio" className="mt-1" name="mmrc" checked={selected === it.grade} onChange={() => setSelected(it.grade)} />
            <div><div className="font-medium">Grau {it.grade}</div><div className="text-sm opacity-90">{it.text}</div></div>
          </label>
        ))}
      </div>
      <div className="flex items-center justify-between pt-2">
        <button type="button" className="text-sm text-gray-600 hover:text-gray-800" onClick={onCancel}>Cancelar</button>
        <button type="button" className="inline-flex items-center px-3 py-2 rounded-md bg-green-600 text-white disabled:opacity-50" disabled={selected == null} onClick={() => selected != null && onNext({ grade: selected, description: MMRC_ITEMS.find(i => i.grade === selected)!.text })}>
          Concluir mMRC <Check className="w-4 h-4 ml-1" />
        </button>
      </div>
    </div>
  );
};

// ===================== PFSDQ-M =====================
interface PFSDQMTestProps { onCancel?: () => void; onNext: (result: any) => void; }
const PFSDQ_ACTIVITIES = ['Escovar os cabelos','Levantar os braços acima da cabeça','Tomar banho','Lavar os cabelos','Vestir camisa','Preparar lanche','Andar em plano inclinado','Subir 3 degraus','Andar 3 metros','Andar em terrenos acidentados',];
const Scale0to10: React.FC<{name:string; value:number|null; onChange:(v:number|null)=>void;}> = ({ name, value, onChange }) => (
  <div className="min-w-0">
    <div className="grid grid-cols-6 sm:grid-cols-11 gap-1">
      {Array.from({ length: 11 }).map((_, i) => (
        <label key={i} className={`text-center text-sm px-2 py-1 border rounded cursor-pointer select-none ${value === i ? 'bg-blue-600 text-white border-blue-600' : 'bg-white hover:bg-gray-50'}`}>
          <input type="radio" className="sr-only" name={name} checked={value === i} onChange={() => onChange(i)} aria-label={`${name}-${i}`} />
          {i}
        </label>
      ))}
    </div>
    {value !== null && <button type="button" className="mt-2 text-xs text-gray-600 underline" onClick={() => onChange(null)}>Limpar</button>}
  </div>
);
const scoreFrom = (values: (number | null)[]) => {
  const ans = values.filter((v) => v !== null) as number[];
  if (!ans.length) return 0;
  const avg = ans.reduce((a, b) => a + b, 0) / ans.length;
  return Math.round(avg * 10);
};
const PFSDQMTest: React.FC<PFSDQMTestProps> = ({ onCancel, onNext }) => {
  const [dQ1, setDQ1] = useState<boolean | null>(null);
  const [dQ2, setDQ2] = useState<string>(''); const [dQ3, setDQ3] = useState<number | null>(null);
  const [dQ4, setDQ4] = useState<number | null>(null); const [dQ5, setDQ5] = useState<number | null>(null);
  const [dAct, setDAct] = useState<(number | null)[]>(Array(10).fill(null));
  const [fQ1, setFQ1] = useState<boolean | null>(null);
  const [fQ2, setFQ2] = useState<string>(''); const [fQ3, setFQ3] = useState<number | null>(null);
  const [fQ4, setFQ4] = useState<number | null>(null); const [fQ5, setFQ5] = useState<number | null>(null);
  const [fAct, setFAct] = useState<(number | null)[]>(Array(10).fill(null));
  const [chg, setChg] = useState<{ value: number | null; never: boolean }[]>(Array(10).fill(null).map(() => ({ value: null, never: false })));
  const [step, setStep] = useState<0 | 1 | 2>(0);
  const dyspneaScore = scoreFrom(dAct); const fatigueScore = scoreFrom(fAct); const changeScore = scoreFrom(chg.map((c) => (c.never ? null : c.value)));
  const total = dyspneaScore + fatigueScore + changeScore;
  const canFinish = true;

  return (
    <div className="space-y-4">
      <div className="flex items-start gap-2 p-3 rounded-md bg-blue-50 text-blue-900">
        <Info className="w-5 h-5 mt-0.5" />
        <div><p className="font-medium">PFSDQ-M — Status Funcional e Dispnéia</p><p className="text-sm opacity-90">Três domínios: Dispnéia, Fadiga, Mudança (0–100 cada; total 0–300).</p></div>
      </div>

      <div className="flex flex-wrap gap-2">
        {['Dispnéia', 'Fadiga', 'Mudança nas AVD'].map((t, i) => (
          <button key={t} type="button" className={`px-3 py-1 rounded-full text-sm border ${step === i ? 'bg-blue-600 text-white border-blue-600' : 'bg-gray-50 text-gray-700 border-gray-200'}`} onClick={() => setStep(i as 0 | 1 | 2)}>{t}</button>
        ))}
      </div>

      {step === 0 && (
        <div className="space-y-4">
          <h4 className="font-medium">Dispnéia — gerais</h4>
          <div className="grid md:grid-cols-2 gap-4">
            <label className="block"><span className="text-sm text-gray-700">1) Você já sentiu falta de ar?</span>
              <div className="mt-1 flex gap-3">
                <label className="flex items-center gap-1"><input type="radio" name="dQ1" checked={dQ1 === true} onChange={() => setDQ1(true)} /> Sim</label>
                <label className="flex items-center gap-1"><input type="radio" name="dQ1" checked={dQ1 === false} onChange={() => setDQ1(false)} /> Não</label>
              </div>
            </label>
            <label className="block"><span className="text-sm text-gray-700">2) Quantas vezes/mês falta de ar grave?</span>
              <input type="number" min={0} className="mt-1 w-full border rounded px-2 py-1" value={dQ2} onChange={(e) => setDQ2(e.target.value)} />
            </label>
            <div><span className="text-sm text-gray-700">3) Na maioria dos dias no último ano</span><Scale0to10 name="dQ3" value={dQ3} onChange={setDQ3} /></div>
            <div><span className="text-sm text-gray-700">4) Hoje</span><Scale0to10 name="dQ4" value={dQ4} onChange={setDQ4} /></div>
            <div className="md:col-span-2"><span className="text-sm text-gray-700">5) Na maioria das AVD</span><Scale0to10 name="dQ5" value={dQ5} onChange={setDQ5} /></div>
          </div>

          <h4 className="font-medium mt-4">Dispnéia — 10 atividades (0–10; em branco = nunca fez)</h4>
          <div className="grid gap-3 md:grid-cols-2">
            {PFSDQ_ACTIVITIES.map((act, i) => (
              <div key={i} className="p-2 border rounded">
                <div className="text-sm mb-1">{i + 1}. {act}</div>
                <Scale0to10 name={`dAct_${i}`} value={dAct[i]} onChange={(v) => setDAct((arr) => arr.map((x, idx) => (idx === i ? v : x)))} />
              </div>
            ))}
          </div>
          <div className="text-sm text-gray-700">Escore dispnéia: <span className="font-semibold">{dyspneaScore}</span> / 100</div>
        </div>
      )}

      {step === 1 && (
        <div className="space-y-4">
          <h4 className="font-medium">Fadiga — gerais</h4>
          <div className="grid md:grid-cols-2 gap-4">
            <label className="block"><span className="text-sm text-gray-700">1) Já se sentiu cansado/esgotado?</span>
              <div className="mt-1 flex gap-3">
                <label className="flex items-center gap-1"><input type="radio" name="fQ1" checked={fQ1 === true} onChange={() => setFQ1(true)} /> Sim</label>
                <label className="flex items-center gap-1"><input type="radio" name="fQ1" checked={fQ1 === false} onChange={() => setFQ1(false)} /> Não</label>
              </div>
            </label>
            <label className="block"><span className="text-sm text-gray-700">2) Quantas vezes/mês cansaço grave?</span>
              <input type="number" min={0} className="mt-1 w-full border rounded px-2 py-1" value={fQ2} onChange={(e) => setFQ2(e.target.value)} />
            </label>
            <div><span className="text-sm text-gray-700">3) Na maioria dos dias no último ano</span><Scale0to10 name="fQ3" value={fQ3} onChange={setFQ3} /></div>
            <div><span className="text-sm text-gray-700">4) Hoje</span><Scale0to10 name="fQ4" value={fQ4} onChange={setFQ4} /></div>
            <div className="md:col-span-2"><span className="text-sm text-gray-700">5) Na maioria das AVD</span><Scale0to10 name="fQ5" value={fQ5} onChange={setFQ5} /></div>
          </div>

          <h4 className="font-medium mt-4">Fadiga — 10 atividades</h4>
          <div className="grid gap-3 md:grid-cols-2">
            {PFSDQ_ACTIVITIES.map((act, i) => (
              <div key={i} className="p-2 border rounded">
                <div className="text-sm mb-1">{i + 1}. {act}</div>
                <Scale0to10 name={`fAct_${i}`} value={fAct[i]} onChange={(v) => setFAct((arr) => arr.map((x, idx) => (idx === i ? v : x)))} />
              </div>
            ))}
          </div>
          <div className="text-sm text-gray-700">Escore fadiga: <span className="font-semibold">{fatigueScore}</span> / 100</div>
        </div>
      )}

      {step === 2 && (
        <div className="space-y-4">
          <h4 className="font-medium">Mudança nas atividades</h4>
          <p className="text-sm text-gray-600">0=sem mudança; 1–3 pequena; 4–6 moderada; 7–9 extrema; 10=não faz mais. “Nunca estive envolvido” não entra no escore.</p>
          <div className="grid gap-3 md:grid-cols-2">
            {PFSDQ_ACTIVITIES.map((act, i) => (
              <div key={i} className="p-2 border rounded">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 mb-1">
                  <div className="text-sm">{i + 1}. {act}</div>
                  <label className="text-xs flex items-center gap-1">
                    <input type="checkbox" checked={chg[i].never} onChange={(e) => setChg((arr) => arr.map((x, idx) => idx === i ? { ...x, never: e.target.checked, value: e.target.checked ? null : x.value } : x))} />
                    Nunca estive envolvido
                  </label>
                </div>
                <Scale0to10 name={`chg_${i}`} value={chg[i].value} onChange={(v) => setChg((arr) => arr.map((x, idx) => (idx === i ? { ...x, value: v } : x)))} />
              </div>
            ))}
          </div>
          <div className="text-sm text-gray-700">Escore mudança: <span className="font-semibold">{changeScore}</span> / 100</div>
        </div>
      )}

      <div className="flex items-center justify-between pt-2">
        <button type="button" className="text-sm text-gray-600 hover:text-gray-800" onClick={onCancel}>Cancelar</button>
        <div className="text-sm text-gray-700">Parciais — Dispnéia: {dyspneaScore} | Fadiga: {fatigueScore} | Mudança: {changeScore} | Total: <span className="font-semibold">{total}</span></div>
        <button type="button" className="inline-flex items-center px-3 py-2 rounded-md bg-green-600 text-white disabled:opacity-50" disabled={!canFinish} onClick={() => onNext({
          dyspnea: { general: { q1: dQ1, q2_per_month: dQ2, q3: dQ3, q4: dQ4, q5: dQ5 }, activities: dAct, score: dyspneaScore },
          fatigue: { general: { q1: fQ1, q2_per_month: fQ2, q3: fQ3, q4: fQ4, q5: fQ5 }, activities: fAct, score: fatigueScore },
          change: { activities: chg, score: changeScore },
          total,
        })}>
          Concluir PFSDQ-M <Check className="w-4 h-4 ml-1" />
        </button>
      </div>
    </div>
  );
};

// ===================== Borg CR10 + TC6 =====================
const BORG_VALUES: number[] = [0, 0.5, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10];
const BORG_LABELS: { [k: number]: string } = { 0:'Nenhuma', 0.5:'Muito, muito leve', 1:'Muito leve', 2:'Leve', 3:'Moderada', 4:'Pouco intensa', 5:'Intensa', 6:'', 7:'Muito intensa', 8:'', 9:'Muito, muito intensa', 10:'Máxima' };
const BorgCR10: React.FC<{name:string; value:number|null; onChange:(v:number|null)=>void;}> = ({ name, value, onChange }) => (
  <div className="min-w-0">
    <div className="grid grid-cols-3 sm:grid-cols-6 lg:grid-cols-12 gap-1">
      {BORG_VALUES.map((v) => (
        <label key={v} className={`p-2 text-center border rounded cursor-pointer select-none ${value === v ? 'bg-blue-600 text-white border-blue-600' : 'bg-white hover:bg-gray-50'}`}>
          <input type="radio" className="sr-only" name={name} checked={value === v} onChange={() => onChange(v)} aria-label={`${name}-${v}`} />
          <div className="text-sm font-medium">{String(v).replace('.', ',')}</div>
          {BORG_LABELS[v] && <div className="text-[11px] leading-snug opacity-80">{BORG_LABELS[v]}</div>}
        </label>
      ))}
    </div>
    {value !== null && <button type="button" className="mt-2 text-xs text-gray-600 underline" onClick={() => onChange(null)}>Limpar</button>}
  </div>
);

// =====================
// TC6 (Teste de Caminhada de 6 minutos)
// =====================

interface TC6TestProps {
  onCancel?: () => void;
  onNext: (result: any) => void;
  attempt?: 1 | 2; // 1ª ou 2ª tentativa
}

const ENCOURAGEMENTS_PT: Record<number, string> = {
  1: 'Você está indo bem. Faltam 5 minutos.',
  2: 'Mantenha o bom trabalho. Faltam 4 minutos.',
  3: 'Você está indo bem. Metade do caminho.',
  4: 'Mantenha o bom trabalho. Restam apenas 2 minutos.',
  5: 'Você está indo bem. Falta apenas 1 minuto.',
  6: 'Por favor, pare onde estiver.'
};

const STOP_RESUME_MSG = 'Por favor, retome a caminhada assim que se sentir capaz.';
const pad = (n: number) => n.toString().padStart(2, '0');

const TC6Test: React.FC<TC6TestProps> = ({ onCancel, onNext, attempt = 1 }) => {
  const [corridor, setCorridor] = useState<number>(30);
  const [laps, setLaps] = useState<number>(0);
  const [partial, setPartial] = useState<number>(0);
  const [lastLap, setLastLap] = useState<number>(0);

  // Baseline
  const [hr0, setHr0] = useState<string>('');
  const [spo20, setSpo20] = useState<string>('');
  const [bp0s, setBp0s] = useState<string>('');
  const [bp0d, setBp0d] = useState<string>('');
  const [borgDy0, setBorgDy0] = useState<number | null>(null);
  const [borgFa0, setBorgFa0] = useState<number | null>(null);

  // Leituras por minuto
  const [perMin, setPerMin] = useState<
    { minute: number; hr: string; spo2: string; dist: string }[]
  >(Array.from({ length: 6 }, (_, i) => ({ minute: i + 1, hr: '', spo2: '', dist: '' })));

  // Finais
  const [hrEnd, setHrEnd] = useState<string>('');
  const [spo2End, setSpo2End] = useState<string>('');
  const [bpEndS, setBpEndS] = useState<string>('');
  const [bpEndD, setBpEndD] = useState<string>('');
  const [borgDyEnd, setBorgDyEnd] = useState<number | null>(null);
  const [borgFaEnd, setBorgFaEnd] = useState<number | null>(null);

  // distâncias e velocidades por minuto (computadas)
  const [perMinDist, setPerMinDist] = useState<number[]>(Array(6).fill(0));
  const [perMinSpeedKmh, setPerMinSpeedKmh] = useState<number[]>(Array(6).fill(0));

  // Timer
  const [running, setRunning] = useState<boolean>(false);
  const [elapsed, setElapsed] = useState<number>(0); // seconds
  const [startedAt, setStartedAt] = useState<string | null>(null);
  const [endedAt, setEndedAt] = useState<string | null>(null);

  const intervalRef = useRef<number | null>(null);
  const lastMinuteRef = useRef<number>(0);

  // Mensagens (incentivo / retomar)
  const [showEnc, setShowEnc] = useState<boolean>(false);
  const [encText, setEncText] = useState<string>('');
  const encTimeoutRef = useRef<number | null>(null);

  const totalMeters =
    laps * corridor +
    (Number.isFinite(partial) ? partial : 0) +
    (Number.isFinite(lastLap) ? lastLap : 0);

  const [patientStopped, setPatientStopped] = useState<boolean>(false);

  const mm = Math.floor(elapsed / 60);
  const ss = elapsed % 60;

  // Última SpO₂ conhecida (para lembrete de retomar a cada 30s)
  const currentSpO2 = useMemo(() => {
    const filled = perMin
      .filter((m) => m.spo2 !== '')
      .map((m) => ({ minute: m.minute, v: parseFloat(m.spo2) }))
      .sort((a, b) => b.minute - a.minute);
    if (filled.length) return filled[0].v;
    if (spo20 !== '') return parseFloat(spo20);
    return NaN;
  }, [perMin, spo20]);

  // >>> RESET TOTAL AO TROCAR A TENTATIVA (1ª ↔ 2ª)
  useEffect(() => {
    // timer
    setRunning(false);
    setElapsed(0);
    setStartedAt(null);
    setEndedAt(null);
    lastMinuteRef.current = 0;
    setShowEnc(false);
    setPatientStopped(false);

    // parâmetros do teste
    setCorridor(30);
    setLaps(0);
    setPartial(0);
    setLastLap(0);

    // baseline
    setHr0('');
    setSpo20('');
    setBp0s('');
    setBp0d('');
    setBorgDy0(null);
    setBorgFa0(null);

    // por minuto
    setPerMin(Array.from({ length: 6 }, (_, i) => ({ minute: i + 1, hr: '', spo2: '', dist: '' })));
    setPerMinDist(Array(6).fill(0));
    setPerMinSpeedKmh(Array(6).fill(0));

    // finais
    setHrEnd('');
    setSpo2End('');
    setBpEndS('');
    setBpEndD('');
    setBorgDyEnd(null);
    setBorgFaEnd(null);
  }, [attempt]);
  // <<< FIM DO RESET

  // Timer control
  useEffect(() => {
    if (running) {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      intervalRef.current = window.setInterval(() => {
        setElapsed((s) => s + 1);
      }, 1000) as unknown as number;
    }
    return () => {
      if (intervalRef.current) {
        window.clearInterval(intervalRef.current);
        intervalRef.current = null;
      }
    };
  }, [running]);

  // Eventos por minuto, mensagens e parada aos 6:00
  useEffect(() => {
    const currentMinute = Math.floor(elapsed / 60);

    // [1] Capturar distância e velocidade ao FECHAR cada minuto (1..6)
    if (elapsed > 0 && elapsed % 60 === 0 && currentMinute <= 6) {
      const idx = currentMinute - 1;
      const distNow = totalMeters; // metros acumulados até o final deste minuto

      // salva distância acumulada
      setPerMinDist((prev) => {
        const next = [...prev];
        next[idx] = distNow;
        return next;
      });

      // calcula velocidade média do minuto (delta / 1min -> km/h)
      const prevDist = idx > 0 ? perMinDist[idx - 1] : 0;
      const delta = Math.max(0, distNow - prevDist); // m naquele minuto
      const kmh = +(delta * 0.06).toFixed(2); // 1 min -> *0.06
      setPerMinSpeedKmh((prev) => {
        const next = [...prev];
        next[idx] = kmh;
        return next;
      });
    }

    // [2] Mensagens por minuto (somente se NÃO estiver parado)
    if (!patientStopped && elapsed > 0 && elapsed % 60 === 0 && currentMinute <= 6) {
      lastMinuteRef.current = currentMinute;
      const msg = ENCOURAGEMENTS_PT[currentMinute] || '';
      if (msg) {
        setEncText(msg);
        setShowEnc(true);
        if (encTimeoutRef.current) window.clearTimeout(encTimeoutRef.current);
        encTimeoutRef.current = window.setTimeout(() => setShowEnc(false), 5000) as unknown as number;
      }
    }

    // [3] Se o paciente parou, lembrar a cada 30s quando SpO₂ ≥ 85%
    if (
      patientStopped &&
      elapsed > 0 &&
      elapsed % 30 === 0 &&
      !Number.isNaN(currentSpO2) &&
      currentSpO2 >= 85 &&
      elapsed < 360
    ) {
      setEncText(STOP_RESUME_MSG);
      setShowEnc(true);
      if (encTimeoutRef.current) window.clearTimeout(encTimeoutRef.current);
      encTimeoutRef.current = window.setTimeout(() => setShowEnc(false), 5000) as unknown as number;
    }

    // [4] Parar em 6:00
    if (elapsed >= 360) {
      setRunning(false);
      if (!endedAt) setEndedAt(new Date().toISOString());
    }
  }, [elapsed, endedAt, patientStopped, currentSpO2, totalMeters, perMinDist]);

  useEffect(() => {
    return () => {
      if (intervalRef.current) window.clearInterval(intervalRef.current);
      if (encTimeoutRef.current) window.clearTimeout(encTimeoutRef.current);
    };
  }, []);

  const startTimer = () => {
    if (!startedAt) setStartedAt(new Date().toISOString());
    setRunning(true);
  };
  const pauseTimer = () => setRunning(false);
  const resetTimer = () => {
    setRunning(false);
    setElapsed(0);
    setStartedAt(null);
    setEndedAt(null);
    lastMinuteRef.current = 0;
    setShowEnc(false);
  };

  // Prefill finais com minuto 6 quando existir
  useEffect(() => {
    const m6 = perMin.find((m) => m.minute === 6);
    if (m6) {
      if (!hrEnd) setHrEnd(m6.hr);
      if (!spo2End) setSpo2End(m6.spo2);
    }
  }, [perMin, hrEnd, spo2End]);

  const setPerMinField = (idx: number, field: 'hr' | 'spo2', value: string) => {
    setPerMin((arr) => arr.map((x, i) => (i === idx ? { ...x, [field]: value } : x)));
  };

  const canFinish = true; // permitir finalizar mesmo que nem todos os campos estejam preenchidos

  const handleFinish = () => {
    const result = {
      corridorLength_m: corridor,
      laps,
      partial_meters: partial,
      last_lap_meters: lastLap,
      total_distance_m: totalMeters,
      baseline: {
        hr: hr0 || null,
        spo2: spo20 || null,
        bp: { sys: bp0s || null, dia: bp0d || null },
        borg: { dyspnea: borgDy0, fatigue: borgFa0 },
      },
      per_minute: perMin,
      per_minute_distance_m: perMinDist,
      per_minute_speed_kmh: perMinSpeedKmh,
      final: {
        hr: hrEnd || null,
        spo2: spo2End || null,
        bp: { sys: bpEndS || null, dia: bpEndD || null },
        borg: { dyspnea: borgDyEnd, fatigue: borgFaEnd },
      },
      timer: {
        elapsed_s: elapsed,
        completed: elapsed >= 360,
        startedAt,
        endedAt: endedAt || (elapsed >= 360 ? new Date().toISOString() : null),
      },
      finishedAt: new Date().toISOString(),
    };
    onNext(result);
  };

  return (
    <div className="space-y-4">
      {/* Barra de controle */}
      <div className="sticky top-0 z-10 bg-white/90 backdrop-blur border rounded-md p-3">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3 items-center">
          {/* Timer */}
          <div className="flex items-center gap-3">
            <div className="text-3xl font-mono font-semibold tabular-nums">
              {pad(5 - Math.floor((360 - elapsed) / 60))}:{pad(ss)}
              {attempt && (
                <span className="text-xs px-2 py-1 rounded-full bg-violet-100 text-violet-800 ml-2">
                  {attempt}º teste
                </span>
              )}
            </div>
            <div className="flex gap-2">
              {!running ? (
                <button
                  type="button"
                  onClick={startTimer}
                  className="inline-flex items-center px-3 py-2 rounded-md bg-green-600 text-white"
                >
                  <Play className="w-4 h-4 mr-1" /> Iniciar
                </button>
              ) : (
                <button
                  type="button"
                  onClick={pauseTimer}
                  className="inline-flex items-center px-3 py-2 rounded-md bg-yellow-500 text-white"
                >
                  <Pause className="w-4 h-4 mr-1" /> Pausar
                </button>
              )}
              <button
                type="button"
                onClick={resetTimer}
                className="inline-flex items-center px-3 py-2 rounded-md bg-gray-100 border"
              >
                <RotateCcw className="w-4 h-4 mr-1" /> Reset
              </button>
              <button
                type="button"
                onClick={() => setPatientStopped((p) => !p)}
                className={`inline-flex items-center px-3 py-2 rounded-md border ${
                  patientStopped
                    ? 'bg-rose-600 text-white border-rose-600'
                    : 'bg-white text-gray-700'
                }`}
                aria-pressed={patientStopped}
              >
                {patientStopped ? 'Paciente parado' : 'Paciente em movimento'}
              </button>
            </div>
          </div>

          {/* Corredor/última volta */}
          <div className="flex items-center gap-2">
            <label className="text-sm text-gray-700 whitespace-nowrap">Comprimento (m)</label>
            <input
              type="number"
              min={1}
              className="w-24 border rounded px-2 py-1"
              value={corridor}
              onChange={(e) => setCorridor(Math.max(1, Number(e.target.value || 0)))}
            />
            <label className="text-sm text-gray-700 ml-3 whitespace-nowrap">Última volta (m)</label>
            <input
              type="number"
              min={0}
              className="w-24 border rounded px-2 py-1"
              value={lastLap}
              onChange={(e) => setLastLap(Math.max(0, Number(e.target.value || 0)))}
            />
          </div>

          {/* Voltas */}
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-700">Voltas</span>
            <button
              type="button"
              className="p-2 rounded border"
              onClick={() => setLaps((v) => Math.max(0, v - 1))}
              aria-label="Diminuir voltas"
            >
              <Minus className="w-4 h-4" />
            </button>
            <div className="min-w-[3ch] text-center font-semibold">{laps}</div>
            <button
              type="button"
              className="p-2 rounded border"
              onClick={() => setLaps((v) => v + 1)}
              aria-label="Aumentar voltas"
            >
              <Plus className="w-4 h-4" />
            </button>
          </div>

          {/* Distância */}
          <div className="text-sm">
            <div className="text-gray-500">Distância total (m)</div>
            <div className="text-lg font-semibold tabular-nums">{totalMeters}</div>
          </div>
        </div>
      </div>

      {/* Pop-up de incentivo / retomar */}
      {showEnc && (
        <div className="fixed left-1/2 -translate-x-1/2 top-20 z-50">
          <div className="bg-blue-600 text-white px-4 py-2 rounded-lg shadow-lg">
            {encText}
          </div>
        </div>
      )}

      {/* Instruções padronizadas ao paciente */}
      <div className="p-4 border rounded-lg space-y-2 bg-gray-50">
        <div className="flex items-start gap-2 text-blue-900">
          <Info className="w-5 h-5 mt-0.5" />
          <div>
            <div className="font-medium">Instruções ao paciente (antes de iniciar):</div>
          </div>
        </div>
        <ul className="list-disc pl-6 text-sm text-gray-800 space-y-1">
          <li>A meta deste teste é caminhar o mais longe possível por 6 minutos.</li>
          <li>Você caminhará por este corredor, entre as marcações, tantas vezes quanto conseguir em 6 minutos.</li>
          <li>Eu avisarei a cada minuto que passar e, aos 6 minutos, pedirei para você parar onde estiver.</li>
          <li>
            Seis minutos é bastante tempo para caminhar, então você fará esforço. Você pode diminuir o ritmo,
            parar e descansar se necessário, mas, por favor, retome a caminhada assim que for capaz.
          </li>
          <li>
            Lembre-se de que o objetivo é caminhar <strong>o mais longe possível</strong> por 6 minutos, mas não corra nem trote.
          </li>
          <li>Você tem alguma dúvida?</li>
        </ul>
      </div>

      {/* Baseline */}
      <div className="p-4 border rounded-lg space-y-3">
        <div className="flex items-start gap-2 text-blue-900 bg-blue-50 p-3 rounded">
          <Info className="w-5 h-5 mt-0.5" />
          <div>
            <div className="font-medium">Medidas iniciais</div>
            <div className="text-sm opacity-90">Registre sinais vitais e escalas antes de iniciar o cronômetro.</div>
          </div>
        </div>
        <div className="grid md:grid-cols-4 gap-3">
          <label className="block text-sm">
            FC inicial (bpm)
            <input className="mt-1 w-full border rounded px-2 py-1" value={hr0} onChange={(e) => setHr0(e.target.value)} />
          </label>
          <label className="block text-sm">
            SpO₂ inicial (%)
            <input className="mt-1 w-full border rounded px-2 py-1" value={spo20} onChange={(e) => setSpo20(e.target.value)} />
          </label>
          <label className="block text-sm">
            PA sistólica inicial (mmHg)
            <input className="mt-1 w-full border rounded px-2 py-1" value={bp0s} onChange={(e) => setBp0s(e.target.value)} />
          </label>
          <label className="block text-sm">
            PA diastólica inicial (mmHg)
            <input className="mt-1 w-full border rounded px-2 py-1" value={bp0d} onChange={(e) => setBp0d(e.target.value)} />
          </label>
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          <div>
            <div className="text-sm text-gray-700 mb-1">Borg Dispneia (CR10) — inicial</div>
            <BorgCR10 name="borgDy0" value={borgDy0} onChange={setBorgDy0} />
          </div>
          <div>
            <div className="text-sm text-gray-700 mb-1">Borg Fadiga (CR10) — inicial</div>
            <BorgCR10 name="borgFa0" value={borgFa0} onChange={setBorgFa0} />
          </div>
        </div>
      </div>

      {/* Leituras por minuto */}
      <div className="p-4 border rounded-lg space-y-3">
        <div className="font-medium">Registros a cada minuto</div>
        <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-6 gap-3">
          {perMin.map((m, idx) => (
            <div key={m.minute} className="border rounded p-2">
              <div className="text-sm font-medium">{m.minute}º minuto</div>
              <label className="block text-xs mt-1">
                FC (bpm)
                <input
                  className="mt-1 w-full border rounded px-2 py-1"
                  value={m.hr}
                  onChange={(e) => setPerMinField(idx, 'hr', e.target.value)}
                />
              </label>
              <label className="block text-xs mt-2">
                SpO₂ (%)
                <input
                  className="mt-1 w-full border rounded px-2 py-1"
                  value={m.spo2}
                  onChange={(e) => setPerMinField(idx, 'spo2', e.target.value)}
                />
              </label>
              <div className="text-xs mt-2">
                Vel. média (km/h):{' '}
                <span className="font-semibold">
                  {elapsed >= m.minute * 60 ? (perMinSpeedKmh[idx] ?? 0).toFixed(2) : '—'}
                </span>
              </div>
            </div>
          ))}
        </div>
      </div>

      {/* Medidas finais */}
      <div className="p-4 border rounded-lg space-y-3">
        <div className="font-medium">Medidas finais (imediatamente após 6:00)</div>
        <div className="grid md:grid-cols-4 gap-3">
          <label className="block text-sm">
            FC final (bpm)
            <input
              className="mt-1 w-full border rounded px-2 py-1"
              value={hrEnd}
              onChange={(e) => setHrEnd(e.target.value)}
              placeholder={perMin[5]?.hr || ''}
            />
          </label>
          <label className="block text-sm">
            SpO₂ final (%)
            <input
              className="mt-1 w-full border rounded px-2 py-1"
              value={spo2End}
              onChange={(e) => setSpo2End(e.target.value)}
              placeholder={perMin[5]?.spo2 || ''}
            />
          </label>
          <label className="block text-sm">
            PA sistólica final (mmHg)
            <input className="mt-1 w-full border rounded px-2 py-1" value={bpEndS} onChange={(e) => setBpEndS(e.target.value)} />
          </label>
          <label className="block text-sm">
            PA diastólica final (mmHg)
            <input className="mt-1 w-full border rounded px-2 py-1" value={bpEndD} onChange={(e) => setBpEndD(e.target.value)} />
          </label>
        </div>
        <div className="grid md:grid-cols-2 gap-3">
          <div>
            <div className="text-sm text-gray-700 mb-1">Borg Dispneia (CR10) — final</div>
            <BorgCR10 name="borgDyEnd" value={borgDyEnd} onChange={setBorgDyEnd} />
          </div>
          <div>
            <div className="text-sm text-gray-700 mb-1">Borg Fadiga (CR10) — final</div>
            <BorgCR10 name="borgFaEnd" value={borgFaEnd} onChange={setBorgFaEnd} />
          </div>
        </div>
      </div>

      {/* Ações */}
      <div className="flex items-center justify-between pt-2">
        <button type="button" className="text-sm text-gray-600 hover:text-gray-800" onClick={onCancel}>
          Cancelar
        </button>
        <button
          type="button"
          className="inline-flex items-center px-3 py-2 rounded-md bg-green-600 text-white disabled:opacity-50"
          onClick={handleFinish}
          disabled={!canFinish}
        >
          Concluir TC6 <Check className="w-4 h-4 ml-1" />
        </button>
      </div>
    </div>
  );
};


// ===================== TestRunner (wizard) =====================
interface RunnerProps {
  tests: string[];
  onCancel: () => void;
  onFinish: (aggregated: Record<string, any>) => void;
}
const TestRunnerModal: React.FC<RunnerProps> = ({ tests, onCancel, onFinish }) => {
  const [idx, setIdx] = useState(0);
  const [results, setResults] = useState<Record<string, any>>({});
  const [tc6Attempt, setTc6Attempt] = useState<1 | 2>(1);
  const [tc6First, setTc6First] = useState<any | null>(null);

  const current = tests[idx];

  const handleNext = (res: any) => {
    const key = current;
    if (key === 'TC6') {
      if (tc6Attempt === 1) {
        setTc6First(res);
        setTc6Attempt(2); // prepara a 2ª tentativa
        return;           // fica no mesmo passo (TC6), agora com attempt=2
      }
      const combined = { attempt1: tc6First, attempt2: res };
      const nextResults = { ...results, [key]: combined };
      setTc6First(null);
      setTc6Attempt(1);
      if (idx < tests.length - 1) {
        setResults(nextResults);
        setIdx((i) => i + 1);
      } else {
        onFinish(nextResults);
      }
      return;
    }
    const nextResults = { ...results, [key]: res };
    if (idx < tests.length - 1) {
      setResults(nextResults);
      setIdx((i) => i + 1);
    } else {
      onFinish(nextResults);
    }
  };

  return (
    <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-5xl mx-4 max-h-[90vh] flex flex-col">
        <div className="flex items-center justify-between px-6 py-4 border-b sticky top-0 bg-white z-10">
          <div className="flex items-center gap-2">
            <span className="text-sm text-gray-500">Passo {idx + 1} de {tests.length}</span>
            <span className="text-gray-900 font-semibold">— {current}</span>
          </div>
          <button className="text-gray-400 hover:text-gray-600" onClick={onCancel}>
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-6 overflow-y-auto flex-1">
          {current === 'CAT' && (
            <CatTest
              onCancel={onCancel}
              onNext={(res) => handleNext({ ...res, finishedAt: new Date().toISOString() })}
            />
          )}
          {current === 'mMRC' && (
            <MmrcTest
              onCancel={onCancel}
              onNext={(res) => handleNext({ ...res, finishedAt: new Date().toISOString() })}
            />
          )}
          {current === 'PFSDQ-M' && (
            <PFSDQMTest
              onCancel={onCancel}
              onNext={(res) => handleNext({ ...res, finishedAt: new Date().toISOString() })}
            />
          )}
          {current === 'TC6' && (
            <TC6Test
              key={`TC6-${tc6Attempt}`} // <- força remontagem entre 1ª e 2ª tentativa
              attempt={tc6Attempt}
              onCancel={onCancel}
              onNext={(res) => handleNext({ ...res, finishedAt: new Date().toISOString() })}
            />
          )}
        </div>
      </div>
    </div>
  );
};

// ===================== Página principal =====================
const extractTextFromHTML = (html: string) => html.replace(/<[^>]+>/g, ' ').replace(/\s+/g, ' ').trim();

const NewAssessmentsPage: React.FC = () => {
  const { user } = useAuth();
  const role: Role = (user as any)?.role || 'admin';

  const [isLoading, setIsLoading] = useState(true);
  const [assessments, setAssessments] = useState<Assessment[]>([]);
  const [viewMode, setViewMode] = useState<'cards' | 'table'>('cards');
  const [search, setSearch] = useState('');

  const [showModal, setShowModal] = useState(false);
  const [patients, setPatients] = useState<Patient[]>([]);
  const [form, setForm] = useState({ patientId: '', datetime: new Date().toISOString().slice(0, 16), notes: '', selectedTests: [] as string[] });

  const [showRunner, setShowRunner] = useState(false);

  const [resultViewer, setResultViewer] = useState<{ open: boolean; assessment: Assessment | null; }>({ open: false, assessment: null });
  const openResult = (a: Assessment) => setResultViewer({ open: true, assessment: a });
  const closeResult = () => setResultViewer({ open: false, assessment: null });

  const [showEvaluationModal, setShowEvaluationModal] = useState(false);
  const [selectedEvaluation, setSelectedEvaluation] = useState<any>(null);
  const [evaluationResults, setEvaluationResults] = useState<any[]>([]);
  const [loadingEvaluation, setLoadingEvaluation] = useState(false);

  const loadEvaluationResults = async (patientId: string) => {
    try {
      setLoadingEvaluation(true);
      const prontuarioQuery = query(collection(db, 'prontuario'), orderBy('created', 'desc'));
      const unsubscribe = onSnapshot(prontuarioQuery, (snapshot) => {
        const results: any[] = [];
        snapshot.forEach((doc) => {
          const data = doc.data();
          if (data.paciente_id === patientId || data.patient_id === patientId) {
            results.push({ id: doc.id, ...data });
          }
        });
        setEvaluationResults(results);
        setLoadingEvaluation(false);
      });
      return unsubscribe;
    } catch (error) {
      console.error('Erro ao carregar resultados de avaliação:', error);
      toast.error('Erro ao carregar resultados de avaliação');
      setLoadingEvaluation(false);
    }
  };

  const openEvaluationModal = async (patient: Patient) => {
    setSelectedEvaluation(patient);
    setShowEvaluationModal(true);
    await loadEvaluationResults(patient.id);
  };

  const formatEvaluationValue = (value: any): string => {
    if (value === null || value === undefined || value === '') return 'Não informado';
    if (typeof value === 'number') return value.toString();
    if (typeof value === 'string') {
      if (value.includes('<') && value.includes('>')) return extractTextFromHTML(value);
      return value;
    }
    return String(value);
  };

  const renderEvaluationField = (label: string, value: any, unit?: string) => {
    const formattedValue = formatEvaluationValue(value);
    return (
      <div className="flex justify-between items-center py-2 border-b border-gray-100">
        <span className="text-sm text-gray-600">{label}:</span>
        <span className="text-sm font-medium text-gray-900">{formattedValue}{unit ? ` ${unit}` : ''}</span>
      </div>
    );
  };

  useEffect(() => {
    const loadPatients = async () => {
      try {
        const snap = await getDocs(query(collection(db, 'cadastro_de_pacientes')));
        const list: Patient[] = snap.docs.map((d) => {
          const x = d.data() as any;
          return { id: d.id, prontuario: x.prontu_x00c1_rio, nome: x.nome, sobrenome: x.sobrenome };
        });
        list.sort((a, b) => `${a.nome || ''} ${a.sobrenome || ''}`.localeCompare(`${b.nome || ''} ${b.sobrenome || ''}`, 'pt-BR'));
        setPatients(list);
      } catch (e) {
        console.error(e);
        toast.error('Erro ao carregar pacientes');
      }
    };
    loadPatients();
  }, []);

  useEffect(() => {
    if (!user) return;
    setIsLoading(true);
    const base = collection(db, 'avaliacoes');
    let qRef: any;
    if (role === 'admin') qRef = query(base, orderBy('createdAt', 'desc'));
    else if (role === 'doctor') qRef = query(base, where('doctorId', '==', (user as any).uid), orderBy('createdAt', 'desc'));
    else if (role === 'patient') qRef = query(base, where('patientId', '==', (user as any).uid), orderBy('createdAt', 'desc'));
    else qRef = query(base, orderBy('createdAt', 'desc'));

    const unsub = onSnapshot(qRef, (snap) => {
      const list: Assessment[] = snap.docs.map((d) => {
        const x = d.data() as any;
        return { id: d.id, patientId: x.patientId, patientName: x.patientName || '', doctorId: x.doctorId, doctorName: x.doctorName, type: x.type, tests: x.tests || undefined, datetime: x.datetime, notes: x.notes || '', createdAt: x.createdAt, createdBy: x.createdBy, data: x.data || {}, };
      });
      setAssessments(list);
      setIsLoading(false);
    }, (err) => {
      console.error(err);
      toast.error('Erro ao carregar avaliações');
      setIsLoading(false);
    });
    return () => unsub();
  }, [user, role]);

  const selectedPatient = useMemo(() => patients.find((p) => p.id === form.patientId), [patients, form.patientId]);
  const patientDisplay = (p?: Patient) => p ? `${p.prontuario ? p.prontuario + ' - ' : ''}${p.nome || ''} ${p.sobrenome || ''}`.trim() : '';
  const resetForm = () => setForm({ patientId: '', datetime: new Date().toISOString().slice(0, 16), notes: '', selectedTests: [] });

  const filtered = useMemo(() => {
    const s = search.trim().toLowerCase();
    if (!s) return assessments;
    return assessments.filter((a) => (a.patientName || '').toLowerCase().includes(s) || (a.type || '').toLowerCase().includes(s) || (a.tests?.join('+') || '').toLowerCase().includes(s));
  }, [assessments, search]);

  const toggleTest = (value: string) => setForm((f) => {
    const exists = f.selectedTests.includes(value);
    return { ...f, selectedTests: exists ? f.selectedTests.filter((v) => v !== value) : [...f.selectedTests, value] };
  });
  const runnableTests = (tests: string[]) => tests.filter((t) => ['CAT', 'mMRC', 'PFSDQ-M', 'TC6'].includes(t));

  const handleStartRunner = () => {
    if (!form.patientId) return toast.error('Selecione um paciente');
    if (!form.selectedTests.length) return toast.error('Selecione pelo menos um teste');
    const run = runnableTests(form.selectedTests);
    if (run.length === 0) return toast.warn('Os testes selecionados ainda não estão implementados nesta tela.');
    if (run.length < form.selectedTests.length) toast.info('Alguns testes selecionados ainda não estão implementados e serão ignorados.');
    setShowRunner(true);
  };

  const handleFinishRunner = async (aggregated: Record<string, any>) => {
    if (!user) return;
    try {
      const patient = selectedPatient;
      const tests = runnableTests(form.selectedTests);
      const kind = tests.length > 1 ? 'MULTI' : tests[0] || 'CAT';

      await addDoc(collection(db, 'avaliacoes'), {
        patientId: form.patientId,
        patientName: patientDisplay(patient),
        doctorId: role === 'doctor' ? (user as any).uid : (user as any)?.uid || null,
        doctorName: ((user as any)?.displayName as string) || 'Profissional',
        type: kind,
        tests,
        datetime: form.datetime,
        notes: form.notes,
        createdAt: Timestamp.now(),
        createdBy: (user as any).uid,
        data: aggregated,
      });

      toast.success('Avaliação cadastrada!');
      setShowRunner(false);
      setShowModal(false);
      resetForm();
    } catch (e) {
      console.error(e);
      toast.error('Erro ao salvar avaliação');
    }
  };

  const exportCSV = () => {
    if (filtered.length === 0) return toast.info('Nada para exportar');
    const headers = ['Paciente', 'Testes', 'Data/Hora', 'Profissional', 'Observações'];
    const rows = filtered.map((a) => [a.patientName || '-', (a.tests?.join('+') || a.type || '-'), a.datetime, a.doctorName || '-', (a.notes || '').replaceAll('\n', ' ').replaceAll('\r', ' ')]);
    const csv = [headers, ...rows].map((r) => r.map((c) => `"${String(c).replace(/"/g, '""')}"`).join(',')).join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a'); a.href = url; a.download = `avaliacoes_${new Date().toISOString().slice(0, 10)}.csv`; a.click(); URL.revokeObjectURL(url);
  };

  return (
    <div className="space-y-6">
      {/* Header */}
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-3">
        <div>
          <h2 className="text-2xl font-bold text-gray-900">Avaliações (novo)</h2>
          <p className="text-gray-600">Cadastre e aplique múltiplos testes em sequência (wizard).</p>
        </div>
        <div className="flex gap-2">
          <button onClick={() => setShowModal(true)} className="inline-flex items-center px-4 py-2 bg-primary-600 text-white rounded-md hover:bg-primary-700"><PlusCircle className="w-4 h-4 mr-2" /> Cadastrar avaliação</button>
          <button onClick={() => setViewMode(viewMode === 'cards' ? 'table' : 'cards')} className="inline-flex items-center px-4 py-2 bg-gray-100 text-gray-700 rounded-md hover:bg-gray-200">
            {viewMode === 'cards' ? (<><List className="w-4 h-4 mr-2" /> Tabela</>) : (<><Grid className="w-4 h-4 mr-2" /> Cards</>)}
          </button>
          <button onClick={exportCSV} className="inline-flex items-center px-4 py-2 bg-green-600 text-white rounded-md hover:bg-green-700"><Download className="w-4 h-4 mr-2" /> Exportar CSV</button>
        </div>
      </div>

      {/* Busca */}
      <div className="bg-white rounded-lg shadow-sm border p-4">
        <div className="relative">
          <Search className="absolute left-3 top-1/2 -translate-y-1/2 text-gray-400 w-5 h-5" />
          <input className="w-full pl-10 pr-4 py-2 border rounded-md focus:ring-2 focus:ring-primary-500 focus:border-transparent" placeholder="Buscar por paciente, tipo ou teste..." value={search} onChange={(e) => setSearch(e.target.value)} />
        </div>
      </div>

      {/* Lista */}
      {isLoading ? (
        <div className="flex justify-center items-center h-48"><div className="animate-spin rounded-full h-12 w-12 border-b-2 border-primary-600" /></div>
      ) : filtered.length === 0 ? (
        <div className="text-center text-gray-500">Nenhuma avaliação encontrada.</div>
      ) : viewMode === 'cards' ? (
        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {filtered.map((a) => (
            <div key={a.id} className="bg-white border rounded-lg p-5 shadow-sm hover:shadow-md transition">
              <div className="flex justify-between items-start">
                <div>
                  <h3 className="text-lg font-semibold">{a.patientName || 'Paciente'}</h3>
                  <p className="text-sm text-gray-600">{a.tests?.length ? a.tests.join(' + ') : a.type}</p>
                </div>
              </div>
              <div className="mt-4 space-y-2 text-sm">
                <div className="flex items-center gap-2"><Calendar className="w-4 h-4 text-blue-600" /><span>{new Date(a.datetime).toLocaleString('pt-BR')}</span></div>
                <div className="flex items-center gap-2"><Stethoscope className="w-4 h-4 text-green-600" /><span>{a.doctorName || '-'}</span></div>
                {a.notes && (<div className="bg-gray-50 rounded p-2 text-gray-700">{a.notes.length > 140 ? a.notes.slice(0, 140) + '…' : a.notes}</div>)}
                <div className="pt-2">
                  <button type="button" onClick={() => openResult(a)} className="inline-flex items-center px-3 py-1.5 rounded-md border text-sm hover:bg-gray-50" title="Visualizar resultado">
                    Ver resultado
                  </button>
                </div>
              </div>
            </div>
          ))}
        </div>
      ) : (
        <div className="bg-white rounded-lg shadow-sm border overflow-x-auto">
          <table className="min-w-full">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Paciente</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Testes</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Data/Hora</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Profissional</th>
                <th className="px-4 py-2 text-left text-xs font-medium text-gray-500 uppercase">Observações</th>
              </tr>
            </thead>
            <tbody>
              {filtered.map((a) => (
                <tr key={a.id} className="border-t">
                  <td className="px-4 py-2">{a.patientName || '-'}</td>
                  <td className="px-4 py-2">{a.tests?.length ? a.tests.join(' + ') : a.type}</td>
                  <td className="px-4 py-2">{new Date(a.datetime).toLocaleString('pt-BR')}</td>
                  <td className="px-4 py-2">{a.doctorName || '-'}</td>
                  <td className="px-4 py-2">{a.notes || '-'}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modal de nova avaliação */}
      {showModal && (
        <div className="fixed inset-0 bg-black/50 flex items-center justify-center z-50">
          <div className="bg-white rounded-lg shadow-xl w-full max-w-2xl mx-4">
            <div className="flex items-center justify-between px-6 py-4 border-b">
              <h3 className="text-lg font-semibold">Cadastrar avaliação</h3>
              <button className="text-gray-400 hover:text-gray-600" onClick={() => setShowModal(false)}><X className="w-5 h-5" /></button>
            </div>
            <div className="px-6 py-4 space-y-4">
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Paciente</label>
                <select className="w-full rounded-md border-gray-300 focus:ring-primary-500 focus:border-primary-500" value={form.patientId} onChange={(e) => setForm((f) => ({ ...f, patientId: e.target.value }))} required>
                  <option value="">Selecione...</option>
                  {patients.map((p) => (<option key={p.id} value={p.id}>{patientDisplay(p)}</option>))}
                </select>
              </div>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Data/Hora</label>
                  <input type="datetime-local" className="w-full rounded-md border-gray-300 focus:ring-primary-500 focus:border-primary-500" value={form.datetime} onChange={(e) => setForm((f) => ({ ...f, datetime: e.target.value }))} required />
                </div>
                <div>
                  <label className="block text-sm font-medium text-gray-700 mb-1">Testes (selecione 1+)</label>
                  <div className="grid grid-cols-1">
                    {TEST_TYPES.map((t) => (
                      <label key={t.value} className="flex items-center gap-2 py-1">
                        <input type="checkbox" checked={form.selectedTests.includes(t.value)} onChange={() => toggleTest(t.value)} />
                        <span className="text-sm">{t.label}</span>
                        {!['CAT', 'mMRC', 'PFSDQ-M', 'TC6'].includes(t.value) && (<span className="text-xs text-gray-400">(em breve)</span>)}
                      </label>
                    ))}
                  </div>
                </div>
              </div>
              <div>
                <label className="block text-sm font-medium text-gray-700 mb-1">Observações (opcional)</label>
                <textarea className="w-full rounded-md border-gray-300 focus:ring-primary-500 focus:border-primary-500" rows={4} value={form.notes} onChange={(e) => setForm((f) => ({ ...f, notes: e.target.value }))} />
              </div>
              <div className="flex items-center justify-end gap-3 pt-2">
                <button type="button" onClick={() => setShowModal(false)} className="px-4 py-2 text-sm font-medium text-gray-700 hover:text-gray-900">Cancelar</button>
                <button type="button" className="inline-flex items-center px-4 py-2 rounded-md text-sm font-medium text-white bg-primary-600 hover:bg-primary-700" onClick={handleStartRunner}><Save className="w-4 h-4 mr-2" /> Iniciar testes</button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Runner */}
      {showRunner && (
        <TestRunnerModal tests={runnableTests(form.selectedTests)} onCancel={() => setShowRunner(false)} onFinish={handleFinishRunner} />
      )}

      {/* Modal de Resultados de Avaliação (histórico) */}
      {showEvaluationModal && selectedEvaluation && (
        <div className="fixed inset-0 bg-black bg-opacity-50 flex items-center justify-center p-4 z-50">
          <div className="bg-white rounded-lg max-w-6xl w-full max-h-[90vh] overflow-y-auto">
            <div className="p-6">
              <div className="flex justify-between items-start mb-6">
                <div>
                  <h2 className="text-2xl font-bold text-gray-900">Avaliações — {selectedEvaluation.nome} {selectedEvaluation.sobrenome}</h2>
                  <p className="text-gray-600">Prontuário: {selectedEvaluation.prontu_x00c1_rio}</p>
                </div>
                <button onClick={() => { setShowEvaluationModal(false); setSelectedEvaluation(null); setEvaluationResults([]); }} className="text-gray-400 hover:text-gray-600"><X className="w-6 h-6" /></button>
              </div>

              {loadingEvaluation ? (
                <div className="flex justify-center items-center p-8">
                  <div className="animate-spin rounded-full h-8 w-8 border-b-2 border-blue-600"></div>
                  <span className="ml-3 text-gray-600">Carregando avaliações...</span>
                </div>
              ) : evaluationResults.length > 0 ? (
                <div className="space-y-6">
                  {evaluationResults.map((evaluation: any, index: number) => (
                    <div key={evaluation.id} className="bg-gray-50 rounded-lg p-6 border">
                      <div className="flex items-center justify-between mb-4">
                        <h3 className="text-lg font-semibold text-gray-900 flex items-center"><Stethoscope className="w-5 h-5 text-blue-600 mr-2" /> Avaliação #{index + 1}</h3>
                        <div className="text-sm text-gray-500">
                          {evaluation.created && format(evaluation.created.toDate ? evaluation.created.toDate() : new Date(evaluation.created), "dd/MM/yyyy 'às' HH:mm", { locale: ptBR })}
                        </div>
                      </div>

                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                        <div className="bg-white rounded-lg p-4">
                          <h4 className="font-medium text-gray-900 mb-3 flex items-center"><Heart className="w-4 h-4 text-red-500 mr-2" /> Sinais Vitais</h4>
                          <div className="space-y-1">
                            {renderEvaluationField('Pressão Arterial Sistólica', evaluation.press_x00e3_o_x0020_arterial_x0020_sist_x00f3_lica, 'mmHg')}
                            {renderEvaluationField('Pressão Arterial Diastólica', evaluation.press_x00e3_o_x0020_arterial_x0020_diast_x00f3_lica, 'mmHg')}
                            {renderEvaluationField('Frequência Cardíaca', evaluation.frequ_x00ea_ncia_x0020_card_x00ed_aca, 'bpm')}
                            {renderEvaluationField('Frequência Respiratória', evaluation.frequ_x00ea_ncia_x0020_respirat_x00f3_ria, 'rpm')}
                            {renderEvaluationField('Saturação O2', evaluation.satura_x00e7_x00e3_o_x0020_o2, '%')}
                            {renderEvaluationField('Temperatura', evaluation.temperatura, '°C')}
                          </div>
                        </div>

                        <div className="bg-white rounded-lg p-4">
                          <h4 className="font-medium text-gray-900 mb-3 flex items-center"><Activity className="w-4 h-4 text-green-500 mr-2" /> Teste de Caminhada 6min</h4>
                          <div className="space-y-1">
                            {renderEvaluationField('Distância Percorrida', evaluation.dist_x00e2_ncia_x0020_percorrida, 'm')}
                            {renderEvaluationField('Distância Predita', evaluation.dist_x00e2_ncia_x0020_predita, 'm')}
                            {renderEvaluationField('% do Predito', evaluation._x0025__x0020_do_x0020_predito, '%')}
                            {renderEvaluationField('FC Repouso', evaluation.fc_x0020_repouso, 'bpm')}
                            {renderEvaluationField('FC Máxima', evaluation.fc_x0020_m_x00e1_xima, 'bpm')}
                            {renderEvaluationField('FC 1min Recuperação', evaluation.fc_x0020_1min_x0020_recupera_x00e7_x00e3_o, 'bpm')}
                          </div>
                        </div>

                        <div className="bg-white rounded-lg p-4">
                          <h4 className="font-medium text-gray-900 mb-3 flex items-center"><TrendingUp className="w-4 h-4 text-purple-500 mr-2" /> Saturação e Borg</h4>
                          <div className="space-y-1">
                            {renderEvaluationField('SpO2 Repouso', evaluation.spo2_x0020_repouso, '%')}
                            {renderEvaluationField('SpO2 Mínima', evaluation.spo2_x0020_m_x00ed_nima, '%')}
                            {renderEvaluationField('Borg Repouso', evaluation.borg_x0020_repouso)}
                            {renderEvaluationField('Borg Máximo', evaluation.borg_x0020_m_x00e1_ximo)}
                            {renderEvaluationField('Borg Recuperação', evaluation.borg_x0020_recupera_x00e7_x00e3_o)}
                          </div>
                        </div>
                      </div>

                      <details className="mt-4">
                        <summary className="cursor-pointer text-sm text-gray-600 hover:text-gray-800">Ver dados brutos (debug)</summary>
                        <div className="mt-2 bg-gray-100 rounded p-3 text-xs">
                          <pre className="whitespace-pre-wrap overflow-auto max-h-40">{JSON.stringify(evaluation, null, 2)}</pre>
                        </div>
                      </details>
                    </div>
                  ))}
                </div>
              ) : (
                <div className="text-center py-8">
                  <FileText className="w-12 h-12 text-gray-400 mx-auto mb-4" />
                  <p className="text-gray-600">Nenhuma avaliação encontrada para este paciente</p>
                  <p className="text-sm text-gray-500 mt-2">As avaliações aparecerão aqui quando forem realizadas</p>
                </div>
              )}

              <div className="mt-6 flex justify-end">
                <button onClick={() => { setShowEvaluationModal(false); setSelectedEvaluation(null); setEvaluationResults([]); }} className="px-4 py-2 bg-gray-100 text-gray-700 rounded-lg hover:bg-gray-200 transition-colors">
                  Fechar
                </button>
              </div>
            </div>
          </div>
        </div>
      )}

      {/* Modal: visualizar resultado da avaliação (TC6/CAT etc.) */}
      {resultViewer.open && resultViewer.assessment && (
        <ResultModal assessment={resultViewer.assessment} onClose={closeResult} />
      )}
    </div>
  );
};

// ===================== ResultModal =====================
const ResultModal: React.FC<{ assessment: Assessment; onClose: () => void; }> = ({ assessment, onClose }) => {
  const data = (assessment?.data || {}) as any;
  const tc6 = data.TC6 || null;
  const tc6A1 = tc6?.attempt1 || (tc6 && !tc6.attempt2 ? tc6 : null);
  const tc6A2 = tc6?.attempt2 || null;

  const renderAttempt = (label: string, at: any) => {
    if (!at) return null;
    const perMin = at.per_minute || [];
    const speeds = at.per_minute_speed_kmh || [];
    const dists = at.per_minute_distance_m || [];
    return (
      <div className="border rounded-md p-3">
        <div className="font-medium mb-2">{label}</div>
        <div className="grid md:grid-cols-3 gap-3 text-sm">
          <div><span className="text-gray-500">Distância total: </span><span className="font-semibold">{at.total_distance_m ?? '—'} m</span></div>
          <div><span className="text-gray-500">Comprimento corredor: </span><span className="font-semibold">{at.corridorLength_m ?? '—'} m</span></div>
          <div><span className="text-gray-500">Voltas: </span><span className="font-semibold">{at.laps ?? '—'}</span></div>
        </div>
        <div className="mt-3 overflow-x-auto">
          <table className="min-w-full text-sm">
            <thead className="bg-gray-50">
              <tr>
                <th className="px-3 py-2 text-left">Min</th>
                <th className="px-3 py-2 text-left">FC</th>
                <th className="px-3 py-2 text-left">SpO₂</th>
                <th className="px-3 py-2 text-left">Dist. acum. (m)</th>
                <th className="px-3 py-2 text-left">Vel. (km/h)</th>
              </tr>
            </thead>
            <tbody>
              {Array.from({ length: 6 }, (_, i) => {
                const m = perMin?.[i];
                return (
                  <tr key={i} className="border-t">
                    <td className="px-3 py-1.5">{i + 1}</td>
                    <td className="px-3 py-1.5">{m?.hr || '—'}</td>
                    <td className="px-3 py-1.5">{m?.spo2 || '—'}</td>
                    <td className="px-3 py-1.5">{(dists?.[i] ?? '—')}</td>
                    <td className="px-3 py-1.5">{typeof speeds?.[i] === 'number' ? speeds[i].toFixed(2) : '—'}</td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
        <div className="mt-3 grid md:grid-cols-2 gap-3 text-sm">
          <div><div className="text-gray-500">Borg Dispneia final</div><div className="font-semibold">{at?.final?.borg?.dyspnea ?? '—'}</div></div>
          <div><div className="text-gray-500">Borg Fadiga final</div><div className="font-semibold">{at?.final?.borg?.fatigue ?? '—'}</div></div>
        </div>
      </div>
    );
  };

  return (
    <div className="fixed inset-0 bg-black/50 z-50 flex items-center justify-center p-4">
      <div className="bg-white rounded-lg shadow-xl w-full max-w-4xl">
        <div className="flex items-center justify-between px-6 py-4 border-b">
          <div>
            <div className="text-lg font-semibold">Resultado da Avaliação</div>
            <div className="text-sm text-gray-600">{assessment.patientName || 'Paciente'} — {assessment.tests?.length ? assessment.tests.join(' + ') : assessment.type}</div>
          </div>
          <button className="text-gray-400 hover:text-gray-600" onClick={onClose}><X className="w-5 h-5" /></button>
        </div>
        <div className="p-6 space-y-4">
          {tc6A1 || tc6A2 ? (
            <>
              {renderAttempt(tc6A2 ? 'TC6 — 1ª tentativa' : 'TC6', tc6A1)}
              {tc6A2 && renderAttempt('TC6 — 2ª tentativa', tc6A2)}
            </>
          ) : (
            <div className="text-sm text-gray-600">
              Não há resultados estruturados do TC6 nesta avaliação. Itens disponíveis:
              <pre className="mt-2 bg-gray-50 p-2 rounded overflow-auto text-xs">{JSON.stringify(data, null, 2)}</pre>
            </div>
          )}
        </div>
        <div className="px-6 py-4 border-t flex justify-end">
          <button type="button" onClick={onClose} className="inline-flex items-center px-4 py-2 rounded-md border hover:bg-gray-50">Fechar</button>
        </div>
      </div>
    </div>
  );
};

export default NewAssessmentsPage;
