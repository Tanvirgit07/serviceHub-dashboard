import SupportInbox from "./_components/SupportInbox";
import SupportLive from "./_components/SupportLive";
import { USE_BACKEND_SUPPORT } from "@/lib/backend";

export const metadata = { title: "Support tickets - ServiceHub Admin" };

export default function Page() {
  return USE_BACKEND_SUPPORT ? <SupportLive /> : <SupportInbox />;
}
