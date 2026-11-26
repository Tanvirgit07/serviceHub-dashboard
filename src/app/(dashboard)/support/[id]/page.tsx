import { notFound } from "next/navigation";
import TicketDetail from "./_components/TicketDetail";
import { getTicket } from "@/data/supportData";

export const metadata = { title: "Ticket details - ServiceHub Admin" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  if (!getTicket(id)) notFound();
  return <TicketDetail id={id} />;
}
