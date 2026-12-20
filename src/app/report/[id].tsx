import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Alert, KeyboardAvoidingView, Platform, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';

import { Button, Card, Chip, MachineIcon, Note, SectionTitle, StatusPill } from '@/components/ui';
import { C } from '@/constants/theme';
import { useStore } from '@/lib/store';
import type { FaultType } from '@/lib/types';

const TYPES: FaultType[] = ['投幣失敗', '機台不會動', '其他問題'];

export default function Report() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { s, report } = useStore();
  const m = s.machines.find(x => x.id === id);
  const [type, setType] = useState<FaultType>('投幣失敗');
  const [desc, setDesc] = useState('');
  if (!m) return null;
  const enough = desc.trim().length >= 5;

  const send = () => {
    const r = report(m.id, type, desc, 'app');
    if (!r.ok) return Alert.alert('還不能送出', r.msg);
    Alert.alert('已送出回報', m.id + ' 已標成故障，管理員會盡快處理。可以在「紀錄 › 異常案件」看進度。', [{ text: '好', onPress: () => router.back() }]);
  };
  const machineButton = () => {
    report(m.id, type, '（機台異常按鈕）', 'machine');
    Alert.alert('機台已顯示故障', '在機台上按異常按鈕不用打字，機台會馬上亮紅燈。', [{ text: '好', onPress: () => router.back() }]);
  };

  return (
    <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined} keyboardVerticalOffset={80}>
      <ScrollView contentContainerStyle={st.page} keyboardShouldPersistTaps="handled">
        <Card style={st.head}>
          <MachineIcon size={30} />
          <Text style={st.id}>{m.id}</Text>
          <StatusPill status={m.status} small />
        </Card>
        <SectionTitle>問題類型</SectionTitle>
        <View style={{ flexDirection: 'row', gap: 8, flexWrap: 'wrap' }}>
          {TYPES.map(t => <Chip key={t} label={t} active={type === t} onPress={() => setType(t)} />)}
        </View>
        <SectionTitle>問題描述（必填）</SectionTitle>
        <TextInput style={st.input} multiline value={desc} onChangeText={setDesc} placeholder="例如：投入硬幣後，機台仍無法啟動。" textAlignVertical="top" />
        <Text style={{ color: enough ? C.primaryDark : C.sub, fontSize: 13 }}>{enough ? '可以送出了' : '至少寫 5 個字，避免誤觸送出（' + desc.trim().length + '/5）'}</Text>
        <Button title="送出回報" onPress={send} disabled={!enough} />
        <Note text="請填寫故障情況後再送出" />

        <Card style={{ gap: 10, marginTop: 16, borderStyle: 'dashed' }}>
          <SectionTitle>在機台上回報（展示用）</SectionTitle>
          <Text style={{ color: C.sub, fontSize: 14 }}>機台面板上有紅色的「異常回報」按鈕，選好類型按下去，機台馬上顯示故障。</Text>
          <Button title={'模擬按機台異常按鈕：' + type} kind="danger" icon="alert-circle-outline" onPress={machineButton} />
        </Card>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 10, paddingBottom: 48 },
  head: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  id: { fontSize: 22, fontWeight: '800', color: C.text, flex: 1 },
  input: { minHeight: 130, borderWidth: 1, borderColor: C.line, borderRadius: 14, padding: 14, fontSize: 16, backgroundColor: '#fff' },
});
