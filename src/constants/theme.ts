import type { MachineStatus } from '@/lib/types';

export const C = {
  bg: '#F4F7F5',
  card: '#FFFFFF',
  text: '#13294B',
  sub: '#5E6B7A',
  line: '#E3E8E6',
  primary: '#1A9E77',
  primaryDark: '#127A5B',
  primarySoft: '#E3F4EC',
  danger: '#D93B3B',
  dangerSoft: '#FDECEC',
  warnSoft: '#FFF6DD',
  purple: '#7B4FE0',
  purpleSoft: '#F0EAFD',
};

export const STATUS: Record<MachineStatus, { label: string; color: string; soft: string }> = {
  available: { label: '可使用', color: '#1F9D55', soft: '#E3F5EA' },
  confirming: { label: '啟動確認', color: '#C88A00', soft: '#FFF3D1' },
  washing: { label: '洗衣中', color: '#2F7BE5', soft: '#E4EFFD' },
  pickup: { label: '待收衣', color: '#E8742B', soft: '#FDECDF' },
  reserved: { label: '已預約', color: '#7B4FE0', soft: '#EFE8FD' },
  fault: { label: '故障', color: '#D93B3B', soft: '#FDE6E6' },
  offline: { label: '連線中斷', color: '#7D8796', soft: '#ECEFF3' },
};

export const STATUS_ORDER: MachineStatus[] = ['available', 'confirming', 'washing', 'pickup', 'reserved', 'fault', 'offline'];
