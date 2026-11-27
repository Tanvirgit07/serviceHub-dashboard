import { notFound } from "next/navigation";
import TicketDetail from "./_components/TicketDetail";
import TicketDetailLive from "./_components/TicketDetailLive";
import { getTicket } from "@/data/supportData";
import { USE_BACKEND_SUPPORT } from "@/lib/backend";

export const metadata = { title: "Ticket details - ServiceHub Admin" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const ref = decodeURIComponent(id);
  if (USE_BACKEND_SUPPORT) return <TicketDetailLive id={ref} />;
  if (!getTicket(id)) notFound();
  return <TicketDetail id={id} />;
}
