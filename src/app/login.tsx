import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import * as Linking from 'expo-linking';
import * as WebBrowser from 'expo-web-browser';
import { useState } from 'react';
import { KeyboardAvoidingView, Modal, Platform, Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { SafeAreaView } from 'react-native-safe-area-context';

import { Button, Note } from '@/components/ui';
import { C } from '@/constants/theme';
import { DORM } from '@/lib/data';
import { useStore } from '@/lib/store';

type Step = 'checking' | 'verified' | 'denied';

const NYCU_CLIENT_ID = 'NSuDNX1IgJW4sV9UdqFUmNplAmjpcslxtONUxBi8';
const NYCU_REDIRECT_URI = 'https://laundry.nycu.site/oauth/callback/nycu';
const NYCU_AUTHORIZE_URL = 'https://id.nycu.edu.tw/o/authorize/';
const APP_REDIRECT = Linking.createURL('oauth/callback');

/**
 * 交大單一入口登入：真的走 id.nycu.edu.tw OAuth（scope=profile，只拿帳號/email）。
 * 住宿床位查詢（住宿系統）NYCU OAuth 不提供，dorm/floor 仍是展示用假資料，待串接。
 */
export default function Login() {
  const { login } = useStore();
  const [open, setOpen] = useState(false);
  const [sid, setSid] = useState('');
  const [email, setEmail] = useState('');
  const [step, setStep] = useState<Step>('checking');
  const [err, setErr] = useState('');

  const submit = async () => {
    setErr('');
    setStep('checking');
    setOpen(true);
    const state = Math.random().toString(36).slice(2);
    const authUrl = `${NYCU_AUTHORIZE_URL}?response_type=code&client_id=${NYCU_CLIENT_ID}&redirect_uri=${encodeURIComponent(NYCU_REDIRECT_URI)}&scope=profile&state=${state}`;
    try {
      const result = await WebBrowser.openAuthSessionAsync(authUrl, APP_REDIRECT);
      if (result.type !== 'success' || !result.url) {
        setOpen(false);
        return;
      }
      const parsed = Linking.parse(result.url);
      const gotSid = String(parsed.queryParams?.studentId ?? '');
      const gotEmail = String(parsed.queryParams?.email ?? '');
      const gotError = parsed.queryParams?.error;
      if (gotError || !gotSid) {
        setErr(gotError ? `登入失敗：${gotError}` : '登入失敗：沒有拿到帳號');
        setStep('denied');
        return;
      }
      setSid(gotSid);
      setEmail(gotEmail);
      setStep('verified');
    } catch {
      setErr('登入流程發生錯誤，請重試');
      setStep('denied');
    }
  };
  const enter = () => {
    login({ studentId: sid, name: email || sid, dorm: DORM, floor: '7F' });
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
        <Button title="交大單一入口登入" icon="log-in-outline" onPress={submit} style={{ alignSelf: 'stretch' }} />
        <Text style={s.hint}>使用校園帳號驗證住宿資格</Text>
      </View>

      <Modal visible={open} animationType="slide" presentationStyle="pageSheet" onRequestClose={() => setOpen(false)}>
        <KeyboardAvoidingView style={{ flex: 1 }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
          <ScrollView contentContainerStyle={s.sheet} keyboardShouldPersistTaps="handled">
            <View style={s.sheetHead}>
              <Text style={s.sheetTitle}>國立陽明交通大學 單一入口</Text>
              <Pressable onPress={() => setOpen(false)} hitSlop={12}><Ionicons name="close" size={26} color={C.sub} /></Pressable>
            </View>
            {step === 'checking' && (
              <View style={s.center}>
                <Button title="登入中" loading onPress={() => {}} style={{ alignSelf: 'stretch' }} />
                <Text style={s.hint}>請在開啟的瀏覽器完成交大單一入口登入…</Text>
              </View>
            )}
            {step === 'verified' && (
              <View style={s.center}>
                <Ionicons name="checkmark-circle" size={72} color={C.primary} />
                <Text style={s.okTitle}>登入成功</Text>
                <Text style={s.okSub}>{sid}{email ? `・${email}` : ''}</Text>
                <Note text="住宿床位資料目前仍為展示用假資料，待串接住宿系統。" />
                <Button title="開始使用" onPress={enter} style={{ alignSelf: 'stretch', marginTop: 24 }} />
              </View>
            )}
            {step === 'denied' && (
              <View style={s.center}>
                <Ionicons name="close-circle" size={72} color={C.danger} />
                <Text style={s.okTitle}>登入失敗</Text>
                <Text style={s.okSub}>{err || '請重新嘗試交大單一入口登入。'}</Text>
                <Button title="重新登入" kind="outline" onPress={submit} style={{ alignSelf: 'stretch', marginTop: 24 }} />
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
