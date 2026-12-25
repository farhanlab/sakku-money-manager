import type { IconName } from '../../core/ui/icons';
import type { Tone } from '../../core/domain/tone';

export type LainnyaTileId =
  | 'riwayat'
  | 'kategori'
  | 'target'
  | 'anggaran'
  | 'rutin'
  | 'mode'
  | 'backup'
  | 'impor'
  | 'csv'
  | 'pengingat'
  | 'widget'
  | 'pengaturan';

export type LainnyaTilePill = 'none' | 'soon' | 'backup-date' | 'theme';
export type LainnyaTileTone = Tone | 'surface';

export interface LainnyaTileConfig {
  id: LainnyaTileId;
  label: string;
  icon: IconName;
  tone: LainnyaTileTone;
  pill: LainnyaTilePill;
  route?: string;
  roadmap?: { title: string; description: string };
}

export const LAINNYA_TILES: readonly LainnyaTileConfig[] = [
  {
    id: 'riwayat',
    label: 'Riwayat Transaksi',
    icon: 'history',
    tone: 'primary',
    pill: 'none',
    route: '#riwayat',
  },
  {
    id: 'kategori',
    label: 'Kelola Kategori',
    icon: 'grid',
    tone: 'secondary',
    pill: 'none',
    route: '#kategori',
  },
  {
    id: 'target',
    label: 'Target Nabung',
    icon: 'target',
    tone: 'income',
    pill: 'soon',
    roadmap: {
      title: 'Target Nabung',
      description:
        'Fitur Target Nabung sedang disiapkan. Nanti kamu bisa membuat target, mencatat setoran, dan memantau progresnya di sini.',
    },
  },
  {
    id: 'anggaran',
    label: 'Anggaran',
    icon: 'budget',
    tone: 'expense',
    pill: 'soon',
    roadmap: {
      title: 'Anggaran',
      description:
        'Fitur Anggaran sedang disiapkan. Sementara itu, pantau pengeluaran per kategori lewat layar Rekap.',
    },
  },
  {
    id: 'rutin',
    label: 'Transaksi Rutin',
    icon: 'repeat',
    tone: 'transfer',
    pill: 'soon',
    roadmap: {
      title: 'Transaksi Rutin',
      description:
        'Fitur Transaksi Rutin sedang disiapkan. Nanti transaksi berulang seperti sewa atau langganan bisa dicatat otomatis.',
    },
  },
  {
    id: 'mode',
    label: 'Mode',
    icon: 'sun',
    tone: 'primary',
    pill: 'theme',
  },
  {
    id: 'backup',
    label: 'Backup JSON',
    icon: 'file-down',
    tone: 'transfer',
    pill: 'backup-date',
  },
  {
    id: 'impor',
    label: 'Impor JSON',
    icon: 'file-up',
    tone: 'income',
    pill: 'none',
  },
  {
    id: 'csv',
    label: 'Ekspor CSV',
    icon: 'table',
    tone: 'primary',
    pill: 'none',
  },
  {
    id: 'pengingat',
    label: 'Pengingat',
    icon: 'bell',
    tone: 'secondary',
    pill: 'soon',
    roadmap: {
      title: 'Pengingat',
      description:
        'Fitur Pengingat sedang disiapkan. Nanti kamu bisa mengatur pengingat tagihan dan catat transaksi.',
    },
  },
  {
    id: 'widget',
    label: 'Widget',
    icon: 'widget',
    tone: 'income',
    pill: 'none',
    route: '#widget',
  },
  {
    id: 'pengaturan',
    label: 'Pengaturan',
    icon: 'settings',
    tone: 'surface',
    pill: 'none',
    route: '#pengaturan',
  },
];
