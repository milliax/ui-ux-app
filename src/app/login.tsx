import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, TextInput, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Note } from '@/components/ui';
import { C } from '@/constants/theme';
import { useStore } from '@/lib/store';

type Step = 'form' | 'checking' | 'verified' | 'denied';

/**
 * 交大單一入口登入（展示版）。
 * 正式版要改成 OAuth：id.nycu.edu.tw 授權 → 後端用 access token 查學號，再對住宿系統確認床位。
 */
export default function Login() {
  const { login } = useStore();
  const [open, setOpen] = useState(false);
  const [sid, setSid] = useState('');
  const [pw, setPw] = useState('');
  const [step, setStep] = useState<Step>('form');
  const [err, setErr] = useState('');

  const submit = () => {
    if (!/^\d{9}$/.test(sid)) return setErr('學號是 9 位數字');
    if (pw.length < 4) return setErr('請輸入密碼');
    setErr('');
    setStep('checking');
    setTimeout(() => setStep(sid.startsWith('0') ? 'denied' : 'verified'), 1400);
  };
  const enter = () => {
    login({ studentId: sid, name: '王小明', dorm: '竹軒', floor: '7F' });
    setOpen(false);
  };

  return (
    <SafeAreaView style={{ flex: 1, backgroundColor: '#fff' }}>
      <View style={s.wrap}>
        <View style={s.logo}>
          <MaterialCommunityIcons name="washing-machine" size={84} color={C.text} />
          <View style={s.bubble} />
        </View>
        <Text style={s.brand}>DormLaundry</Text>
        <Text style={s.brandZh}>宿舍洗衣</Text>
        <View style={s.bar} />
        <Text style={s.slogan}>讓洗衣時間更好安排</Text>
        <View style={{ height: 36 }} />
        <Button title="交大單一入口登入" icon="log-in-outline" onPress={() => { setStep('form'); setOpen(true); }} style={{ alignSelf: 'stretch' }} />
        <Text style={s.hint}>使用校園帳號驗證住宿資格</Text>
      </View>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={s.sheet} keyboardShouldPersistTaps="handled">
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>國立陽明交通大學 單一入口</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={12}><Ionicons name="close" size={26} color={C.sub} /></Pressable>
            </View>
            {step === 'form' && (
              <View style={{ gap: 14 }}>
                <Text style={s.label}>學號</Text>
                <TextInput style={s.input} value={sid} onChangeText={setSid} keyboardType="number-pad" maxLength={9} placeholder="例如 112550123" autoFocus />
                <Text style={s.label}>密碼</Text>
                <TextInput style={s.input} value={pw} onChangeText={setPw} secureTextEntry placeholder="單一入口密碼" onSubmitEditing={submit} />
                {!!err && <Text style={{ color: C.danger }}>{err}</Text>}
                <Button title="登入並驗證住宿資格" onPress={submit} />
                <Note text="展示版：任意 9 位學號都能登入；開頭是 0 會模擬「沒有住宿資格」。" />
              </View>
            )}
            {step === 'checking' && (
              <View style={s.center}>
                <Button title="驗證中" loading onPress={() => {}} style={{ alignSelf: 'stretch' }} />
                <Text style={s.hint}>正在向住宿服務組確認床位…</Text>
              </View>
            )}
            {step === 'verified' && (
              <View style={s.center}>
                <Ionicons name="checkmark-circle" size={72} color={C.primary} />
                <Text style={s.okTitle}>住宿資格驗證成功</Text>
                <Text style={s.okSub}>{sid}・竹軒 7 樓</Text>
                <Button title="開始使用" onPress={enter} style={{ alignSelf: 'stretch', marginTop: 24 }} />
              </View>
            )}
            {step === 'denied' && (
              <View style={s.center}>
                <Ionicons name="close-circle" size={72} color={C.danger} />
                <Text style={s.okTitle}>查不到住宿資料</Text>
                <Text style={s.okSub}>這個帳號本學期沒有宿舍床位，無法使用宿舍洗衣機。</Text>
                <Button title="換個帳號" kind="outline" onPress={() => { setStep('form'); setSid(''); setPw(''); }} style={{ alignSelf: 'stretch', marginTop: 24 }} />
              </View>
            )}
          </ScrollView>
        </KeyboardAvoidingView>
      </Modal>
    </SafeAreaView>
  );
}

const s = StyleSheet.create({
  wrap: { flex: 1, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 32 },
  logo: { width: 130, height: 130, borderRadius: 32, borderWidth: 3, borderColor: C.text, alignItems: 'center', justifyContent: 'center', backgroundColor: '#F2FBF7' },
  bubble: { position: 'absolute', right: 14, top: 14, width: 12, height: 12, borderRadius: 6, backgroundColor: '#4CC9A4' },
  brand: { fontSize: 34, fontWeight: '800', color: C.text, marginTop: 22 },
  brandZh: { fontSize: 30, fontWeight: '800', color: C.text },
  bar: { width: 70, height: 4, borderRadius: 2, backgroundColor: C.primary, marginVertical: 14 },
  slogan: { fontSize: 18, color: C.text, fontWeight: '600' },
  hint: { color: C.sub, marginTop: 12, fontSize: 14, textAlign: 'center' },
  sheet: { padding: 24, gap: 16 },
  sheetHead: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: 8 },
  sheetTitle: { fontSize: 18, fontWeight: '800', color: C.text },
  label: { fontSize: 14, fontWeight: '700', color: C.text, marginBottom: -6 },
  input: { borderWidth: 1, borderColor: C.line, borderRadius: 12, padding: 14, fontSize: 17, backgroundColor: '#FAFBFA' },
  center: { alignItems: 'center', paddingTop: 30 },
  okTitle: { fontSize: 22, fontWeight: '800', color: C.text, marginTop: 10 },
  okSub: { fontSize: 15, color: C.sub, marginTop: 6, textAlign: 'center' },
});
