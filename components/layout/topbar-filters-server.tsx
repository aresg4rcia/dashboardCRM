import { getFilterOptions } from "@/lib/data/filters";
import { TopbarFilters } from "@/components/layout/topbar-filters";

export async function TopbarFiltersServer() {
  const options = await getFilterOptions();
  return <TopbarFilters options={options} />;
}
