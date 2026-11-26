import BusinessDetail from "./_components/BusinessDetail";

export const metadata = { title: "Business details - ServiceHub Admin" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <BusinessDetail id={id} />;
}
