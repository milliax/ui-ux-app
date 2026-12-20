import { Text, View } from 'react-native';
import Svg, { Circle } from 'react-native-svg';

import { C } from '@/constants/theme';

export function ProgressRing({ progress, size = 170, color = C.primary, label, value, unit }: { progress: number; size?: number; color?: string; label: string; value: string; unit?: string }) {
  const stroke = 14;
  const r = (size - stroke) / 2;
  const circ = 2 * Math.PI * r;
  const p = Math.min(1, Math.max(0, progress));
  return (
    <View style={{ width: size, height: size, alignItems: 'center', justifyContent: 'center' }}>
      <Svg width={size} height={size} style={{ position: 'absolute', transform: [{ rotate: '-90deg' }] }}>
        <Circle cx={size / 2} cy={size / 2} r={r} stroke="#E8EEEB" strokeWidth={stroke} fill="none" />
        <Circle cx={size / 2} cy={size / 2} r={r} stroke={color} strokeWidth={stroke} fill="none" strokeLinecap="round"
          strokeDasharray={circ + ' ' + circ} strokeDashoffset={circ * (1 - p)} />
      </Svg>
      <Text style={{ fontSize: 14, color: C.sub }}>{label}</Text>
      <Text style={{ fontSize: 44, fontWeight: '800', color: C.text, fontVariant: ['tabular-nums'] }}>
        {value}{unit ? <Text style={{ fontSize: 17, fontWeight: '700' }}> {unit}</Text> : null}
      </Text>
    </View>
  );
}
