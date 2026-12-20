import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router/js-tabs';

import { C } from '@/constants/theme';
import { useStore } from '@/lib/store';

export default function TabsLayout() {
  const { myWash } = useStore();
  return (
    <Tabs screenOptions={{
      tabBarActiveTintColor: C.primary, tabBarInactiveTintColor: '#8A94A6',
      headerTitleStyle: { color: C.text, fontWeight: '700' }, headerShadowVisible: false,
      headerStyle: { backgroundColor: C.bg }, sceneStyle: { backgroundColor: C.bg },
    }}>
      <Tabs.Screen name="index" options={{ title: '首頁', headerShown: false, tabBarIcon: ({ color, size }) => <Ionicons name="home" color={color as string} size={size} /> }} />
      <Tabs.Screen name="my-wash" options={{ title: '我的洗衣', tabBarBadge: myWash?.status === 'pickup' ? '!' : undefined, tabBarIcon: ({ color, size }) => <Ionicons name="water" color={color as string} size={size} /> }} />
      <Tabs.Screen name="records" options={{ title: '紀錄', tabBarIcon: ({ color, size }) => <Ionicons name="document-text" color={color as string} size={size} /> }} />
      <Tabs.Screen name="account" options={{ title: '帳戶', tabBarIcon: ({ color, size }) => <Ionicons name="person" color={color as string} size={size} /> }} />
    </Tabs>
  );
}
