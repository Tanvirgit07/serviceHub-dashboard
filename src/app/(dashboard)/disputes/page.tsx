import DisputesList from "./_components/DisputesList";
import DisputesLive from "./_components/DisputesLive";
import { USE_BACKEND_SUPPORT } from "@/lib/backend";

export const metadata = { title: "Disputes - ServiceHub Admin" };

export default function Page() {
  return USE_BACKEND_SUPPORT ? <DisputesLive /> : <DisputesList />;
}
