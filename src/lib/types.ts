export type MachineStatus = 'available' | 'confirming' | 'washing' | 'pickup' | 'reserved' | 'fault' | 'offline';
export type FaultType = '投幣失敗' | '機台不會動' | '其他問題';

export type Program = { key: string; name: string; minutes: number; price: number };

export type Machine = {
  id: string; // 7F-02
  floor: string; // 7F
  status: MachineStatus;
  owner?: string; // 正在使用的學號
  program?: string;
  startedAt?: number;
  endsAt?: number;
  doneAt?: number;
  reservedBy?: string;
  holdUntil?: number;
  queue: string[]; // 候位的學號（不含目前保留者），最多 3 人
  faultType?: FaultType;
  /** 模擬其他使用者：在這個時間點做下一個動作 */
  nextAt?: number;
  violated?: boolean;
  /** 逾時未取衣：下次提醒時間（每 3 分鐘一次） */
  nagAt?: number;
  /** 這次洗衣實付金額（違規加倍時是兩倍） */
  paid?: number;
};

export type User = { studentId: string; name: string; dorm: string; floor: string };

export type WashRecord = {
  id: string;
  machineId: string;
  program: string;
  startedAt: number;
  endedAt: number;
  pickedAt?: number;
  paid?: number;
  result: '已完成' | '逾時取衣' | '異常中止';
};

export type FaultCase = {
  id: string;
  machineId: string;
  type: FaultType;
  desc: string;
  at: number;
  source: 'app' | 'machine';
  status: '處理中' | '已修復';
};

export type Violation = { id: string; machineId: string; at: number; consumed: boolean };

export type NotifyPrefs = { before5: boolean; done: boolean; after5: boolean };
