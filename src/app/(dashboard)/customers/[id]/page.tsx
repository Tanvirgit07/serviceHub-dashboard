import CustomerDetail from "../_components/CustomerDetail";

export const metadata = { title: "Customer - ServiceHub Admin" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <CustomerDetail id={id} />;
}
