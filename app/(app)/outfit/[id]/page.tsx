import { notFound } from "next/navigation";
import { getOutfit } from "@/lib/outfits";
import { OutfitCard } from "@/components/outfit-card";

// owner: feat/booking
export default async function OutfitPage({ params }: PageProps<"/outfit/[id]">) {
  const outfit = await getOutfit((await params).id);
  if (!outfit) notFound();
  return <OutfitCard outfit={outfit} className="max-w-sm" />;
}
