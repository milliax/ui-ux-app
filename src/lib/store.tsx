import AsyncStorage from '@react-native-async-storage/async-storage';
import { createContext, useCallback, useContext, useEffect, useRef, useState, type ReactNode } from 'react';

import {
  BAN_AFTER, DORM, HOLD_MS, MIN, NAG_MS, PICKUP_LIMIT_MS, QUEUE_MAX, RESERVE_COOLDOWN_MS,
  programOf, randomOther, seedCases, seedHistory, seedMachines,
} from './data';
import { cancelWashNotifications, scheduleWashNotifications } from './notify';
import type { FaultCase, FaultType, Machine, NotifyPrefs, User, Violation, WashRecord } from './types';

export type State = {
  user: User | null;
  vnow: number; // App 內時間（展示模式可以加速）
  realAt: number; // 上次更新時的真實時間
  speed: 1 | 60;
  machines: Machine[];
  history: WashRecord[];
  cases: FaultCase[];
  violations: Violation[];
  /** 累計違規 3 次：下次洗衣費用加倍 */
  doubleNext: boolean;
  lastReserveAt: number | null;
  prefs: NotifyPrefs;
  toast: { id: number; text: string } | null;
};

type Result = { ok: true } | { ok: false; msg: string };
const ok: Result = { ok: true };
const fail = (msg: string): Result => ({ ok: false, msg });

const KEY = 'dormlaundry.state.v1';

function initial(): State {
  const now = Date.now();
  return {
    user: null, vnow: now, realAt: now, speed: 1,
    machines: seedMachines(now), history: seedHistory(now), cases: seedCases(now),
    violations: [{ id: 'v0', machineId: '7F-01', at: now - 11 * 24 * 60 * MIN, consumed: false }],
    doubleNext: false, lastReserveAt: null,
    prefs: { before5: true, done: true, after5: true },
    toast: null,
  };
}

/** 機台空出來時：有人候位就保留給第一位 5 分鐘，否則變可使用 */
function release(m: Machine, now: number): Machine {
  const base: Machine = { id: m.id, floor: m.floor, status: 'available', queue: [...m.queue] };
  const next = base.queue.shift();
  if (next) {
    base.status = 'reserved';
    base.reservedBy = next;
    base.holdUntil = now + HOLD_MS;
    base.nextAt = now + (1 + Math.random() * 3) * MIN;
  }
  return base;
}

