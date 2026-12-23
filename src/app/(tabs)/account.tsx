import { Ionicons } from '@expo/vector-icons';
import { Alert, ScrollView, StyleSheet, Switch, Text, View } from 'react-native';

import { Button, Card, Note } from '@/components/ui';
import { C } from '@/constants/theme';
import { useStore } from '@/lib/store';

export default function Account() {
  const { s, logout, setSpeed, resetDemo } = useStore();
  const u = s.user;
  return (
    <ScrollView contentContainerStyle={st.page}>
      <Card style={st.profile}>
        <View style={st.avatar}><Ionicons name="person" size={34} color={C.primaryDark} /></View>
        <View style={{ flex: 1 }}>
          <Text style={st.name}>{u?.name}</Text>
          <Text style={st.sub}>{u?.studentId}</Text>
          <Text style={st.sub}>學校帳號已驗證・預設樓層 {u?.dorm} {u?.floor}</Text>
        </View>
      </Card>

      <Card style={{ gap: 8 }}>
        <Text style={st.title}>使用規則</Text>
        {[
          '預約後保留 5 分鐘，可以取消；15 分鐘內只能預約 1 次。',
          '每台最多 3 人候位，已被預約的機台現場其他人不能啟動。',
          '洗完要感應本人學生證解鎖取衣，收衣後機台才會釋出。',
          '超過 15 分鐘未取衣記違規 1 次，機台顯示學號並每 3 分鐘提醒一次。',
          '累計違規 3 次，下次洗衣費用加倍。',
          '手機回報故障要寫文字描述，避免誤觸。',
        ].map(t => <Note key={t} icon="checkmark-circle-outline" text={t} color={C.text} />)}
      </Card>

      <Card style={{ gap: 10 }}>
        <Text style={st.title}>展示模式</Text>
        <View style={st.row}>
          <View style={{ flex: 1 }}>
            <Text style={st.label}>時間加速</Text>
            <Text style={st.sub}>1 秒 = 1 分鐘，方便展示洗完、通知、違規。</Text>
          </View>
          <Switch value={s.speed === 60} onValueChange={v => setSpeed(v ? 60 : 1)} trackColor={{ true: C.primary }} />
        </View>
        <Button title="重設展示資料" kind="outline" icon="refresh" onPress={() => Alert.alert('重設展示資料？', '機台、紀錄、違規都會回到初始狀態。', [{ text: '取消', style: 'cancel' }, { text: '重設', style: 'destructive', onPress: resetDemo }])} />
      </Card>

      <Button title="登出" kind="ghost" icon="log-out-outline" onPress={logout} />
      <Text style={st.foot}>DormLaundry 宿舍洗衣・概念展示版{'\n'}機台狀態為模擬資料</Text>
    </ScrollView>
  );
}

const st = StyleSheet.create({
  page: { padding: 16, gap: 12, paddingBottom: 40 },
  profile: { flexDirection: 'row', alignItems: 'center', gap: 14 },
  avatar: { width: 60, height: 60, borderRadius: 30, backgroundColor: C.primarySoft, alignItems: 'center', justifyContent: 'center' },
  name: { fontSize: 20, fontWeight: '800', color: C.text },
  sub: { fontSize: 13, color: C.sub },
  title: { fontSize: 16, fontWeight: '800', color: C.text },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10 },
  label: { fontSize: 16, color: C.text, fontWeight: '600' },
  foot: { textAlign: 'center', color: C.sub, fontSize: 12 },
});
