import PaymentDetailLive from "./_components/PaymentDetailLive";

export default async function PaymentDetailPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <PaymentDetailLive id={id} />;
}
