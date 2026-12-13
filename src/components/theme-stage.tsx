import { useCallback, useEffect, useId, useRef, useState } from 'react';
import { Utensils } from 'lucide-react';
import type { Food } from '@/lib/foods';
import { foodName, priceLabel, type Language } from '@/lib/i18n';
import { ORACLE_CHARMS, type ThemeId } from '@/lib/themes';
import { CAT_HEAD_TRACKS, CAT_LOCK_TIMES, CAT_OCCLUSIONS } from '@/lib/cat-tracks';
import type { CaseAudio } from '@/lib/case-audio';

const RARITY_COLORS = ['#4b69ff', '#8847ff', '#d32ce6', '#eb4b4b', '#e4ae39'];
const REVEAL_SFX = ['item_reveal3_rare', 'item_reveal4_mythical', 'item_reveal5_legendary', 'item_reveal6_ancient', 'item_reveal_orange'] as const;

type ThemeStageProps = {
  theme: Exclude<ThemeId, 'supply'>;
  language: Language;
  basePath: string;
  soundEnabled: boolean;
  dialogOpen: boolean;
  eligible: Food[];
  disabled: boolean;
  triggerId: number;
  pickFood: (exclude?: Food[]) => Food | null;
  renderFoodArt: (food: Food) => React.ReactNode;
  audio: CaseAudio | null;
  onSpinState: (spinning: boolean) => void;
  onActionHint?: (hint: { label: string; disabled: boolean } | null) => void;
  onComplete: (winner: Food, opts?: { openDialog?: boolean; charm?: (typeof ORACLE_CHARMS)[number] }) => void;
};

type CatCandidate = Food & { isCatPate?: boolean };

function duyenTier(rarity: number, vi: boolean) {
  if (rarity >= 4) return { id: 'gold' as const, stars: 5, color: '#ffc857', label: vi ? 'Vàng · Lưu vị' : 'Gold · A lasting flavour' };
  if (rarity >= 2) return { id: 'red' as const, stars: 4, color: '#eb5e55', label: vi ? 'Đỏ · Bùng vị' : 'Red · A burst of flavour' };
  return { id: 'blue' as const, stars: 3, color: '#7bc8f6', label: vi ? 'Xanh · Chạm vị' : 'Blue · A first taste' };
}

function pigTier(rarity: number): 'blue' | 'purple' | 'gold' {
  return rarity >= 4 ? 'gold' : rarity >= 2 ? 'purple' : 'blue';
}

function catTier(food: CatCandidate, vi: boolean) {
  if (food.isCatPate) return { tier: 'three' as const, color: '#edc47b', label: vi ? 'MÈO TƯ LỢI' : 'CAT SPECIAL' };
  if (food.rarity >= 4) return { tier: 'three' as const, color: '#edc47b', label: vi ? 'MÊ CHỮ Ê' : 'TOP PICK' };
  if (food.rarity >= 2) return { tier: 'two' as const, color: '#d1b7ea', label: vi ? 'ĐÚNG GU' : 'GREAT' };
  return { tier: 'one' as const, color: '#afd9c5', label: vi ? 'ỔN ÁP' : 'NICE' };
}

function GemStarSvg() {
  const id = useId().replace(/:/g, '');
  return (
    <svg className="duyen-star-gem" viewBox="0 0 64 64" aria-hidden="true">
      <defs>
        <linearGradient id={`${id}-body`} x1=".2" y1="0" x2=".65" y2="1">
          <stop offset="0%" stopColor="#fff9dc" />
          <stop offset="35%" stopColor="#ffe5a0" />
          <stop offset="58%" stopColor="#efb74f" />
          <stop offset="100%" stopColor="#a75e23" />
        </linearGradient>
      </defs>
      <path
        d="M32 4 40.25 21.45 59.5 24.1 45.55 37.7 48.9 57 32 47.85 15.1 57 18.45 37.7 4.5 24.1 23.75 21.45Z"
        fill={`url(#${id}-body)`}
        stroke="#fff5cc"
        strokeWidth="1.3"
        strokeLinejoin="round"
      />
      <path d="M32 4 32 32 23.75 21.45ZM4.5 24.1 32 32 18.45 37.7ZM32 32 32 47.85 48.9 57Z" fill="#fff4bd" fillOpacity=".65" />
      <path d="M32 4 40.25 21.45 32 32ZM59.5 24.1 45.55 37.7 32 32ZM32 32 15.1 57 32 47.85Z" fill="#b86b27" fillOpacity=".38" />
    </svg>
  );
}

function playSfx(url: string, enabled: boolean, vol = 0.65) {
  if (!enabled) return;
  try {
    const a = new Audio(url);
    a.volume = vol;
    void a.play().catch(() => {});
  } catch {}
}

