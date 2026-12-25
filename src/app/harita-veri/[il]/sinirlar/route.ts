import { api } from "@/app/_data/pageData";
import { geoJsonResponse } from "@/app/harita-veri/geoJsonResponse";
import { createHttpProvinceMapRepository } from "@/features/settlement-map";
import { landFeatures } from "@/shared/map/land";

/** Haritanın altlığı: ilin, ilçelerinin ve komşu illerin sınırları. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ il: string }> },
): Promise<Response> {
  const { il } = await params;
  return geoJsonResponse(await createHttpProvinceMapRepository(api()).loadLand(il), landFeatures);
}
