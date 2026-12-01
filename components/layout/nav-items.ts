import {
  Activity,
  Columns3,
  LayoutDashboard,
  ListTodo,
  Users,
} from "lucide-react";

export interface NavItem {
  label: string;
  href: string;
  icon: typeof LayoutDashboard;
}

export const NAV_ITEMS: NavItem[] = [
  {
    label: "Ringkasan Eksekutif",
    href: "/",
    icon: LayoutDashboard,
  },
  {
    label: "Operasional",
    href: "/operasional",
    icon: Activity,
  },
  {
    label: "Pelanggan",
    href: "/pelanggan",
    icon: Users,
  },
  {
    label: "Pipeline",
    href: "/pipeline",
    icon: Columns3,
  },
  {
    label: "Tugas",
    href: "/tugas",
    icon: ListTodo,
  },
];
