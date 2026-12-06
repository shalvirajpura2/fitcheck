import { PageTitle } from "@/components/outfit-card";
import { ListFlow } from "@/components/listing/list-flow";
import { requireProfile } from "@/lib/auth";
import { AREA_NAMES } from "@/lib/constants";

export default async function ListPage() {
  const profile = await requireProfile();
  const area = profile.area && AREA_NAMES.includes(profile.area) ? profile.area : AREA_NAMES[0];
  return (
    <>
      <PageTitle sub="snap it, we fill in the rest. you just check it.">
        list a <span className="hl">fit</span>
      </PageTitle>
      <ListFlow defaultArea={area} />
    </>
  );
}
