import RefundDetail from "./_components/RefundDetail";

export const metadata = { title: "Refund details - ServiceHub Admin" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <RefundDetail id={id} />;
}
