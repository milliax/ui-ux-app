import { QUEUE_MAX } from './data';
import { minsLeft, mmss } from './format';
import type { Machine } from './types';

export function machineHint(m: Machine, now: number, me: string | null): string {
  switch (m.status) {
    case 'washing': return '剩 ' + minsLeft((m.endsAt ?? now) - now) + ' 分' + (m.owner === me ? '・你的' : '');
    case 'pickup': return m.owner === me ? '你的衣服洗好了' : '洗好 ' + minsLeft(now - (m.doneAt ?? now)) + ' 分';
    case 'reserved': return (m.reservedBy === me ? '為你保留 ' : '保留 ') + mmss((m.holdUntil ?? now) - now);
    case 'confirming': return m.owner === me ? '請按啟動' : '有人正在啟動';
    case 'fault': return m.faultType ?? '';
    case 'offline': return '暫時查不到狀態';
    default: return m.queue.length ? '候位 ' + m.queue.length + '/' + QUEUE_MAX : '';
  }
}