/** 推進時間：洗完轉待收衣、保留到期、違規判定、模擬其他人使用 */
function advance(s: State, now: number): State {
  const me = s.user?.studentId;
  let { violations, doubleNext, history, toast } = s;
  const say = (text: string) => { toast = { id: (toast?.id ?? 0) + 1, text }; };
  const machines = s.machines.map(m0 => {
    let m = m0;
    if (m.status === 'washing' && m.endsAt && now >= m.endsAt) {
      m = { ...m, status: 'pickup', doneAt: m.endsAt, nextAt: m.owner === me ? undefined : now + (2 + Math.random() * 14) * MIN };
      if (m.owner === me) say(m.id + ' 洗好了，請在 15 分鐘內感應學生證取衣');
    }
    if (m.status === 'pickup' && m.owner === me && me && m.doneAt && !m.violated && now >= m.doneAt + PICKUP_LIMIT_MS) {
      m = { ...m, violated: true, nagAt: now + NAG_MS };
      violations = [...violations, { id: 'v' + now, machineId: m.id, at: now, consumed: false }];
      const active = violations.filter(v => !v.consumed);
      if (active.length >= BAN_AFTER) {
        doubleNext = true;
        violations = violations.map(v => ({ ...v, consumed: true }));
        say('累計違規 3 次，下次洗衣費用加倍；機台已顯示你的學號');
      } else {
        say(m.id + ' 超過 15 分鐘未取衣，記違規 1 次（' + active.length + '/3），機台已顯示你的學號');
      }
    } else if (m.status === 'pickup' && m.owner === me && m.violated && m.nagAt && now >= m.nagAt) {
      m = { ...m, nagAt: now + NAG_MS };
      say(m.id + ' 還沒取衣！你的學號正顯示在機台上，請盡快取衣');
    }
    if (m.status === 'reserved' && m.holdUntil && now >= m.holdUntil) {
      if (m.reservedBy === me) say(m.id + ' 保留時間到了，預約已取消');
      m = release(m, now);
    }
    if (me && m.status === 'reserved' && m.reservedBy === me && m0.reservedBy !== me) say('輪到你了！' + m.id + ' 為你保留 5 分鐘');
    // 模擬其他使用者
    if (m.nextAt && now >= m.nextAt) {
      if (m.status === 'reserved' && m.reservedBy && m.reservedBy !== me) m = { ...m, status: 'confirming', owner: m.reservedBy, reservedBy: undefined, holdUntil: undefined, nextAt: now + MIN };
      else if (m.status === 'confirming' && m.owner !== me) {
        const p = programOf(Math.random() < 0.3 ? 'quick' : 'standard');
        m = { ...m, status: 'washing', program: p.key, startedAt: now, endsAt: now + p.minutes * MIN, nextAt: undefined };
      } else if (m.status === 'pickup' && m.owner !== me) m = release(m, now);
      else m = { ...m, nextAt: undefined };
    }
    if (m.status === 'available' && Math.random() < 0.0008 * (s.speed === 60 ? 1 : 0.2)) {
      m = { ...m, status: 'confirming', owner: randomOther(), nextAt: now + MIN };
    }
    return m;
  });
  return { ...s, machines, violations, doubleNext, history, toast, vnow: now };
}

type Ctx = {
  s: State;
  ready: boolean;
  me: string | null;
  myWash: Machine | undefined;
  myReservation: Machine | undefined;
  myQueue: { machine: Machine; position: number } | undefined;
  login: (u: User) => void;
  logout: () => void;
  reserve: (id: string) => Result;
  cancelReserve: (id: string) => Result;
  tapCard: (id: string) => Result;
  start: (id: string, program: string) => Result;
  report: (id: string, type: FaultType, desc: string, source?: 'app' | 'machine') => Result;
  repair: (id: string) => void;
  setPrefs: (p: Partial<NotifyPrefs>) => void;
  setSpeed: (v: 1 | 60) => void;
  resetDemo: () => void;
  dismissToast: () => void;
};

const StoreCtx = createContext<Ctx | null>(null);

