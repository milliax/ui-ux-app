import { PICKUP_LIMIT_MS, QUEUE_MAX } from './data';
import { minsLeft, mmss } from './format';
import type { Machine } from './types';

export function machineHint(m: Machine, now: number, me: string | null): string {
  switch (m.status) {
    case 'washing': return '剩 ' + minsLeft((m.endsAt ?? now) - now) + ' 分' + (m.owner === me ? '・你的' : '');
    case 'pickup': {
      const late = now - (m.doneAt ?? now) > PICKUP_LIMIT_MS;
      if (m.owner === me) return late ? '逾時！快去取衣' : '你的衣服洗好了';
      return late ? '逾時未取・' + m.owner : '洗好 ' + minsLeft(now - (m.doneAt ?? now)) + ' 分';
    }
    case 'reserved': return (m.reservedBy === me ? '為你保留 ' : '保留 ') + mmss((m.holdUntil ?? now) - now);
    case 'confirming': return m.owner === me ? '請按啟動' : '有人正在啟動';
    case 'fault': return m.faultType ?? '';
    case 'offline': return '暫時查不到狀態';
    default: return m.queue.length ? '候位 ' + m.queue.length + '/' + QUEUE_MAX : '';
  }
}
