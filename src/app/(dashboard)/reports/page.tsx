import ReportsView from "./_components/ReportsView";
import ReportsLive from "./_components/ReportsLive";
import { USE_BACKEND_ANALYTICS } from "@/lib/backend";

export const metadata = { title: "Analytics & Reports - ServiceHub Admin" };

export default function Page() {
  return USE_BACKEND_ANALYTICS ? <ReportsLive /> : <ReportsView />;
}