export function StoreProvider({ children }: { children: ReactNode }) {
  const [s, setState] = useState<State>(initial);
  const [ready, setReady] = useState(false);
  const ref = useRef(s);
  const set = useCallback((next: State) => { ref.current = next; setState(next); }, []);

  useEffect(() => {
    AsyncStorage.getItem(KEY).then(raw => {
      if (raw) {
        try {
          const saved = JSON.parse(raw) as State & { bannedUntil?: number | null };
          // 舊版資料：禁止洗衣改成下次加倍、宿舍改十三舍
          saved.doubleNext = !!saved.doubleNext || !!(saved.bannedUntil && saved.bannedUntil > saved.vnow);
          delete saved.bannedUntil;
          if (saved.user) saved.user = { ...saved.user, dorm: DORM };
          // 舊版樓層或台數不同，改成跟現場一樣 2F–9F、每層 2 台洗衣機：機台重設，自己的紀錄留著
          const fresh = seedMachines(saved.vnow);
          if (saved.machines.map(m => m.id).join() !== fresh.map(m => m.id).join()) {
            saved.machines = fresh;
            const ids = new Set(fresh.map(m => m.id));
            const fix = <T extends { machineId: string }>(x: T): T => (ids.has(x.machineId) ? x : { ...x, machineId: x.machineId.slice(0, 2) + '-02' });
            saved.history = saved.history.map(fix);
            saved.cases = saved.cases.map(fix);
            saved.violations = saved.violations.map(fix);
          }
          const real = Date.now();
          const caught = advance({ ...saved, toast: null }, saved.vnow + (real - saved.realAt) * saved.speed);
          set({ ...caught, realAt: real });
        } catch { /* 壞掉就用初始資料 */ }
      }
      setReady(true);
    });
  }, [set]);

  useEffect(() => {
    const t = setInterval(() => {
      const cur = ref.current;
      const real = Date.now();
      set({ ...advance(cur, cur.vnow + (real - cur.realAt) * cur.speed), realAt: real });
    }, 1000);
    return () => clearInterval(t);
  }, [set]);

  useEffect(() => {
    if (!ready) return;
    const { toast, ...rest } = s;
    AsyncStorage.setItem(KEY, JSON.stringify({ ...rest, toast: null }));
  }, [s, ready]);

  const me = s.user?.studentId ?? null;
  const update = (id: string, fn: (m: Machine) => Machine, extra?: Partial<State>) => {
    const cur = ref.current;
    set({ ...cur, ...extra, machines: cur.machines.map(m => (m.id === id ? fn(m) : m)) });
  };
  const find = (id: string) => ref.current.machines.find(m => m.id === id);

  const value: Ctx = {
    s, ready, me,
    myWash: s.machines.find(m => m.owner === me && me && ['confirming', 'washing', 'pickup'].includes(m.status)),
    myReservation: s.machines.find(m => m.status === 'reserved' && m.reservedBy === me && me),
    myQueue: (() => {
      const m = s.machines.find(x => me && x.queue.includes(me));
      return m ? { machine: m, position: m.queue.indexOf(me!) + 1 } : undefined;
    })(),
    login: u => set({ ...ref.current, user: u }),
    logout: () => { cancelWashNotifications(); set({ ...ref.current, user: null }); },

    reserve: id => {
      const cur = ref.current;
      const m = find(id);
      if (!m || !me) return fail('找不到機台');
      if (cur.machines.some(x => (x.status === 'reserved' && x.reservedBy === me) || x.queue.includes(me)))
        return fail('你已經有一個預約或候位了，取消後才能再預約');
      if (cur.lastReserveAt && cur.vnow - cur.lastReserveAt < RESERVE_COOLDOWN_MS)
        return fail('15 分鐘內只能預約一次，還要等 ' + Math.ceil((RESERVE_COOLDOWN_MS - (cur.vnow - cur.lastReserveAt)) / MIN) + ' 分鐘');
      if (m.status === 'fault' || m.status === 'offline') return fail('這台目前不能使用');
      if (m.status === 'available' && m.queue.length === 0) {
        update(id, x => ({ ...x, status: 'reserved', reservedBy: me, holdUntil: cur.vnow + HOLD_MS, nextAt: undefined }), { lastReserveAt: cur.vnow });
        return ok;
      }
      if (m.queue.length >= QUEUE_MAX) return fail('這台候位已經滿 3 人了');
      update(id, x => ({ ...x, queue: [...x.queue, me] }), { lastReserveAt: cur.vnow });
      return ok;
    },

    cancelReserve: id => {
      const m = find(id);
      if (!m || !me) return fail('找不到機台');
      if (m.status === 'reserved' && m.reservedBy === me) { update(id, x => release(x, ref.current.vnow)); return ok; }
      if (m.queue.includes(me)) { update(id, x => ({ ...x, queue: x.queue.filter(q => q !== me) })); return ok; }
      return fail('你沒有預約這台');
    },

    tapCard: id => {
      const cur = ref.current;
      const m = find(id);
      if (!m || !me) return fail('找不到機台');
      if (m.status === 'pickup') {
        if (m.owner !== me) return fail('學生證不符，只有洗衣的人能解鎖取衣');
        const late = !!m.violated;
        const rec: WashRecord = { id: 'h' + cur.vnow, machineId: m.id, program: m.program ?? 'standard', startedAt: m.startedAt ?? cur.vnow, endedAt: m.doneAt ?? cur.vnow, pickedAt: cur.vnow, paid: m.paid, result: late ? '逾時取衣' : '已完成' };
        cancelWashNotifications();
        update(id, x => release(x, cur.vnow), { history: [rec, ...cur.history] });
        return ok;
      }
      if (cur.machines.some(x => x.owner === me && ['confirming', 'washing', 'pickup'].includes(x.status) && x.id !== id))
        return fail('你已經有一台在使用中');
      if (m.status === 'reserved') {
        if (m.reservedBy !== me) return fail('這台已被預約，只有預約者的學生證能啟動');
        update(id, x => ({ ...x, status: 'confirming', owner: me, reservedBy: undefined, holdUntil: undefined, nextAt: undefined }));
        return ok;
      }
      if (m.status === 'available') {
        if (m.queue.length) return fail('這台有人候位中');
        update(id, x => ({ ...x, status: 'confirming', owner: me, nextAt: undefined }));
        return ok;
      }
      if (m.status === 'confirming' && m.owner === me) return ok;
      return fail('這台目前無法啟動（' + m.status + '）');
    },

    start: (id, programKey) => {
      const cur = ref.current;
      const m = find(id);
      if (!m || m.status !== 'confirming' || m.owner !== me) return fail('請先感應學生證');
      const p = programOf(programKey);
      const endsAt = cur.vnow + p.minutes * MIN;
      const paid = p.price * (cur.doubleNext ? 2 : 1);
      update(id, x => ({ ...x, status: 'washing', program: p.key, startedAt: cur.vnow, endsAt, violated: false, nagAt: undefined, paid }), { doubleNext: false });
      scheduleWashNotifications(id, endsAt, cur.vnow, cur.speed, cur.prefs);
      return ok;
    },

    report: (id, type, desc, source = 'app') => {
      const cur = ref.current;
      const m = find(id);
      if (!m) return fail('找不到機台');
      if (source === 'app' && desc.trim().length < 5) return fail('請用文字描述故障情況（至少 5 個字）再送出');
      const c: FaultCase = { id: 'c' + cur.vnow, machineId: id, type, desc: desc.trim(), at: cur.vnow, source, status: '處理中' };
      let history = cur.history;
      if (m.owner === me && (m.status === 'washing' || m.status === 'confirming')) {
        history = [{ id: 'h' + cur.vnow, machineId: id, program: m.program ?? 'standard', startedAt: m.startedAt ?? cur.vnow, endedAt: cur.vnow, result: '異常中止' }, ...history];
        cancelWashNotifications();
      }
      update(id, x => ({ id: x.id, floor: x.floor, status: 'fault', faultType: type, queue: [] }), { cases: [c, ...cur.cases], history });
      return ok;
    },

    repair: id => {
      const cur = ref.current;
      update(id, x => ({ id: x.id, floor: x.floor, status: 'available', queue: [] }), {
        cases: cur.cases.map(c => (c.machineId === id && c.status === '處理中' ? { ...c, status: '已修復' } : c)),
      });
    },

    setPrefs: p => {
      const cur = ref.current;
      const prefs = { ...cur.prefs, ...p };
      set({ ...cur, prefs });
      const w = cur.machines.find(m => m.owner === me && m.status === 'washing');
      if (w?.endsAt) scheduleWashNotifications(w.id, w.endsAt, cur.vnow, cur.speed, prefs);
    },
    setSpeed: v => {
      const cur = ref.current;
      set({ ...cur, speed: v });
      const w = cur.machines.find(m => m.owner === me && m.status === 'washing');
      if (w?.endsAt) scheduleWashNotifications(w.id, w.endsAt, cur.vnow, v, cur.prefs);
    },
    resetDemo: () => {
      cancelWashNotifications();
      const fresh = initial();
      set({ ...fresh, user: ref.current.user });
    },
    dismissToast: () => set({ ...ref.current, toast: null }),
  };
  return <StoreCtx.Provider value={value}>{children}</StoreCtx.Provider>;
}

export function useStore() {
  const c = useContext(StoreCtx);
  if (!c) throw new Error('StoreProvider missing');
  return c;
}
