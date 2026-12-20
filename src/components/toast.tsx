import { Ionicons } from '@expo/vector-icons';
import { useEffect } from 'react';
import { Pressable, Text } from 'react-native';
import { useSafeAreaInsets } from 'react-native-safe-area-context';

import { C } from '@/constants/theme';
import { useStore } from '@/lib/store';

/** App 內提示（違規、輪到你、洗好了），4 秒後自動消失 */
export function Toast() {
  const { s, dismissToast } = useStore();
  const insets = useSafeAreaInsets();
  const id = s.toast?.id;
  useEffect(() => {
    if (id === undefined) return;
    const t = setTimeout(dismissToast, 4000);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id]);
  if (!s.toast) return null;
  return (
    <Pressable onPress={dismissToast} style={{ position: 'absolute', top: insets.top + 8, left: 14, right: 14, backgroundColor: C.text, borderRadius: 14, padding: 14, flexDirection: 'row', gap: 10, alignItems: 'center', shadowColor: '#000', shadowOpacity: 0.2, shadowRadius: 10, shadowOffset: { width: 0, height: 4 }, elevation: 6 }}>
      <Ionicons name="notifications" size={20} color="#fff" />
      <Text style={{ color: '#fff', fontSize: 15, fontWeight: '600', flex: 1 }}>{s.toast.text}</Text>
    </Pressable>
  );
}
