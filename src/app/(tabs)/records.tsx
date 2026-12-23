import { Ionicons } from '@expo/vector-icons';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Card, Chip, MachineIcon, Tag } from '@/components/ui';
import { C } from '@/constants/theme';
import { BAN_AFTER, programOf } from '@/lib/data';
import { hhmm, mdw, ymd } from '@/lib/format';
import { useStore } from '@/lib/store';

const RANGES = [{ key: 7, label: '近 7 天' }, { key: 30, label: '近 30 天' }, { key: 0, label: '全部' }];
const RESULT_TAG = {
  已完成: { color: '#1F9D55', soft: '#E3F5EA' },
  逾時取衣: { color: '#E8742B', soft: '#FDECDF' },
  異常中止: { color: C.danger, soft: '#FDE6E6' },
} as const;

export default function Records() {
  const { s } = useStore();
  const [tab, setTab] = useState<'wash' | 'case'>('wash');
  const [range, setRange] = useState(30);
  const [q, setQ] = useState('');
  const [showV, setShowV] = useState(false);
  const since = range ? s.vnow - range * 86_400_000 : 0;
  const match = (machineId: string) => !q.trim() || machineId.toUpperCase().includes(q.trim().toUpperCase());
  const washes = s.history.filter(h => h.startedAt >= since && match(h.machineId));
  const cases = s.cases.filter(c => c.at >= since && match(c.machineId));
  const active = s.violations.filter(v => !v.consumed);
  const banned = s.doubleNext;

  return (
    <ScrollView contentContainerStyle={st.page}>
      <View style={st.seg}>
        {(['wash', 'case'] as const).map(k => (
          <Pressable key={k} onPress={() => setTab(k)} style={[st.segBtn, tab === k && st.segOn]}>
            <Text style={[st.segText, tab === k && { color: '#fff' }]}>{k === 'wash' ? '洗衣紀錄' : '異常案件'}</Text>
          </Pressable>
        ))}
      </View>
      <View style={{ flexDirection: 'row', gap: 8, alignItems: 'center' }}>
        {RANGES.map(r => <Chip key={r.key} label={r.label} active={range === r.key} onPress={() => setRange(r.key)} />)}
      </View>
      <View style={st.search}>
        <Ionicons name="search" size={18} color={C.sub} />
        <TextInput value={q} onChangeText={setQ} placeholder="搜尋機台，例如 7F-02" autoCapitalize="characters" style={{ flex: 1, fontSize: 15 }} />
      </View>

      {tab === 'wash' && (
        <Card style={{ padding: 0 }}>
          {washes.length === 0 && <Text style={st.none}>沒有符合的洗衣紀錄</Text>}
          {washes.map((h, i) => (
            <View key={h.id} style={[st.row, i > 0 && st.line]}>
              <MachineIcon size={26} />
              <View style={{ flex: 1 }}>
                <Text style={st.date}>{mdw(h.startedAt)} {hhmm(h.startedAt)}</Text>
                <Text style={st.meta}>{h.machineId}｜{programOf(h.program).name}{h.pickedAt ? '｜' + hhmm(h.pickedAt) + ' 取衣' : ''}{h.paid ? '｜NT$' + h.paid : ''}</Text>
              </View>
              <Tag text={h.result} {...RESULT_TAG[h.result]} />
            </View>
          ))}
        </Card>
      )}
      {tab === 'case' && (
        <Card style={{ padding: 0 }}>
          {cases.length === 0 && <Text style={st.none}>沒有符合的異常案件</Text>}
          {cases.map((c, i) => (
            <View key={c.id} style={[st.row, i > 0 && st.line, { alignItems: 'flex-start' }]}>
              <Ionicons name="warning-outline" size={24} color={C.danger} />
              <View style={{ flex: 1, gap: 2 }}>
                <Text style={st.date}>{c.machineId}・{c.type}</Text>
                <Text style={st.meta}>{ymd(c.at)} {hhmm(c.at)}・{c.source === 'app' ? '手機回報' : '機台按鈕'}</Text>
                {!!c.desc && <Text style={[st.meta, { color: C.text }]}>{c.desc}</Text>}
              </View>
              <Tag text={c.status} {...(c.status === '已修復' ? RESULT_TAG['已完成'] : RESULT_TAG['逾時取衣'])} />
            </View>
          ))}
        </Card>
      )}

      <Card style={[st.vCard, banned ? { borderColor: C.danger } : null]}>
        <View style={{ flexDirection: 'row', alignItems: 'center', gap: 8 }}>
          <Ionicons name="warning" size={24} color={C.danger} />
          <Text style={st.vTitle}>{banned ? '下次洗衣費用加倍' : '違規紀錄 ' + active.length + ' / ' + BAN_AFTER}</Text>
        </View>
        <Text style={st.vText}>
          {banned ? '累計 3 次違規，下一次洗衣要付兩倍費用，付完就恢復。' : '洗完超過 15 分鐘未取衣，記錄違規 1 次，機台會顯示學號並每 3 分鐘提醒。累計 3 次，下次洗衣費用加倍。'}
        </Text>
        <Pressable onPress={() => setShowV(v => !v)}>
          <Text style={st.link}>{showV ? '收起' : '查看詳細紀錄'} ›</Text>
        </Pressable>
        {showV && s.violations.map(v => (
          <Text key={v.id} style={st.meta}>{ymd(v.at)} {hhmm(v.at)}・{v.machineId} 逾時未取衣{v.consumed ? '（已計入加倍）' : ''}</Text>
        ))}
      </Card>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 40 },
  seg: { flexDirection: 'row', backgroundColor: '#E6ECE9', borderRadius: 12, padding: 4 },
  segBtn: { flex: 1, paddingVertical: 9, borderRadius: 9, alignItems: 'center' },
  segOn: { backgroundColor: C.primary },
  segText: { fontSize: 15, fontWeight: '700', color: C.text },
  search: { flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: '#fff', borderRadius: 12, borderWidth: 1, borderColor: C.line, paddingHorizontal: 12, paddingVertical: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, padding: 14 },
  line: { borderTopWidth: 1, borderTopColor: C.line },
  date: { fontSize: 16, fontWeight: '700', color: C.text },
  meta: { fontSize: 13, color: C.sub },
  none: { padding: 20, textAlign: 'center', color: C.sub },
  vCard: { backgroundColor: '#FFF4F4', borderColor: '#F5C9C9', gap: 8 },
  vTitle: { fontSize: 18, fontWeight: '800', color: C.danger },
  vText: { fontSize: 14, color: C.text, lineHeight: 21 },
  link: { color: C.primaryDark, fontWeight: '700', textAlign: 'center', paddingTop: 4 },
});
