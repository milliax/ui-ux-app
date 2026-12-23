import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { Stack } from 'expo-router/stack';
import { useState } from 'react';
import { Alert, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';

import { Button, Card, MachineIcon, Note, SectionTitle, StatusPill } from '@/components/ui';
import { C, STATUS } from '@/constants/theme';
import { HOLD_MS, PICKUP_LIMIT_MS, PROGRAMS, QUEUE_MAX, programOf, roomOf } from '@/lib/data';
import { hhmm, minsLeft, mmss } from '@/lib/format';
import { useStore } from '@/lib/store';

export default function MachineScreen() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const store = useStore();
  const { s, me } = store;
  const m = s.machines.find(x => x.id === id);
  const [program, setProgram] = useState('standard');
  if (!m) return <Text style={{ padding: 24 }}>找不到機台 {id}</Text>;

  const now = s.vnow;
  const look = STATUS[m.status];
  const run = (r: { ok: boolean; msg?: string }, okMsg?: string) => {
    if (!r.ok) Alert.alert('沒辦法這樣做', r.msg);
    else if (okMsg) Alert.alert(okMsg);
  };
  const mineReserved = m.status === 'reserved' && m.reservedBy === me;
  const inQueue = !!me && m.queue.includes(me);
  const mineUsing = m.owner === me && ['confirming', 'washing', 'pickup'].includes(m.status);
  const queueN = m.queue.length;

  return (
    <ScrollView contentContainerStyle={st.page}>
      <Stack.Screen options={{ title: m.id }} />

      {/* 機台面板：狀態燈＋螢幕 */}
      <Card style={{ padding: 0, overflow: 'hidden' }}>
        <View style={[st.lamp, { backgroundColor: look.color, shadowColor: look.color }]} />
        <View style={st.panel}>
          <MachineIcon size={44} />
          <View style={{ flex: 1, gap: 6 }}>
            <Text style={st.big}>{m.id}</Text>
            <Text style={st.sub}>{m.floor} {roomOf(m.id).name}・{roomOf(m.id).near}</Text>
            <StatusPill status={m.status} />
          </View>
        </View>
        <View style={[st.screen, { backgroundColor: look.soft }]}>
          {m.status === 'available' && <Text style={st.screenText}>可以使用{queueN ? '（候位 ' + queueN + ' 人）' : ''}</Text>}
          {m.status === 'washing' && <Text style={st.screenText}>剩餘 {minsLeft((m.endsAt ?? now) - now)} 分鐘・預計 {hhmm(m.endsAt ?? now)} 完成</Text>}
          {m.status === 'pickup' && (now - (m.doneAt ?? now) > PICKUP_LIMIT_MS
            ? <Text style={[st.screenText, { color: C.danger }]}>逾時未取衣・學號 {m.owner}（每 3 分鐘通知本人）</Text>
            : <Text style={st.screenText}>待收衣・請感應本人學生證解鎖</Text>)}
          {m.status === 'confirming' && <Text style={st.screenText}>{m.owner === me ? '已感應學生證，選好洗程後按啟動' : '有人正在啟動這台'}</Text>}
          {m.status === 'reserved' && <Text style={st.screenText}>已預約・保留 {mmss((m.holdUntil ?? now) - now)}，僅預約者學生證可啟動</Text>}
          {m.status === 'fault' && <Text style={st.screenText}>故障：{m.faultType}・已通報管理員</Text>}
          {m.status === 'offline' && <Text style={st.screenText}>連線中斷，App 暫時查不到這台的狀態</Text>}
        </View>
      </Card>

      {/* 預約與候位 */}
      {mineReserved && (
        <Card style={{ gap: 12 }}>
          <Text style={st.cardTitle}>保留倒數</Text>
          <View style={st.countBox}>
            <Text style={st.count}>{mmss((m.holdUntil ?? now) - now)}</Text>
          </View>
          <Note icon="card-outline" text="到場請感應本人學生證，現場其他人無法啟動這台。" color={C.purple} bg={C.purpleSoft} />
          <Text style={st.sub}>候位 {queueN}/{QUEUE_MAX} 人</Text>
          <Button title="取消預約" kind="outline" onPress={() => run(store.cancelReserve(m.id))} />
        </Card>
      )}
      {inQueue && (
        <Card style={{ gap: 12 }}>
          <Text style={st.cardTitle}>你在候位第 {m.queue.indexOf(me!) + 1} 位</Text>
          <Text style={st.sub}>機台空出來輪到你時，會通知你並保留 5 分鐘。不用在洗衣間等。</Text>
          <Button title="取消候位" kind="outline" onPress={() => run(store.cancelReserve(m.id))} />
        </Card>
      )}
      {!mineReserved && !inQueue && !mineUsing && m.status !== 'fault' && m.status !== 'offline' && (
        <Card style={{ gap: 12 }}>
          <Text style={st.cardTitle}>{m.status === 'available' && !queueN ? '預約這台' : '虛擬候位'}</Text>
          <Text style={st.sub}>
            {m.status === 'available' && !queueN
              ? '預約後為你保留 ' + HOLD_MS / 60000 + ' 分鐘，只有你的學生證能啟動。'
              : '目前候位 ' + queueN + '/' + QUEUE_MAX + ' 人。排到你時會保留 5 分鐘給你。'}
          </Text>
          <Button title={m.status === 'available' && !queueN ? '預約（保留 5 分鐘）' : queueN >= QUEUE_MAX ? '候位已滿' : '加入候位'} kind="purple" icon="time-outline"
            disabled={queueN >= QUEUE_MAX && !(m.status === 'available' && !queueN)} onPress={() => run(store.reserve(m.id))} />
          <Note text="保留 5 分鐘｜每 15 分鐘限預約 1 次｜每台最多 3 人候位" />
        </Card>
      )}

      {/* 啟動：選洗程 */}
      {m.status === 'confirming' && m.owner === me && (
        <Card style={{ gap: 10 }}>
          <Text style={st.cardTitle}>選擇洗程</Text>
          {s.doubleNext && <Note icon="cash-outline" text="累計違規 3 次，這次洗衣費用加倍" color={C.danger} bg={C.dangerSoft} />}
          {PROGRAMS.map(p => (
            <Pressable key={p.key} onPress={() => setProgram(p.key)} style={[st.prog, program === p.key && { borderColor: C.primary, backgroundColor: C.primarySoft }]}>
              <Ionicons name={program === p.key ? 'radio-button-on' : 'radio-button-off'} size={20} color={program === p.key ? C.primary : C.sub} />
              <Text style={st.progName}>{p.name}</Text>
              <Text style={st.sub}>{p.minutes} 分鐘・{hhmm(now + p.minutes * 60000)} 完成・<Text style={s.doubleNext ? { color: C.danger, fontWeight: '700' } : null}>NT${p.price * (s.doubleNext ? 2 : 1)}</Text></Text>
            </Pressable>
          ))}
          <Button title="啟動" icon="play" onPress={() => { const r = store.start(m.id, program); run(r); if (r.ok) router.push('/my-wash'); }} />
        </Card>
      )}
      {m.status === 'washing' && m.owner === me && (
        <Button title={'查看我的洗衣（' + programOf(m.program).name + '）'} kind="outline" onPress={() => router.push('/my-wash')} />
      )}

      {/* 展示用：模擬機台上的學生證感應區 */}
      {(m.status === 'available' || mineReserved || (m.status === 'reserved' && !mineReserved) || (m.status === 'pickup')) && (
        <Card style={{ gap: 10, borderStyle: 'dashed' }}>
          <SectionTitle>機台感應區（展示用）</SectionTitle>
          <Text style={st.sub}>{m.status === 'pickup' ? '模擬在機台上感應學生證解鎖門鎖，確認收衣後機台才會釋出。' : '模擬在機台上感應學生證。已預約的機台只認預約者的學生證。'}</Text>
          <Button title={m.status === 'pickup' ? '感應學生證解鎖取衣' : '感應學生證'} icon="card-outline" kind="outline"
            onPress={() => run(store.tapCard(m.id), m.status === 'pickup' ? '門鎖已解開，收衣完成，機台已釋出' : undefined)} />
        </Card>
      )}
      {m.status === 'fault' && (
        <Card style={{ gap: 10, borderStyle: 'dashed' }}>
          <SectionTitle>管理員（展示用）</SectionTitle>
          <Button title="模擬維修完成" icon="construct-outline" kind="outline" onPress={() => store.repair(m.id)} />
        </Card>
      )}

      <Button title="異常回報" kind="ghost" icon="warning-outline" onPress={() => router.push({ pathname: '/report/[id]', params: { id: m.id } })} />
    </ScrollView>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 48 },
  lamp: { height: 8, shadowOpacity: 0.8, shadowRadius: 8, shadowOffset: { width: 0, height: 2 } },
  panel: { flexDirection: 'row', alignItems: 'center', gap: 14, padding: 16 },
  big: { fontSize: 28, fontWeight: '800', color: C.text },
  screen: { paddingVertical: 12, paddingHorizontal: 16 },
  screenText: { fontSize: 15, fontWeight: '700', color: C.text },
  cardTitle: { fontSize: 17, fontWeight: '800', color: C.text },
  sub: { fontSize: 14, color: C.sub },
  countBox: { backgroundColor: C.purpleSoft, borderRadius: 14, paddingVertical: 14, alignItems: 'center' },
  count: { fontSize: 48, fontWeight: '800', color: '#2B1B6B', fontVariant: ['tabular-nums'] },
  prog: { flexDirection: 'row', alignItems: 'center', gap: 10, borderWidth: 1.5, borderColor: C.line, borderRadius: 12, padding: 12 },
  progName: { fontSize: 16, fontWeight: '700', color: C.text, flex: 1 },
});
