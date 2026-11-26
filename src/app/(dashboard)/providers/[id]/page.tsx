import ProviderDetail from "../_components/ProviderDetail";

export const metadata = { title: "Provider - ServiceHub Admin" };

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  return <ProviderDetail id={id} />;
}
