import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { ProgressRing } from '@/components/progress-ring';
import { Button, Card, MachineIcon, Note, StatusPill } from '@/components/ui';
import { C, STATUS } from '@/constants/theme';
import { PICKUP_LIMIT_MS, programOf } from '@/lib/data';
import { hhmm, minsLeft, mmss } from '@/lib/format';
import { useStore } from '@/lib/store';
import type { NotifyPrefs } from '@/lib/types';

export default function MyWash() {
  const { s, myWash: m, myReservation, myQueue, setPrefs, tapCard } = useStore();
  const now = s.vnow;
  const prefRows: { key: keyof NotifyPrefs; label: string }[] = [
    { key: 'before5', label: '完成前 5 分鐘' },
    { key: 'done', label: '洗衣完成時' },
    { key: 'after5', label: '完成後 5 分鐘' },
  ];

  return (
    <ScrollView contentContainerStyle={st.page}>
      {s.doubleNext && <Note icon="cash-outline" text="累計違規 3 次，下次洗衣費用加倍" color={C.danger} bg={C.dangerSoft} />}

      {!m && (
        <Card style={{ alignItems: 'center', gap: 10, paddingVertical: 30 }}>
          <MachineIcon size={48} color="#A3ACB8" />
          <Text style={st.empty}>目前沒有在洗的衣服</Text>
          {myReservation && <Text style={st.sub}>你預約了 {myReservation.id}，保留到 {mmss((myReservation.holdUntil ?? now) - now)} 後</Text>}
          {myQueue && <Text style={st.sub}>你在 {myQueue.machine.id} 候位第 {myQueue.position} 位</Text>}
          <Button title="找空的洗衣機" icon="search" onPress={() => router.push('/')} style={{ alignSelf: 'stretch', marginTop: 6 }} />
        </Card>
      )}

      {m && (
        <Card style={{ gap: 14 }}>
          <View style={st.head}>
            <MachineIcon size={30} />
            <Text style={st.id}>{m.id}</Text>
            <StatusPill status={m.status} />
          </View>
          {m.status === 'washing' && (() => {
            const p = programOf(m.program);
            const total = (m.endsAt ?? now) - (m.startedAt ?? now);
            const left = (m.endsAt ?? now) - now;
            return (
              <View style={st.ringRow}>
                <ProgressRing progress={1 - left / total} label="預估剩餘" value={String(minsLeft(left))} unit="分鐘" color={STATUS.washing.color} />
                <View style={{ gap: 14, flex: 1 }}>
                  <View><Text style={st.k}>洗程</Text><Text style={st.v}>{p.name}</Text></View>
                  <View><Text style={st.k}>總洗程</Text><Text style={st.v}>{p.minutes} 分鐘</Text></View>
                  <View><Text style={st.k}>預計完成</Text><Text style={st.v}>{hhmm(m.endsAt ?? now)}</Text></View>
                </View>
              </View>
            );
          })()}
          {m.status === 'confirming' && (
            <>
              <Text style={st.sub}>已感應學生證，還沒按啟動。</Text>
              <Button title="選洗程並啟動" onPress={() => router.push({ pathname: '/machine/[id]', params: { id: m.id } })} />
            </>
          )}
          {m.status === 'pickup' && (() => {
            const left = (m.doneAt ?? now) + PICKUP_LIMIT_MS - now;
            return (
              <View style={{ gap: 12, alignItems: 'center' }}>
                <ProgressRing progress={left / PICKUP_LIMIT_MS} label={m.violated ? '已超過取衣時間' : '取衣剩餘'} value={m.violated ? '逾時' : mmss(left)} color={m.violated ? C.danger : STATUS.pickup.color} />
                <Text style={st.sub}>{hhmm(m.doneAt ?? now)} 洗好了，到機台感應學生證解鎖門鎖取衣。</Text>
                {m.violated && <Note icon="alert-circle" text={'已逾時：機台正顯示你的學號 ' + m.owner + '，每 3 分鐘會再提醒你一次。'} color={C.danger} bg={C.dangerSoft} />}
                <Button title="感應學生證解鎖取衣（展示）" icon="lock-open-outline" onPress={() => tapCard(m.id)} style={{ alignSelf: 'stretch' }} />
              </View>
            );
          })()}
        </Card>
      )}

      <Card style={{ gap: 4 }}>
        <Text style={st.cardTitle}>洗衣通知</Text>
        {prefRows.map(r => (
          <View key={r.key} style={st.pref}>
            <Ionicons name="notifications-outline" size={20} color={C.text} />
            <Text style={st.prefText}>{r.label}</Text>
            <Switch value={s.prefs[r.key]} onValueChange={v => setPrefs({ [r.key]: v })} trackColor={{ true: C.primary }} />
          </View>
        ))}
      </Card>
      <Note icon="information-circle-outline" text="超過 15 分鐘未取衣記違規 1 次，機台會顯示學號並每 3 分鐘提醒；累計 3 次，下次洗衣費用加倍。" color={C.primaryDark} bg={C.primarySoft} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 40 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  id: { fontSize: 24, fontWeight: '800', color: C.text, flex: 1 },
  ringRow: { flexDirection: 'row', alignItems: 'center', gap: 16 },
  k: { fontSize: 13, color: C.sub },
  v: { fontSize: 20, fontWeight: '800', color: C.text },
  empty: { fontSize: 17, fontWeight: '700', color: C.text },
  sub: { fontSize: 14, color: C.sub, textAlign: 'center' },
  cardTitle: { fontSize: 16, fontWeight: '800', color: C.text, marginBottom: 4 },
  pref: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 6 },
  prefText: { flex: 1, fontSize: 16, color: C.text },
});