export function ThemeStage({
  theme,
  language,
  basePath,
  soundEnabled,
  dialogOpen,
  eligible,
  disabled,
  triggerId,
  pickFood,
  renderFoodArt,
  audio,
  onSpinState,
  onActionHint,
  onComplete,
}: ThemeStageProps) {
  const vi = language === 'vi';
  const timers = useRef<number[]>([]);
  const running = useRef(false);

  // 1) DISPATCH (Trạm vận vị)
  const [dispatchPhase, setDispatchPhase] = useState<'idle' | 'scan' | 'transfer' | 'open'>('idle');
  const [dispatchFood, setDispatchFood] = useState<Food | null>(null);
  const [dispatchCode, setDispatchCode] = useState('UED / 06');

  // 2) CATS (Hội mèo — real cats-office video + 30fps head-tracked badges + cream proposal cards)
  const catVideoRef = useRef<HTMLVideoElement | null>(null);
  const catRafRef = useRef(0);
  const catLockedSfxRef = useRef([false, false, false]);
  const [isWideCat, setIsWideCat] = useState(() => typeof window !== 'undefined' && window.innerWidth >= 900);
  const [catPhase, setCatPhase] = useState<'ready' | 'playing' | 'choosing'>('ready');
  const [catTime, setCatTime] = useState(0);
  const [catFinalPicks, setCatFinalPicks] = useState<CatCandidate[]>([]);
  const [catSelected, setCatSelected] = useState<number | null>(null);
  const [catStatus, setCatStatus] = useState('');

  // 3) ORACLE (Quẻ trưa — real tea-table + bamboo-vessel + 5 drawable bamboo-sticks + audio)
  const [oraclePhase, setOraclePhase] = useState<'idle' | 'shaking' | 'draw' | 'unfold'>('idle');
  const [oracleStick, setOracleStick] = useState<number | null>(null);
  const [oracleCharm, setOracleCharm] = useState<(typeof ORACLE_CHARMS)[number] | null>(null);
  const [oracleDish, setOracleDish] = useState<Food | null>(null);

  // 4) PIG (Khui vị — real WebGL 3D ceramic-pig-mobile.glb iframe + postMessage protocol)
  const pigFrameRef = useRef<HTMLIFrameElement | null>(null);
  const pigReadyRef = useRef(false);
  const pigRunIdRef = useRef('');
  const pigWinnerRef = useRef<Food | null>(null);
  const pigPendingStartRef = useRef<Record<string, unknown> | null>(null);
  const [pigDoc, setPigDoc] = useState('');
  const [pigReady, setPigReady] = useState(false);
  const [pigError, setPigError] = useState('');
  const [pigActive, setPigActive] = useState(false);
  const [pigStep, setPigStep] = useState(0);
  const [pigBusy, setPigBusy] = useState(false);

  // 5) DUYEN-VI (Duyên vị — real lunch-alley hero + flavour-flight.mp4 + gem star count)
  const duyenVideoRef = useRef<HTMLVideoElement | null>(null);
  const [duyenPhase, setDuyenPhase] = useState<'idle' | 'flight' | 'reveal'>('idle');
  const [duyenDish, setDuyenDish] = useState<Food | null>(null);
  const [duyenStars, setDuyenStars] = useState(0);
  const [spotlightIdx, setSpotlightIdx] = useState(0);

  const clearTimers = useCallback(() => {
    for (const id of timers.current) window.clearTimeout(id);
    timers.current = [];
    cancelAnimationFrame(catRafRef.current);
  }, []);

  const schedule = useCallback((fn: () => void, ms: number) => {
    const id = window.setTimeout(fn, ms);
    timers.current.push(id);
  }, []);

  // Track viewport width for wide vs portrait cat video
  useEffect(() => {
    const mq = window.matchMedia('(min-width: 900px)');
    const onChange = () => setIsWideCat(mq.matches);
    onChange();
    mq.addEventListener('change', onChange);
    return () => mq.removeEventListener('change', onChange);
  }, []);

  // Rotate featured spotlight dish on Duyên vị hero every 4s
  useEffect(() => {
    if (theme !== 'duyen-vi' || duyenPhase !== 'idle' || !eligible.length) return;
    const id = window.setInterval(() => setSpotlightIdx(i => (i + 1) % eligible.length), 4200);
    return () => window.clearInterval(id);
  }, [theme, duyenPhase, eligible.length]);

  // Reset stage on theme switch
  useEffect(() => {
    clearTimers();
    running.current = false;
    onSpinState(false);
    setDispatchPhase('idle');
    setDispatchFood(null);
    setCatPhase('ready');
    setCatTime(0);
    setCatFinalPicks([]);
    setCatSelected(null);
    setCatStatus('');
    catVideoRef.current?.pause();
    setOraclePhase('idle');
    setOracleStick(null);
    setOracleCharm(null);
    setOracleDish(null);
    setPigActive(false);
    setPigStep(0);
    setPigBusy(false);
    pigRunIdRef.current = '';
    pigWinnerRef.current = null;
    setDuyenPhase('idle');
    setDuyenDish(null);
    setDuyenStars(0);
    onActionHint?.(null);
    duyenVideoRef.current?.pause();
  }, [theme, clearTimers, onSpinState, onActionHint]);

  // Keep the main CTA button interactive while tapping the 3D pig between beats
  useEffect(() => {
    if (theme !== 'khui-vi' || !pigActive) {
      onActionHint?.(null);
      return;
    }
    onActionHint?.({
      label: pigBusy
        ? (vi ? 'MEN GỐM ĐANG RẠN…' : 'GLAZE IS CRACKING…')
        : (vi ? `ĐẬP TIẾP · NHỊP ${pigStep + 1}` : `TAP AGAIN · BEAT ${pigStep + 1}`),
      disabled: pigBusy,
    });
  }, [theme, pigActive, pigBusy, pigStep, vi, onActionHint]);

  useEffect(() => clearTimers, [clearTimers]);

  // Load real 3D WebGL Ceramic Pig stage HTML into embedded iframe
  useEffect(() => {
    if (theme !== 'khui-vi') return;
    const ac = new AbortController();
    pigReadyRef.current = false;
    setPigReady(false);
    setPigError('');
    fetch(`${basePath}/pig-local/stage/index.html`, { signal: ac.signal })
      .then(async res => {
        if (!res.ok) throw new Error('Stage unavailable');
        const html = await res.text();
        if (!html.includes('id="scene"')) throw new Error('Invalid stage');
        setPigDoc(html.replace('<html lang="vi">', '<html lang="vi" class="embedded">'));
      })
      .catch(() => { if (!ac.signal.aborted) setPigError(vi ? 'Chưa tải được cảnh heo 3D.' : 'Could not load 3D pig scene.'); });
    return () => ac.abort();
  }, [theme, basePath, vi]);

  // Pig iframe postMessage bridge (same protocol as truanayangi.com)
  useEffect(() => {
    if (theme !== 'khui-vi') return;
    const onMessage = (e: MessageEvent) => {
      if (e.origin !== window.location.origin || e.source !== pigFrameRef.current?.contentWindow) return;
      const msg = e.data;
      if (!msg || typeof msg !== 'object') return;
      if (msg.type === 'pig-ready') {
        pigReadyRef.current = true;
        setPigReady(true);
        setPigError('');
        pigFrameRef.current?.contentWindow?.postMessage({ type: 'pig-volume', volume: soundEnabled ? 0.65 : 0 }, window.location.origin);
        if (pigPendingStartRef.current) {
          pigFrameRef.current?.contentWindow?.postMessage(pigPendingStartRef.current, window.location.origin);
          pigPendingStartRef.current = null;
        }
      } else if (msg.type === 'pig-error') {
        setPigError(vi ? 'Không thể khởi tạo WebGL 3D trên trình duyệt này.' : 'WebGL 3D unavailable on this browser.');
      } else if (msg.type === 'pig-state' && pigRunIdRef.current && msg.runId === pigRunIdRef.current) {
        setPigStep(Number(msg.step) || 0);
        setPigBusy(!!msg.busy);
      } else if (msg.type === 'pig-done' && pigRunIdRef.current && msg.runId === pigRunIdRef.current) {
        const winner = pigWinnerRef.current;
        pigRunIdRef.current = '';
        pigWinnerRef.current = null;
        running.current = false;
        setPigActive(false);
        setPigBusy(false);
        onSpinState(false);
        if (winner) onComplete(winner, { openDialog: true });
      }
    };
    window.addEventListener('message', onMessage);
    const ping = window.setInterval(() => {
      if (!pigReadyRef.current) pigFrameRef.current?.contentWindow?.postMessage({ type: 'pig-ping' }, window.location.origin);
    }, 900);
    return () => {
      window.removeEventListener('message', onMessage);
      window.clearInterval(ping);
    };
  }, [theme, soundEnabled, onComplete, onSpinState, vi]);

  // Sync volume & idle reset with pig iframe
  useEffect(() => {
    if (theme === 'khui-vi' && pigReady) {
      pigFrameRef.current?.contentWindow?.postMessage({ type: 'pig-volume', volume: soundEnabled ? 0.65 : 0 }, window.location.origin);
    }
  }, [theme, pigReady, soundEnabled]);

  const prevDialogOpen = useRef(dialogOpen);
  useEffect(() => {
    if (prevDialogOpen.current && !dialogOpen && theme === 'khui-vi' && pigReady) {
      pigFrameRef.current?.contentWindow?.postMessage({ type: 'pig-idle' }, window.location.origin);
    }
    prevDialogOpen.current = dialogOpen;
  }, [dialogOpen, theme, pigReady]);

  // Sync mute state on video stages
  useEffect(() => {
    if (catVideoRef.current) {
      catVideoRef.current.muted = !soundEnabled;
      catVideoRef.current.volume = soundEnabled ? 0.72 : 0;
    }
    if (duyenVideoRef.current) {
      duyenVideoRef.current.muted = !soundEnabled;
      duyenVideoRef.current.volume = soundEnabled ? 0.72 : 0;
    }
  }, [soundEnabled]);

  // --- 1. DISPATCH (Trạm vận vị) ---
  const runDispatch = useCallback(() => {
    if (running.current || disabled || !eligible.length) return;
    const winner = pickFood();
    if (!winner) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    audio?.unlock();
    audio?.playDispatchCue('scan');
    running.current = true;
    onSpinState(true);
    setDispatchFood(winner);
    setDispatchCode(`UED / ${String(Math.floor(Math.random() * 89) + 10)}`);
    setDispatchPhase('scan');

    if (!reduced) {
      schedule(() => {
        setDispatchPhase('transfer');
        audio?.playDispatchCue('latch');
      }, 750);
    }
    schedule(() => {
      setDispatchPhase('open');
      audio?.playDispatchCue('open');
      audio?.play(REVEAL_SFX[winner.rarity]);
    }, reduced ? 220 : 1850);
    schedule(() => {
      running.current = false;
      onSpinState(false);
      onComplete(winner, { openDialog: true });
    }, reduced ? 700 : 3000);
  }, [audio, disabled, eligible.length, onComplete, onSpinState, pickFood, schedule]);

  // --- 2. CATS (Hội mèo — real dancing kittens video + 30fps head-tracking + real cat SFX) ---
  const finishCatsVideo = useCallback(() => {
    cancelAnimationFrame(catRafRef.current);
    running.current = false;
    onSpinState(false);
    setCatPhase('choosing');
    playSfx(`${basePath}/cat-local/audio/arrival.wav`, soundEnabled, 0.7);
    setCatStatus(vi ? 'Họp xong rồi! Chọn 1 món bên dưới để chốt kèo.' : 'Meeting done! Pick your favorite below.');
  }, [basePath, onSpinState, soundEnabled, vi]);

  const runCats = useCallback(() => {
    if (running.current || disabled || !eligible.length) return;
    const chosen: CatCandidate[] = [];
    const targetCount = Math.min(3, eligible.length);
    for (let i = 0; i < targetCount; i++) {
      const f = pickFood(chosen);
      if (f) chosen.push(f);
    }
    if (!chosen.length) return;

    if (chosen.length === 3 && Math.random() < 0.12) {
      const slot = Math.floor(Math.random() * 3);
      chosen[slot] = {
        ...chosen[slot],
        customId: 'cat-pate-easter-egg',
        name: vi ? 'Pate mèo' : 'Cat pâté',
        sub: vi ? 'Suất riêng của hội mèo' : 'Reserved for the cats',
        price: 0,
        rarity: 4,
        isCatPate: true,
      };
    }

    audio?.unlock();
    playSfx(`${basePath}/cat-local/audio/start.wav`, soundEnabled, 0.7);
    catLockedSfxRef.current = [false, false, false];
    running.current = true;
    onSpinState(true);
    setCatFinalPicks(chosen);
    setCatSelected(null);
    setCatTime(0);
    setCatPhase('playing');
    setCatStatus(vi ? 'Ba mèo đang chọn món…' : 'The cats are choosing…');

    const v = catVideoRef.current;
    if (v) {
      v.currentTime = 0;
      v.muted = !soundEnabled;
      v.volume = soundEnabled ? 0.72 : 0;
      void v.play().catch(() => {
        v.muted = true;
        void v.play().catch(finishCatsVideo);
      });
      const tick = () => {
        if (!v || v.ended) return;
        const ct = v.currentTime;
        setCatTime(ct);
        for (let i = 0; i < chosen.length; i++) {
          if (!catLockedSfxRef.current[i] && ct >= CAT_LOCK_TIMES[i]) {
            catLockedSfxRef.current[i] = true;
            playSfx(`${basePath}/cat-local/audio/lock-${i}.wav`, soundEnabled, 0.72);
            const tInfo = catTier(chosen[i], vi);
            playSfx(`${basePath}/cat-local/runtime-audio/reveal-combo-${tInfo.tier}-preview.mp3`, soundEnabled, 0.55);
          }
        }
        catRafRef.current = requestAnimationFrame(tick);
      };
      catRafRef.current = requestAnimationFrame(tick);
    } else {
      schedule(finishCatsVideo, 900);
    }
  }, [audio, basePath, disabled, eligible.length, finishCatsVideo, onSpinState, pickFood, schedule, soundEnabled, vi]);

  const chooseCatDish = (food: CatCandidate, idx: number) => {
    if (catPhase !== 'choosing' || catSelected !== null) return;
    if (food.isCatPate) {
      playSfx(`${basePath}/cat-local/audio/confirm.wav`, soundEnabled, 0.65);
      setCatStatus(
        vi
          ? 'Ủa, lỡ chọn phần của tụi tui! Pate này dành cho mèo. Bạn chọn món khác nha.'
          : 'Oops, that is our lunch! This pâté is for cats. Pick another dish.',
      );
      return;
    }
    setCatSelected(idx);
    playSfx(`${basePath}/cat-local/audio/confirm.wav`, soundEnabled, 0.78);
    schedule(() => {
      onComplete(food, { openDialog: true });
      setCatSelected(null);
    }, 200);
  };

  // --- 3. ORACLE (Quẻ trưa — real bamboo-vessel & bamboo-stick images + bamboo/paper MP3) ---
  const startOracleShake = useCallback(() => {
    if (running.current || disabled || !eligible.length) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    audio?.unlock();
    running.current = true;
    onSpinState(true);
    setOracleStick(null);
    setOracleCharm(null);
    setOracleDish(null);
    setOraclePhase('shaking');

    const count = reduced ? 2 : 5;
    for (let i = 0; i < count; i++) {
      schedule(() => playSfx(`${basePath}/oracle/audio/bamboo-040ab453914c.mp3`, soundEnabled, 0.75), i * 210);
    }
    schedule(() => {
      running.current = false;
      onSpinState(false);
      setOraclePhase('draw');
    }, reduced ? 450 : 1250);
  }, [audio, basePath, disabled, eligible.length, onSpinState, schedule, soundEnabled]);

  const drawOracleStick = useCallback((stickIdx: number) => {
    if (oraclePhase !== 'draw' || running.current || disabled || !eligible.length) return;
    const winner = pickFood();
    if (!winner) return;
    const charm = ORACLE_CHARMS[Math.floor(Math.random() * ORACLE_CHARMS.length)];
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    playSfx(`${basePath}/oracle/audio/bamboo-040ab453914c.mp3`, soundEnabled, 0.8);
    running.current = true;
    onSpinState(true);
    setOracleStick(stickIdx);
    setOracleCharm(charm);
    setOracleDish(winner);
    setOraclePhase('unfold');

    schedule(() => playSfx(`${basePath}/oracle/audio/paper-df4b39570acb.mp3`, soundEnabled, 0.8), 350);
    schedule(() => {
      running.current = false;
      onSpinState(false);
      onComplete(winner, { openDialog: true, charm });
    }, reduced ? 600 : 1650);
  }, [basePath, disabled, eligible.length, onComplete, onSpinState, oraclePhase, pickFood, schedule, soundEnabled]);

  // --- 4. PIG (Khui vị — real WebGL 3D .glb ceramic pig!) ---
  const triggerPig = useCallback(() => {
    if (disabled || !eligible.length) return;
    if (pigActive && pigRunIdRef.current) {
      if (!pigBusy) {
        setPigBusy(true);
        pigFrameRef.current?.contentWindow?.postMessage({ type: 'pig-hit', runId: pigRunIdRef.current }, window.location.origin);
      }
      return;
    }
    if (running.current) return;
    const winner = pickFood();
    if (!winner) return;

    const runId = crypto.randomUUID();
    pigRunIdRef.current = runId;
    pigWinnerRef.current = winner;
    running.current = true;
    setPigActive(true);
    setPigStep(0);
    setPigBusy(true);
    onSpinState(true);

    const startMsg = { type: 'pig-start', runId, tier: pigTier(winner.rarity), volume: soundEnabled ? 0.65 : 0 };
    if (pigReadyRef.current) {
      pigFrameRef.current?.contentWindow?.postMessage(startMsg, window.location.origin);
    } else {
      pigPendingStartRef.current = startMsg;
    }
  }, [disabled, eligible.length, onSpinState, pickFood, pigActive, pigBusy, soundEnabled]);

  // --- 5. DUYEN-VI (Duyên vị — real flavour-flight.mp4 + silhouette/star-shopping/reveal-*.mp3) ---
  const startDuyenReveal = useCallback((winner: Food) => {
    const tier = duyenTier(winner.rarity, vi);
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    duyenVideoRef.current?.pause();
    setDuyenPhase('reveal');
    setDuyenStars(0);
    playSfx(`${basePath}/duyen/silhouette.mp3`, soundEnabled, 0.55);
    playSfx(`${basePath}/duyen/reveal-${tier.id}.mp3`, soundEnabled, 0.74);
    for (let s = 1; s <= tier.stars; s++) {
      schedule(() => {
        setDuyenStars(s);
        playSfx(`${basePath}/duyen/star-shopping.mp3`, soundEnabled, 0.45);
      }, reduced ? s * 60 : s * 220);
    }
    schedule(() => {
      running.current = false;
      onSpinState(false);
      onComplete(winner, { openDialog: true });
    }, reduced ? 500 : tier.stars * 220 + 1350);
  }, [basePath, onComplete, onSpinState, schedule, soundEnabled, vi]);

  const runDuyen = useCallback(() => {
    if (running.current || disabled || !eligible.length) return;
    const winner = pickFood();
    if (!winner) return;
    const reduced = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    audio?.unlock();
    playSfx(`${basePath}/duyen/select.mp3`, soundEnabled, 0.65);
    running.current = true;
    onSpinState(true);
    setDuyenDish(winner);
    setDuyenStars(0);

    if (reduced) {
      startDuyenReveal(winner);
      return;
    }
    setDuyenPhase('flight');
    playSfx(`${basePath}/duyen/progress.mp3`, soundEnabled, 0.55);
  }, [audio, basePath, disabled, eligible.length, onSpinState, pickFood, soundEnabled, startDuyenReveal]);

  // Auto-play duyen-flight video as soon as flight phase mounts
  useEffect(() => {
    if (theme !== 'duyen-vi' || duyenPhase !== 'flight' || !duyenDish) return;
    const v = duyenVideoRef.current;
    if (!v) return;
    v.currentTime = 0;
    v.muted = !soundEnabled;
    v.volume = soundEnabled ? 0.72 : 0;
    void v.play().catch(() => {
      v.muted = true;
      void v.play().catch(() => startDuyenReveal(duyenDish));
    });
  }, [theme, duyenPhase, duyenDish, soundEnabled, startDuyenReveal]);

  // Bridge from shared main CTA button in page.tsx
  const lastTrigger = useRef(triggerId);
  useEffect(() => {
    if (triggerId === lastTrigger.current) return;
    lastTrigger.current = triggerId;
    if (theme === 'tram-van-vi') runDispatch();
    else if (theme === 'hoi-meo') runCats();
    else if (theme === 'que-trua') {
      if (oraclePhase === 'draw') drawOracleStick(Math.floor(Math.random() * 5));
      else startOracleShake();
    } else if (theme === 'khui-vi') triggerPig();
    else if (theme === 'duyen-vi') runDuyen();
  }, [triggerId, theme, oraclePhase, runDispatch, runCats, startOracleShake, drawOracleStick, triggerPig, runDuyen]);

  // ===================== 1. TRẠM VẬN VỊ =====================
  if (theme === 'tram-van-vi') {
    const statusText =
      dispatchPhase === 'scan'
        ? vi ? 'Đang quét kiện hàng…' : 'Scanning your parcel…'
        : dispatchPhase === 'transfer'
          ? vi ? 'Kiện hàng đang vào trạm…' : 'Parcel arriving at the station…'
          : dispatchPhase === 'open'
            ? vi ? 'Kiện hàng đã mở khóa!' : 'Parcel unlocked!'
            : vi ? 'Sẵn sàng cho một vị mới' : 'Station ready for dispatch';

    return (
      <section className="dispatch-stage" data-phase={dispatchPhase} aria-label={vi ? 'Trạm vận vị' : 'Flavour dispatch'}>
        <div className="dispatch-top">
          <span>{dispatchCode}</span>
          <span>{vi ? 'CHUYẾN HÀNG HƯƠNG VỊ' : 'FLAVOUR FREIGHT'}</span>
          <span className="dispatch-signal" aria-hidden="true">●</span>
        </div>
        <div className="dispatch-scene" aria-hidden="true">
          <div className="dispatch-rails" />
          <div className="dispatch-portal"><i /><i /><i /></div>
          <div className="dispatch-light" />
          <div className="dispatch-crate">
            <div className="dispatch-cargo" style={dispatchFood ? ({ '--rarity': RARITY_COLORS[dispatchFood.rarity] } as React.CSSProperties) : undefined}>
              {dispatchPhase === 'open' && dispatchFood && renderFoodArt(dispatchFood)}
            </div>
            <div className="dispatch-door dispatch-door-left"><span>UED</span><i /></div>
            <div className="dispatch-door dispatch-door-right"><Utensils size={32} /><i /></div>
            <div className="dispatch-lock"><span>+</span></div>
          </div>
          <div className="dispatch-scanline" />
          <span className="dispatch-coordinate">12:00 / UED</span>
        </div>
        <div className="dispatch-bottom">
          <div>
            <p role="status">{statusText}</p>
            <strong>
              {dispatchPhase === 'open' && dispatchFood
                ? `${foodName(dispatchFood, language)} · ${priceLabel(dispatchFood.price, language, true)}`
                : vi ? 'Một kiện mới. Một món bất ngờ.' : 'A new parcel. A delicious surprise.'}
            </strong>
          </div>
          {dispatchPhase === 'open' && dispatchFood && (
            <button type="button" onClick={() => onComplete(dispatchFood, { openDialog: true })}>
              {vi ? 'Nhận món ngay' : 'Get my dish'} ↗
            </button>
          )}
        </div>
      </section>
    );
  }

  // ===================== 2. HỘI MÈO (Real 3-Kitten Office Dance Video + 30fps Head Tracking) =====================
  if (theme === 'hoi-meo') {
    const catKeys = ['cream', 'round', 'black'] as const;
    const catNames = vi ? ['Mèo kem', 'Mèo tròn', 'Mèo đen'] : ['Cream cat', 'Round cat', 'Dark cat'];
    const frameIdx = Math.max(0, Math.min(CAT_HEAD_TRACKS.length - 1, Math.round(catTime * 30)));
    const frameCoords = CAT_HEAD_TRACKS[frameIdx];

    const liveStatus =
      catPhase === 'playing'
        ? catTime < CAT_LOCK_TIMES[0]
          ? vi ? 'Ba mèo đang chọn món…' : 'The cats are choosing…'
          : `${catNames[Math.max(0, CAT_LOCK_TIMES.filter(t => catTime >= t).length - 1)]} ${vi ? 'đã chọn món!' : 'has picked!'}`
        : catStatus || (vi ? '11:59 · Để hội mèo lo bữa trưa.' : '11:59 · Three cats, three picks. You choose.');

    return (
      <section className={`cat-stage ${catPhase === 'choosing' ? 'showing-results' : ''}`} aria-label={vi ? 'Hội mèo chọn món' : 'Cats choose lunch'}>
        <div className="cat-video-wrap" hidden={catPhase === 'choosing'}>
          <video
            ref={catVideoRef}
            src={`${basePath}/cat-local/${isWideCat ? 'cats-office-wide.mp4' : 'cats-office-v3.mp4'}`}
            playsInline
            preload="auto"
            onEnded={finishCatsVideo}
            onError={finishCatsVideo}
          />
          {catPhase === 'playing' && (
            <button type="button" className="stage-skip-btn" onClick={finishCatsVideo}>
              {vi ? 'Xem kết quả ↗' : 'Skip ↗'}
            </button>
          )}

          {/* 3 Floating dish bubbles tracked at 30fps right above each dancing kitten's head */}
          {[0, 1, 2].map(idx => {
            if (catFinalPicks.length && idx >= catFinalPicks.length) return null;
            const coord = frameCoords[idx];
            const locked = catPhase === 'playing' && catTime >= CAT_LOCK_TIMES[idx];
            const mode = catPhase === 'playing' ? (locked ? 'locked' : 'rolling') : 'waiting';
            const occ = CAT_OCCLUSIONS[catKeys[idx]].some(([a, b]) => frameIdx >= a && frameIdx <= b);
            const obscured = coord[0] < 0.04 || coord[0] > 0.96 || occ;
            const shownFood: CatCandidate | undefined =
              mode === 'locked'
                ? catFinalPicks[idx]
                : mode === 'rolling' && eligible.length
                  ? eligible[(Math.floor(catTime * 10) * 7 + idx * 31) % eligible.length]
                  : undefined;
            const tier = shownFood ? catTier(shownFood, vi) : null;
            const leftPct = (isWideCat ? 0.341796875 + 0.31640625 * coord[0] : coord[0]) * 100;
            const topPct = Math.max(8, (coord[1] - 0.06) * 100);

            return (
              <div
                key={idx}
                className={`cat-float-badge is-${mode} ${obscured ? 'is-obscured' : ''}`}
                style={{
                  '--cat-tier-color': tier?.color ?? '#fbc770',
                  left: `${leftPct}%`,
                  top: `${topPct}%`,
                  zIndex: Math.round(coord[1] * 100),
                } as React.CSSProperties}
              >
                <span className="cat-float-label">
                  {shownFood ? (shownFood.isCatPate ? shownFood.name : foodName(shownFood, language)) : catNames[idx]}
                  {locked && tier && <em style={{ color: tier.color }}>{tier.label}</em>}
                </span>
                <div className="cat-float-thumb">
                  {locked && <span className="cat-ring-fx" aria-hidden="true" />}
                  {shownFood ? (
                    shownFood.isCatPate ? <span className="cat-pate-mini">🥫</span> : renderFoodArt(shownFood)
                  ) : (
                    <span className="cat-question">?</span>
                  )}
                </div>
              </div>
            );
          })}
        </div>

        {catPhase === 'choosing' && (
          <div className="cat-results">
            <div className="cat-results-heading">
              <span>{vi ? 'BIÊN BẢN HỌP TRƯA' : 'THE CATS HAVE PICKED'}</span>
              <h2>{vi ? 'Mèo đề xuất. Bạn chốt.' : 'What sounds good today?'}</h2>
              <p>{vi ? 'Họp hết mình. Ăn hết ý.' : 'Three different tastes. The choice is yours.'}</p>
            </div>
            <div className="cat-result-list">
              {catFinalPicks.map((food, idx) => {
                const tier = catTier(food, vi);
                return (
                  <button
                    key={`${food.customId ?? food.image}-${idx}`}
                    type="button"
                    className={`cat-result-card ${catSelected === idx ? 'is-selected' : catSelected !== null ? 'not-selected' : ''}`}
                    style={{ '--cat-accent': tier.color, animationDelay: `${idx * 80}ms` } as React.CSSProperties}
                    onPointerEnter={() => { if (catSelected === null) playSfx(`${basePath}/cat-local/audio/hover-${idx}.wav`, soundEnabled, 0.45); }}
                    onClick={() => chooseCatDish(food, idx)}
                  >
                    <div className="cat-result-art">
                      {food.isCatPate ? <span className="cat-pate-icon" aria-hidden="true">🥫</span> : renderFoodArt(food)}
                    </div>
                    <span className="cat-result-copy">
                      <small>{catNames[idx]} {vi ? 'đề cử' : 'suggests'}</small>
                      <span className="cat-card-tier" style={{ color: tier.color }}>{tier.label}</span>
                      <strong>{food.isCatPate ? food.name : foodName(food, language)}</strong>
                      <small className="cat-price">
                        {food.isCatPate
                          ? vi ? 'Suất riêng của mèo · Easter egg' : 'For cats · Easter egg'
                          : priceLabel(food.price, language, true)}
                      </small>
                    </span>
                    <b className="cat-select-label">{catSelected === idx ? '✓' : vi ? 'Chọn ↗' : 'Choose ↗'}</b>
                  </button>
                );
              })}
            </div>
            <button type="button" className="cat-back-btn" onClick={() => setCatPhase('ready')}>
              {vi ? 'Quay lại phòng họp mèo' : 'Back to the cats'}
            </button>
          </div>
        )}

        <p role="status" className="cat-status">{liveStatus}</p>
      </section>
    );
  }

  // ===================== 3. QUẺ TRƯA (Real Tea Table + Bamboo Vessel + 5 Real Bamboo Sticks) =====================
  if (theme === 'que-trua') {
    const stepIndex = oraclePhase === 'unfold' ? 2 : oraclePhase === 'draw' ? 1 : 0;
    const headingTitle =
      oraclePhase === 'shaking'
        ? vi ? 'Ống tre đang khẽ rung…' : 'The vessel stirs…'
        : oraclePhase === 'draw'
          ? vi ? 'Chọn một thẻ tre.' : 'Draw one stick.'
          : oraclePhase === 'unfold'
            ? vi ? 'Quẻ đã hiện.' : 'Your fortune.'
            : vi ? 'Một quẻ nhỏ.' : 'A small fortune.';
    const headingDesc =
      oraclePhase === 'draw'
        ? vi ? 'Chạm vào một trong năm thẻ tre đang nhô lên khỏi ống.' : 'Tap one of the five bamboo sticks rising from the vessel.'
        : oraclePhase === 'shaking'
          ? vi ? 'Chờ ống tre lắng xuống một nhịp…' : 'Wait a moment as the sticks settle…'
          : oraclePhase === 'unfold'
            ? vi ? 'Một bữa ăn. Một khoảng thảnh thơi.' : 'A meal. A moment to savour.'
            : vi ? 'Lắc nhẹ ống tre, đón một quẻ cho bữa hôm nay.' : 'Gently shake the bamboo vessel for today’s meal.';

    return (
      <section className={`oracle-stage is-${oraclePhase}`} aria-label={vi ? 'Bàn xin quẻ' : 'Fortune table'}>
        <img className="oracle-scene" src={`${basePath}/oracle/tea-table-v1.webp`} alt="" fetchPriority="high" />
        <div className="oracle-heading">
          <span>{vi ? 'QUẺ TRƯA · MỘT KHOẢNG LẶNG GIỮA NGÀY' : 'LUNCH ORACLE · A QUIET MOMENT'}</span>
          <h2>{headingTitle}</h2>
          <p role="status">{headingDesc}</p>
        </div>

        <div className="oracle-object">
          <svg width="0" height="0" className="oracle-mask-definitions" aria-hidden="true">
            <defs>
              <clipPath id="oracle-mouth-back" clipPathUnits="objectBoundingBox">
                <path d="M0 0H1V.135H.718C.686 .185 .314 .185 .282 .135H0Z" />
              </clipPath>
              <clipPath id="oracle-mouth-front" clipPathUnits="objectBoundingBox">
                <path d="M0 .135H.282C.314 .185 .686 .185 .718 .135H1V1H0Z" />
              </clipPath>
            </defs>
          </svg>

          <div
            className={`oracle-vessel ${oraclePhase === 'shaking' ? 'is-shaking' : ''}`}
            onClick={() => { if (oraclePhase === 'idle') startOracleShake(); }}
            role={oraclePhase === 'idle' ? 'button' : undefined}
            tabIndex={oraclePhase === 'idle' ? 0 : undefined}
            onKeyDown={e => { if (oraclePhase === 'idle' && (e.key === 'Enter' || e.key === ' ')) { e.preventDefault(); startOracleShake(); } }}
            aria-label={oraclePhase === 'idle' ? (vi ? 'Lắc ống tre xin quẻ' : 'Shake bamboo vessel') : undefined}
          >
            <img className="oracle-vessel-back" src={`${basePath}/oracle/bamboo-vessel-v1.webp`} alt="" />
            <div className="oracle-draw-layer" role="group" aria-label={vi ? 'Chọn một trong năm thẻ' : 'Choose one of five sticks'}>
              {[0, 1, 2, 3, 4].map(idx => {
                const offset = (idx - 2) * 26;
                const lean = (idx - 2) * 4;
                const depth = Math.abs(idx - 2) * 5;
                return (
                  <button
                    key={idx}
                    type="button"
                    className={`oracle-draw-stick ${oraclePhase === 'draw' ? 'is-ready' : ''} ${oracleStick === idx ? 'is-chosen' : ''}`}
                    style={{
                      '--offset': `${offset}px`,
                      '--lean': `${lean}deg`,
                      '--depth': `${depth}px`,
                      '--sway': `${idx % 2 === 0 ? 5 : -5}px`,
                      '--bounce': `${-10 - (idx % 3) * 4}px`,
                    } as React.CSSProperties}
                    disabled={oraclePhase !== 'draw'}
                    onPointerEnter={() => { if (oraclePhase === 'draw') playSfx(`${basePath}/oracle/audio/bamboo-040ab453914c.mp3`, soundEnabled, 0.35); }}
                    onClick={() => drawOracleStick(idx)}
                    aria-label={vi ? `Rút thẻ ${idx + 1}` : `Draw stick ${idx + 1}`}
                  >
                    <img src={`${basePath}/oracle/bamboo-stick-v1.webp`} alt="" />
                  </button>
                );
              })}
            </div>
            <img className="oracle-vessel-front" src={`${basePath}/oracle/bamboo-vessel-v1.webp`} alt="" />
          </div>
        </div>

        {oraclePhase === 'unfold' && oracleCharm && oracleDish && (
          <div className="oracle-paper-preview">
            <small>{vi ? 'QUẺ TRƯA' : 'LUNCH ORACLE'}</small>
            <strong>{oracleCharm.title}</strong>
            <b>{foodName(oracleDish, language)} · {priceLabel(oracleDish.price, language, true)}</b>
            <span>{oracleCharm[language]}</span>
          </div>
        )}

        <div className="oracle-steps" aria-label={vi ? 'Nhịp xin quẻ' : 'Ritual progress'}>
          {(vi ? ['Xin quẻ', 'Rút thẻ', 'Thưởng vị'] : ['Begin', 'Draw', 'Savour']).map((step, i) => (
            <span key={step} aria-current={stepIndex === i ? 'step' : undefined}>
              <small>0{i + 1}</small>{step}
            </span>
          ))}
        </div>
      </section>
    );
  }

  // ===================== 4. KHUI VỊ (Real WebGL 3D .glb Ceramic Pig) =====================
  if (theme === 'khui-vi') {
    return (
      <section className="pig-stage" aria-label={vi ? 'Xưởng heo gốm 3D Khui vị' : '3D Ceramic pig workshop'}>
        <div className="pig-stage-copy">
          <span>{vi ? 'KHUI VỊ · NIỀM VUI NẰM BÊN TRONG' : 'FLAVOUR TREASURE · JOY INSIDE'}</span>
        </div>

        {pigError && <p className="pig-error" role="status">{pigError}</p>}

        {pigDoc && (
          <iframe
            ref={pigFrameRef}
            className="pig-iframe"
            title={vi ? 'Heo gốm 3D Khui vị' : '3D Ceramic pig'}
            data-pig-embedded=""
            srcDoc={pigDoc}
            allow="autoplay"
          />
        )}

        <div className="pig-bottom-bar">
          <span className="pig-stage-caption" role="status">
            {!pigReady
              ? vi ? 'Đang nung một chút niềm vui…' : 'Preparing a little joy…'
              : pigActive
                ? pigBusy
                  ? vi ? 'Men gốm đang rạn…' : 'The glaze is cracking…'
                  : vi ? `Chạm chú heo hoặc bấm nút đập tiếp · Nhịp ${pigStep + 1}` : `Tap the pig or press hit · Beat ${pigStep + 1}`
                : vi ? 'Kéo ngang để xoay 3D · Bấm "Đập heo · Khui vị" để bắt đầu' : 'Drag horizontally to rotate 3D · Press "Crack the pig" to begin'}
          </span>
          {pigActive && !pigBusy && (
            <button type="button" className="pig-hit-pill" onClick={triggerPig}>
              {vi ? `Đập tiếp · Nhịp ${pigStep + 1}` : `Tap again · Beat ${pigStep + 1}`}
            </button>
          )}
        </div>
      </section>
    );
  }

  // ===================== 5. DUYÊN VỊ (Real Lunch Alley Hero + Real Flavour Flight Video + Gem Stars) =====================
  const spotlightFood = eligible.length ? eligible[spotlightIdx % eligible.length] : null;
  const activeTier = duyenDish ? duyenTier(duyenDish.rarity, vi) : { id: 'gold' as const, stars: 5, color: '#ffc857', label: vi ? 'Vàng · Lưu vị' : 'Gold · Lasting flavour' };

  if (duyenPhase === 'idle') {
    return (
      <section className="duyen-hero" aria-label={vi ? 'Duyên Vị — phố trưa và những hương vị' : 'Duyên Vị — a street full of flavours'}>
        <img className="duyen-hero-city" src={`${basePath}/duyen/lunch-alley.webp`} alt="" fetchPriority="high" />
        <div className="duyen-hero-shade" aria-hidden="true" />
        <div className="duyen-hero-copy">
          <span className="duyen-kicker">{vi ? 'MỘT CHÚT KỲ DIỆU GIỮA GIỜ TRƯA' : 'A LITTLE WONDER AT LUNCHTIME'}</span>
          <h2>
            {vi ? <>Mỗi món ngon,<br /><em>một tâm hồn.</em></> : <>Every flavour,<br /><em>a little soul.</em></>}
          </h2>
          <p>{vi ? 'Theo hương thơm qua phố. Gặp món dành cho hôm nay.' : 'Follow the aroma through the city. Meet today’s flavour.'}</p>
          <span className="duyen-hero-count">
            {eligible.length} {vi ? 'hương vị chờ gặp' : 'flavours to discover'} · {vi ? 'Một cuộc gặp bất ngờ' : 'An unexpected encounter'}
          </span>
        </div>
        <img className="duyen-hero-chef" src={`${basePath}/duyen/hero-chef.webp`} alt="" aria-hidden="true" />
        {spotlightFood && (
          <div className="duyen-featured">
            <span>{vi ? 'HƯƠNG VỊ GHÉ QUA' : 'IN THE SPOTLIGHT'}</span>
            <strong>{foodName(spotlightFood, language)}</strong>
            <small>{priceLabel(spotlightFood.price, language, true)} · {vi ? 'Giá tham khảo' : 'Typical price'}</small>
          </div>
        )}
      </section>
    );
  }

  return (
    <section
      className={`duyen-stage phase-${duyenPhase}`}
      style={{ '--duyen-tier': activeTier.color } as React.CSSProperties}
      aria-label={vi ? 'Duyên vị' : 'Flavour fate'}
    >
      {duyenPhase === 'flight' && duyenDish && (
        <div className="duyen-flight">
          <video
            ref={duyenVideoRef}
            src={`${basePath}/duyen/flavour-flight.mp4`}
            poster={`${basePath}/duyen/lunch-alley.webp`}
            playsInline
            preload="auto"
            onEnded={() => startDuyenReveal(duyenDish)}
            onError={() => startDuyenReveal(duyenDish)}
          />
          <button type="button" className="stage-skip-btn" onClick={() => startDuyenReveal(duyenDish)}>
            {vi ? 'Bỏ qua ↗' : 'Skip ↗'}
          </button>
          <div className="duyen-film-caption" aria-hidden="true">
            <span>DUYÊN VỊ</span>
            <small>{vi ? 'Theo hương thơm, gặp một món ngon.' : 'Follow the aroma. Find your flavour.'}</small>
          </div>
        </div>
      )}

      {duyenPhase === 'reveal' && duyenDish && (
        <div className="duyen-reveal">
          <div className="duyen-aura" aria-hidden="true" />
          <div className="duyen-portrait">{renderFoodArt(duyenDish)}</div>
          <div className="duyen-reveal-copy">
            <span className="duyen-tier-name">{activeTier.label}</span>
            <h2>{foodName(duyenDish, language)}</h2>
            <div className={`duyen-stars ${duyenStars >= activeTier.stars ? 'is-complete' : 'is-counting'}`}>
              <div className="duyen-star-band">
                <i className="duyen-star-ornament" aria-hidden="true" />
                <span className="duyen-star-row" role="img" aria-label={`${activeTier.stars} ${vi ? 'sao' : 'stars'}`}>
                  {Array.from({ length: activeTier.stars }, (_, idx) => (
                    <span key={idx} aria-hidden="true" className={`duyen-star ${idx < duyenStars ? 'is-counted' : 'is-pending'}`}>
                      <i className="duyen-star-seed" />
                      <i className="duyen-star-bloom" />
                      <span className="duyen-star-body"><GemStarSvg /></span>
                      <span className="duyen-star-sparks">
                        {[0, 1, 2, 3].map(s => <i key={s} style={{ '--spark': s } as React.CSSProperties} />)}
                      </span>
                    </span>
                  ))}
                </span>
                <i className="duyen-star-ornament" aria-hidden="true" />
                <span className="duyen-star-finish" aria-hidden="true" />
              </div>
            </div>
            <p>{priceLabel(duyenDish.price, language, true)}</p>
          </div>
        </div>
      )}
    </section>
  );
}
