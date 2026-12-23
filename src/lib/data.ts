import type { FaultCase, Machine, Program, WashRecord } from './types';

export const PROGRAMS: Program[] = [
  { key: 'standard', name: '標準洗程', minutes: 40, price: 20 },
  { key: 'quick', name: '快洗', minutes: 25, price: 15 },
  { key: 'heavy', name: '強力洗', minutes: 55, price: 25 },
  { key: 'bedding', name: '被單棉被', minutes: 60, price: 30 },
];
export const programOf = (key?: string) => PROGRAMS.find(p => p.key === key) ?? PROGRAMS[0];

export const FLOORS = ['2F', '3F', '4F', '5F', '6F', '7F', '8F', '9F'];
export const MIN = 60_000;
export const HOLD_MS = 5 * MIN; // 預約保留 5 分鐘
export const RESERVE_COOLDOWN_MS = 15 * MIN; // 15 分鐘內只能預約一次
export const QUEUE_MAX = 3; // 一次最多排 3 人
export const PICKUP_LIMIT_MS = 15 * MIN; // 超過 15 分鐘未取衣記違規
export const BAN_AFTER = 3; // 累計 3 次違規，下次洗衣費用加倍
export const NAG_MS = 3 * MIN; // 逾時未取衣，每 3 分鐘提醒一次
export const DORM = '十三舍';

const others = ['111550001', '111550002', '112550003', '112550004', '113550005', '113550006'];
export const randomOther = () => others[Math.floor(Math.random() * others.length)];

/** 每層兩間洗衣間，在左右兩端樓梯的對面，各 1 台洗衣機、1 台烘衣機；App 只管洗衣機。十三舍 2F–9F 每層都一樣 */
export const ROOMS = [
  { key: 'left', name: '左側洗衣間', near: '左側樓梯對面', nums: [1] },
  { key: 'right', name: '右側洗衣間', near: '右側樓梯對面', nums: [2] },
] as const;
export const roomOf = (id: string) => ROOMS.find(r => (r.nums as readonly number[]).includes(Number(id.slice(-2)))) ?? ROOMS[0];

/** 展示用的機台初始狀態 */
export function seedMachines(now: number): Machine[] {
  const list: Machine[] = [];
  const layout: Record<string, Machine['status'][]> = {
    '2F': ['available', 'washing'],
    '3F': ['washing', 'available'],
    '4F': ['pickup', 'washing'],
    '5F': ['available', 'fault'],
    '6F': ['reserved', 'pickup'],
    '7F': ['washing', 'available'],
    '8F': ['confirming', 'offline'],
    '9F': ['available', 'available'],
  };
  for (const floor of FLOORS) {
    layout[floor].forEach((status, i) => {
      const id = floor + '-' + String(i + 1).padStart(2, '0');
      const m: Machine = { id, floor, status, queue: [] };
      const mins = id === '7F-01' ? 22 : 8 + ((i * 7 + floor.charCodeAt(0)) % 30);
      if (status === 'washing') {
        m.owner = randomOther();
        m.program = 'standard';
        m.startedAt = now - (40 - mins) * MIN;
        m.endsAt = now + mins * MIN;
      } else if (status === 'confirming') {
        m.owner = randomOther();
        m.nextAt = now + MIN;
      } else if (status === 'pickup') {
        m.owner = randomOther();
        m.program = 'standard';
        // 6F-02 展示「逾時未取衣、顯示學號」
        const overdue = id === '6F-02';
        m.doneAt = now - (overdue ? 19 : 3) * MIN;
        m.nextAt = now + mins * MIN;
      } else if (status === 'reserved') {
        m.reservedBy = randomOther();
        m.holdUntil = now + 4 * MIN + 32_000;
        m.queue = [randomOther()];
        m.nextAt = now + 3 * MIN;
      } else if (status === 'fault') {
        m.faultType = '投幣失敗';
      }
      list.push(m);
    });
  }
  return list;
}

export function seedHistory(now: number): WashRecord[] {
  const day = 24 * 60 * MIN;
  return [
    { id: 'h1', machineId: '7F-02', program: 'standard', startedAt: now - 4 * day, endedAt: now - 4 * day + 40 * MIN, pickedAt: now - 4 * day + 44 * MIN, result: '已完成' },
    { id: 'h2', machineId: '7F-01', program: 'standard', startedAt: now - 6 * day, endedAt: now - 6 * day + 40 * MIN, pickedAt: now - 6 * day + 41 * MIN, result: '已完成' },
    { id: 'h3', machineId: '7F-01', program: 'quick', startedAt: now - 11 * day, endedAt: now - 11 * day + 25 * MIN, pickedAt: now - 11 * day + 47 * MIN, result: '逾時取衣' },
    { id: 'h4', machineId: '5F-02', program: 'bedding', startedAt: now - 23 * day, endedAt: now - 23 * day + 60 * MIN, pickedAt: now - 23 * day + 66 * MIN, result: '已完成' },
    { id: 'h5', machineId: '7F-02', program: 'standard', startedAt: now - 38 * day, endedAt: now - 38 * day + 12 * MIN, result: '異常中止' },
  ];
}

export function seedCases(now: number): FaultCase[] {
  const day = 24 * 60 * MIN;
  return [
    { id: 'c1', machineId: '7F-02', type: '投幣失敗', desc: '投入硬幣後，機台仍無法啟動。', at: now - 38 * day, source: 'app', status: '已修復' },
  ];
}
