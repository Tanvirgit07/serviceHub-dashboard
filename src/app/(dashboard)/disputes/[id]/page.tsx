import { notFound } from "next/navigation";
import DisputeDetail from "./_components/DisputeDetail";
import DisputeDetailLive from "./_components/DisputeDetailLive";
import { getDispute } from "@/data/disputesData";
import { USE_BACKEND_SUPPORT } from "@/lib/backend";

export const metadata = { title: "Dispute details - ServiceHub Admin" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ref = decodeURIComponent(id);
  if (USE_BACKEND_SUPPORT) return <DisputeDetailLive id={ref} />;
  if (!getDispute(id)) notFound();
  return <DisputeDetail id={id} />;
}
