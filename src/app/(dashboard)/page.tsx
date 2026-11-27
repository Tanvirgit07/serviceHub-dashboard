import Overview from "./_components/Overview";
import OverviewLive from "./_components/OverviewLive";
import { USE_BACKEND_ANALYTICS } from "@/lib/backend";

export const metadata = { title: "Overview - ServiceHub Admin" };

export default function Page() {
  return USE_BACKEND_ANALYTICS ? <OverviewLive /> : <Overview />;
}
