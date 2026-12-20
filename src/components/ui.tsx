import { Ionicons, MaterialCommunityIcons } from '@expo/vector-icons';
import type { ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';

import { C, STATUS } from '@/constants/theme';
import type { MachineStatus } from '@/lib/types';

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[st.card, style]}>{children}</View>;
}

export function StatusPill({ status, small }: { status: MachineStatus; small?: boolean }) {
  const s = STATUS[status];
  return (
    <View style={[st.pill, { backgroundColor: s.soft }, small && { paddingVertical: 2, paddingHorizontal: 8 }]}>
      <View style={[st.dot, { backgroundColor: s.color }]} />
      <Text style={[st.pillText, { color: s.color }, small && { fontSize: 12 }]}>{s.label}</Text>
    </View>
  );
}

export function Tag({ text, color, soft }: { text: string; color: string; soft: string }) {
  return (
    <View style={[st.pill, { backgroundColor: soft }]}>
      <Text style={[st.pillText, { color }]}>{text}</Text>
    </View>
  );
}

type BtnProps = { title: string; onPress: () => void; kind?: 'primary' | 'outline' | 'danger' | 'ghost' | 'purple'; icon?: keyof typeof Ionicons.glyphMap; disabled?: boolean; loading?: boolean; style?: StyleProp<ViewStyle> };
export function Button({ title, onPress, kind = 'primary', icon, disabled, loading, style }: BtnProps) {
  const bg = { primary: C.primary, outline: '#fff', danger: C.danger, ghost: 'transparent', purple: C.purple }[kind];
  const fg = kind === 'outline' || kind === 'ghost' ? C.primaryDark : '#fff';
  return (
    <Pressable
      accessibilityRole="button"
      disabled={disabled || loading}
      onPress={onPress}
      style={({ pressed }) => [st.btn, { backgroundColor: bg, opacity: disabled ? 0.45 : pressed ? 0.85 : 1 }, kind === 'outline' && { borderWidth: 1.5, borderColor: C.primary }, style]}>
      {loading ? <ActivityIndicator color={fg} /> : (
        <>
          {icon && <Ionicons name={icon} size={19} color={fg} />}
          <Text style={[st.btnText, { color: fg }]}>{title}</Text>
        </>
      )}
    </Pressable>
  );
}

export function Chip({ label, active, onPress, color }: { label: string; active: boolean; onPress: () => void; color?: string }) {
  const c = color ?? C.primary;
  return (
    <Pressable onPress={onPress} accessibilityRole="button" accessibilityState={{ selected: active }}
      style={[st.chip, active ? { backgroundColor: c, borderColor: c } : { backgroundColor: '#fff', borderColor: C.line }]}>
      <Text style={[st.chipText, { color: active ? '#fff' : C.text }]}>{label}</Text>
    </Pressable>
  );
}

export function MachineIcon({ size = 26, color = C.text }: { size?: number; color?: string }) {
  return <MaterialCommunityIcons name="washing-machine" size={size} color={color} />;
}

export function Note({ icon = 'information-circle-outline', text, color = C.sub, bg }: { icon?: keyof typeof Ionicons.glyphMap; text: string; color?: string; bg?: string }) {
  return (
    <View style={[st.note, bg ? { backgroundColor: bg, padding: 10, borderRadius: 10 } : null]}>
      <Ionicons name={icon} size={16} color={color} />
      <Text style={[st.noteText, { color }]}>{text}</Text>
    </View>
  );
}

export function SectionTitle({ children }: { children: ReactNode }) {
  return <Text style={st.section}>{children}</Text>;
}

export const st = StyleSheet.create({
  card: { backgroundColor: C.card, borderRadius: 16, padding: 16, borderWidth: 1, borderColor: C.line },
  pill: { flexDirection: 'row', alignItems: 'center', gap: 5, paddingVertical: 4, paddingHorizontal: 10, borderRadius: 999, alignSelf: 'flex-start' },
  dot: { width: 7, height: 7, borderRadius: 4 },
  pillText: { fontSize: 13, fontWeight: '700' },
  btn: { flexDirection: 'row', gap: 8, alignItems: 'center', justifyContent: 'center', borderRadius: 14, paddingVertical: 14, paddingHorizontal: 18 },
  btnText: { fontSize: 16, fontWeight: '700' },
  chip: { borderWidth: 1, borderRadius: 999, paddingVertical: 7, paddingHorizontal: 14 },
  chipText: { fontSize: 14, fontWeight: '600' },
  note: { flexDirection: 'row', alignItems: 'center', gap: 6 },
  noteText: { fontSize: 13, flexShrink: 1 },
  section: { fontSize: 15, fontWeight: '700', color: C.text, marginTop: 6, marginBottom: 2 },
});
