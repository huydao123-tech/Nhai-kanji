import {
  BrainCog, ChessRook, Crown, FileText, LayoutGrid, Layers, NotebookText, PencilLine, Printer, Route, Settings, Trophy, UserCog,
  type LucideIcon,
} from 'lucide-react';
import type { Key } from '@/i18n/vi';

export type NavItem = { label: Key; href: string; icon: LucideIcon; mobile?: boolean };
export type NavGroup = { label: Key; icon: LucideIcon; items: NavItem[] };

// `mobile`: nằm ở thanh dưới trên điện thoại; các mục còn lại trong nút "Thêm".
export const NAV: NavItem[] = [
  { label: 'nav.kanji', href: '/', icon: ChessRook, mobile: true },
  { label: 'nav.tango', href: '/tango', icon: Crown, mobile: true },
  { label: 'nav.bunpo', href: '/bunpo', icon: BrainCog, mobile: true },
  { label: 'nav.jlpt', href: '/jlpt-test', icon: FileText },
];

export const PERSONAL: NavGroup = {
  label: 'nav.personal', icon: UserCog, items: [
    { label: 'nav.roadmap', href: '/roadmap', icon: Route },
    { label: 'nav.review', href: '/anki', icon: Layers, mobile: true },
    { label: 'nav.write', href: '/write', icon: PencilLine },
    { label: 'nav.notebooks', href: '/notebooks', icon: NotebookText },
    { label: 'nav.widget', href: '/widget', icon: LayoutGrid },
    { label: 'nav.print', href: '/create-file', icon: Printer },
  ],
};

export const NAV_END: NavItem[] = [{ label: 'nav.leaderboard', href: '/leaderboard', icon: Trophy }];
export const NAV_BOTTOM: NavItem[] = [{ label: 'nav.settings', href: '/settings', icon: Settings }];
export const ALL_NAV: NavItem[] = [...NAV, ...PERSONAL.items, ...NAV_END, ...NAV_BOTTOM];

export const isActive = (href: string, path: string) => (href === '/' ? path === '/' : path === href || path.startsWith(`${href}/`));
