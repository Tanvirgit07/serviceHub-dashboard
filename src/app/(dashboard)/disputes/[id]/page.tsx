import { notFound } from "next/navigation";
import DisputeDetail from "./_components/DisputeDetail";
import { getDispute } from "@/data/disputesData";

export const metadata = { title: "Dispute details - ServiceHub Admin" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getDispute(id)) notFound();
  return <DisputeDetail id={id} />;
}
