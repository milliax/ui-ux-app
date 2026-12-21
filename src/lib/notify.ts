import { Platform } from 'react-native';
import * as Notifications from 'expo-notifications';

import type { NotifyPrefs } from './types';

const native = Platform.OS !== 'web';

if (native) {
  Notifications.setNotificationHandler({
    handleNotification: async () => ({ shouldShowBanner: true, shouldShowList: true, shouldPlaySound: true, shouldSetBadge: false }),
  });
}

export async function ensurePermission(): Promise<boolean> {
  if (!native) return false;
  const cur = await Notifications.getPermissionsAsync();
  if (cur.granted) return true;
  const req = await Notifications.requestPermissionsAsync();
  return req.granted;
}

export async function cancelWashNotifications() {
  if (!native) return;
  const all = await Notifications.getAllScheduledNotificationsAsync();
  await Promise.all(all.filter(n => n.content.data?.kind === 'wash').map(n => Notifications.cancelScheduledNotificationAsync(n.identifier)));
}

/**
 * 洗衣提醒：完成前 5 分鐘、完成時、完成後 5 分鐘。
 * vnow／endsAt 是 App 內的時間；speed 是展示模式的加速倍數，換算成真實秒數排程。
 */
export async function scheduleWashNotifications(machineId: string, endsAt: number, vnow: number, speed: number, prefs: NotifyPrefs) {
  if (!native) return;
  await cancelWashNotifications();
  if (!(await ensurePermission())) return;
  const items: { at: number; title: string; body: string; on: boolean }[] = [
    { at: endsAt - 5 * 60_000, title: '快洗好了', body: machineId + ' 再 5 分鐘完成，準備去收衣服。', on: prefs.before5 },
    { at: endsAt, title: '洗好了', body: machineId + ' 洗衣完成，請在 15 分鐘內感應學生證取衣。', on: prefs.done },
    { at: endsAt + 5 * 60_000, title: '還沒取衣', body: machineId + ' 已完成 5 分鐘，超過 15 分鐘未取衣會記違規一次並在機台顯示學號。', on: prefs.after5 },
  ];
  // 超過 15 分鐘還沒取衣：每 3 分鐘提醒一次（最多 10 次），機台上會顯示學號
  for (let k = 0; k < 10; k++) {
    items.push({ at: endsAt + (15 + 3 * k) * 60_000, title: '逾時未取衣', body: machineId + ' 已超過取衣時間，你的學號正顯示在機台上，請盡快取衣。', on: true });
  }
  for (const it of items) {
    if (!it.on) continue;
    const seconds = Math.round((it.at - vnow) / speed / 1000);
    if (seconds < 1) continue;
    await Notifications.scheduleNotificationAsync({
      content: { title: it.title, body: it.body, data: { kind: 'wash', machineId } },
      trigger: { type: Notifications.SchedulableTriggerInputTypes.TIME_INTERVAL, seconds },
    });
  }
}
