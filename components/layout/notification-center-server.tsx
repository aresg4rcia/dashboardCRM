import { connection } from "next/server";
import { NotificationCenter } from "@/components/layout/notification-center";
import { getAllChartsData } from "@/lib/data/charts";
import {
  getChannelConversion,
  getTaskSummary,
} from "@/lib/data/operational";
import { parseGlobalFilters } from "@/lib/filters";
import { buildNotifications } from "@/lib/notifications";

export async function NotificationCenterServer() {
  await connection();

  const filters = parseGlobalFilters({});
  const [charts, tasks, channels] = await Promise.all([
    getAllChartsData(filters),
    getTaskSummary(filters),
    getChannelConversion(filters),
  ]);

  const items = buildNotifications({
    churnByRegion:
      charts.ok && charts.data.churnByRegion.ok
        ? charts.data.churnByRegion.data
        : [],
    taskSummary: tasks.ok ? tasks.data : null,
    channelConversion: channels.ok ? channels.data : [],
  });

  return <NotificationCenter items={items} />;
}
