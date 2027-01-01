import { notFound } from "next/navigation";
import ChatScreen from "@/components/ChatScreen";
import { characters } from "@/lib/characters";

export const dynamicParams = false; // unknown names show a 404

export function generateStaticParams() {
  return characters.map(({ slug }) => ({ slug }));
}

export default async function Page({
  params,
}: {
  params: Promise<{ slug: string }>;
}) {
  const { slug } = await params;
  const character = characters.find((c) => c.slug === slug);
  if (!character) notFound();

  return <ChatScreen character={character} />;
}