import { getServerSession } from "next-auth";
import { redirect } from "next/navigation";
import { authOptions } from "@/lib/auth";
import TagPage from "@/components/TagPage";

export default async function TagRoute({ params }: { params: { name: string } }) {
  const session = await getServerSession(authOptions);
  if (!session) redirect("/login");
  return <TagPage name={decodeURIComponent(params.name)} />;
}
