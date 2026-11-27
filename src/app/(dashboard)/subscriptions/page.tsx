import SubscriptionsView from "./_components/SubscriptionsView";
import SubscriptionsLive from "./_components/SubscriptionsLive";
import { USE_BACKEND_SUBSCRIPTIONS } from "@/lib/backend";

export const metadata = { title: "Subscriptions - ServiceHub Admin" };

export default function Page() {
  return USE_BACKEND_SUBSCRIPTIONS ? <SubscriptionsLive /> : <SubscriptionsView />;
}
