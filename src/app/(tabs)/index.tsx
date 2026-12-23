import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Card, Chip, MachineIcon, StatusPill } from '@/components/ui';
import { C, STATUS, STATUS_ORDER } from '@/constants/theme';
import { DORM, FLOORS, ROOMS, roomOf } from '@/lib/data';
import { mmss } from '@/lib/format';
import { machineHint } from '@/lib/hint';
import { useStore } from '@/lib/store';
import type { MachineStatus } from '@/lib/types';

export default function Home() {
  const { s, me, myReservation, myQueue, myWash } = useStore();
  const [floor, setFloor] = useState(s.user?.floor ?? '7F');
  const [filter, setFilter] = useState<'all' | MachineStatus>('all');
  const list = s.machines.filter(m => m.floor === floor);
  const shown = filter === 'all' ? list : list.filter(m => m.status === filter);
  const freeOf = (f: string) => s.machines.filter(m => m.floor === f && m.status === 'available' && !m.queue.length).length;
  const free = freeOf(floor);
  const myFloor = s.user?.floor ?? '7F';
  const open = (id: string) => router.push({ pathname: '/machine/[id]', params: { id } });

  return (
    <SafeAreaView edges={['top']} style={{ flex: 1, backgroundColor: C.bg }}>
      <ScrollView contentContainerStyle={st.page}>
        <Text style={st.title}>{s.user?.dorm ?? DORM}洗衣間</Text>
        {/* 跨樓層一覽：一次看到每層還有幾台可用，點一下切換 */}
        <View style={st.floors}>
          {FLOORS.map(f => {
            const n = freeOf(f);
            const on = f === floor;
            return (
              <Pressable key={f} onPress={() => setFloor(f)} accessibilityRole="button" accessibilityState={{ selected: on }}
                accessibilityLabel={f + ' 可用 ' + n + ' 台'} style={[st.floorBox, on && st.floorOn]}>
                <View style={st.floorCount}>
                  <Text style={[st.floorName, on && { color: C.primaryDark }]}>{f}</Text>
                  <View style={[st.floorDot, { backgroundColor: n ? STATUS.available.color : C.danger }]} />
                  <Text style={st.floorN}>{n}台</Text>
                </View>
                <Text style={st.floorMine}>{f === myFloor ? '目前樓層' : ' '}</Text>
              </Pressable>
            );
          })}
        </View>
        <View style={st.divider}>
          <View style={st.divLine} />
          <Text style={st.divText}>{floor} 洗衣間</Text>
          <View style={st.divLine} />
        </View>

        <View style={[st.banner, { backgroundColor: free ? C.primarySoft : '#EEF0F2' }]}>
          <MachineIcon size={24} color={free ? C.primaryDark : C.sub} />
          <Text style={st.bannerText}>可用 <Text style={{ color: free ? C.primaryDark : C.sub, fontSize: 24 }}>{free}</Text> 台</Text>
          <Text style={st.bannerSub}>／共 {list.length} 台</Text>
        </View>

        {myWash && (
          <Pressable onPress={() => router.push('/my-wash')}>
            <Card style={[st.mine, { borderColor: STATUS[myWash.status].color }]}>
              <Ionicons name="water" size={20} color={STATUS[myWash.status].color} />
              <Text style={st.mineText}>{myWash.id}・{machineHint(myWash, s.vnow, me)}</Text>
              <Ionicons name="chevron-forward" size={18} color={C.sub} />
            </Card>
          </Pressable>
        )}
        {myReservation && (
          <Pressable onPress={() => open(myReservation.id)}>
            <Card style={[st.mine, { borderColor: C.purple }]}>
              <Ionicons name="time" size={20} color={C.purple} />
              <Text style={st.mineText}>{myReservation.id} 為你保留 {mmss((myReservation.holdUntil ?? 0) - s.vnow)}</Text>
              <Ionicons name="chevron-forward" size={18} color={C.sub} />
            </Card>
          </Pressable>
        )}
        {myQueue && (
          <Pressable onPress={() => open(myQueue.machine.id)}>
            <Card style={[st.mine, { borderColor: C.purple }]}>
              <Ionicons name="people" size={20} color={C.purple} />
              <Text style={st.mineText}>{myQueue.machine.id} 候位第 {myQueue.position} 位</Text>
              <Ionicons name="chevron-forward" size={18} color={C.sub} />
            </Card>
          </Pressable>
        )}

        <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ gap: 8, paddingVertical: 2 }}>
          <Chip label="全部" active={filter === 'all'} onPress={() => setFilter('all')} />
          {STATUS_ORDER.map(k => (
            <Chip key={k} label={STATUS[k].label + ' ' + list.filter(m => m.status === k).length} active={filter === k} color={STATUS[k].color} onPress={() => setFilter(k)} />
          ))}
        </ScrollView>

        {shown.length === 0 && (
          <Card><Text style={{ color: C.sub, textAlign: 'center' }}>這層沒有「{filter === 'all' ? '' : STATUS[filter].label}」的機台</Text></Card>
        )}
        {/* 左右兩端各一間洗衣間，分開列才知道要往哪邊走 */}
        {ROOMS.map(r => {
          const inRoom = shown.filter(m => roomOf(m.id).key === r.key);
          if (!inRoom.length) return null;
          const all = list.filter(m => roomOf(m.id).key === r.key);
          const roomFree = all.filter(m => m.status === 'available' && !m.queue.length).length;
          return (
            <Card key={r.key} style={{ padding: 0, overflow: 'hidden' }}>
              <View style={st.roomHead}>
                <Ionicons name={r.key === 'left' ? 'arrow-back' : 'arrow-forward'} size={17} color={C.primaryDark} />
                <Text style={st.roomName}>{r.name}</Text>
                <Text style={st.roomNear}>{r.near}</Text>
                <Text style={[st.roomFree, { color: roomFree ? C.primaryDark : C.sub }]}>可用 {roomFree}／{all.length}</Text>
              </View>
              {inRoom.map(m => (
                <Pressable key={m.id} onPress={() => open(m.id)} style={({ pressed }) => [st.row, st.rowLine, pressed && { backgroundColor: '#F6F8F7' }]}>
                  <View style={[st.light, { backgroundColor: STATUS[m.status].color }]} />
                  <MachineIcon size={24} />
                  <Text style={st.id}>{m.id}</Text>
                  <StatusPill status={m.status} small />
                  <Text style={st.hint} numberOfLines={1}>{machineHint(m, s.vnow, me)}</Text>
                  <Ionicons name="chevron-forward" size={18} color="#A3ACB8" />
                </Pressable>
              ))}
            </Card>
          );
        })}
        <Text style={st.foot}>左邊的色條跟機台上方的狀態燈同色，遠遠就看得出哪台能用。</Text>
      </ScrollView>
    </SafeAreaView>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 40 },
  title: { fontSize: 26, fontWeight: '800', color: C.text, textAlign: 'center', marginTop: 4 },
  floors: { flexDirection: 'row', flexWrap: 'wrap', gap: 8 },
  floorBox: { flexGrow: 1, flexBasis: '22%', alignItems: 'center', gap: 2, paddingTop: 9, paddingBottom: 5, borderRadius: 14, borderWidth: 1.5, borderColor: C.line, backgroundColor: '#fff' },
  floorOn: { borderColor: C.primary, backgroundColor: C.primarySoft },
  floorName: { fontSize: 15, fontWeight: '800', color: C.text },
  floorCount: { flexDirection: 'row', alignItems: 'center', gap: 5 },
  floorDot: { width: 9, height: 9, borderRadius: 5 },
  floorN: { fontSize: 14, fontWeight: '700', color: C.text },
  floorMine: { fontSize: 11, color: C.sub },
  divider: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  divLine: { flex: 1, height: 1, backgroundColor: C.line },
  divText: { fontSize: 14, fontWeight: '700', color: C.sub },
  banner: { flexDirection: 'row', alignItems: 'center', gap: 8, borderRadius: 14, padding: 12, justifyContent: 'center' },
  bannerText: { fontSize: 18, fontWeight: '800', color: C.text },
  bannerSub: { fontSize: 14, color: C.sub },
  mine: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 12, borderWidth: 1.5 },
  mineText: { flex: 1, fontSize: 15, fontWeight: '700', color: C.text },
  roomHead: { flexDirection: 'row', alignItems: 'center', gap: 6, paddingVertical: 10, paddingHorizontal: 14, backgroundColor: C.primarySoft },
  roomName: { fontSize: 15, fontWeight: '800', color: C.text },
  roomNear: { flex: 1, fontSize: 12, color: C.sub },
  roomFree: { fontSize: 13, fontWeight: '700' },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 13, paddingRight: 14, paddingLeft: 0 },
  rowLine: { borderTopWidth: 1, borderTopColor: C.line },
  light: { width: 5, alignSelf: 'stretch', borderTopRightRadius: 3, borderBottomRightRadius: 3, marginRight: 4 },
  id: { fontSize: 16, fontWeight: '800', color: C.text, width: 52 },
  hint: { flex: 1, textAlign: 'right', color: C.sub, fontSize: 13 },
  foot: { color: C.sub, fontSize: 12, textAlign: 'center' },
});
