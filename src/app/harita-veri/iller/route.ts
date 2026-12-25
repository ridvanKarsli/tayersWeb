import { api } from "@/app/_data/pageData";
import { boundaryFeatures, createHttpOverviewRepository } from "@/features/turkey-overview";
import { geoJsonResponse } from "../geoJsonResponse";

/** Ana sayfadaki haritanın il sınırları. */
export async function GET(): Promise<Response> {
  return geoJsonResponse(
    await createHttpOverviewRepository(api()).loadBoundaries(),
    boundaryFeatures,
  );
}
