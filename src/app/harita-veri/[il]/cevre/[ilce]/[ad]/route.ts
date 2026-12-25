import { api } from "@/app/_data/pageData";
import { geoJsonResponse } from "@/app/harita-veri/geoJsonResponse";
import {
  createHttpSettlementDetailRepository,
  surroundingFeatures,
} from "@/features/settlement-detail";

/** Yerleşim haritasının çevresi: yakındaki yollar ve yerleşimler. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ il: string; ilce: string; ad: string }> },
): Promise<Response> {
  const { il, ilce, ad } = await params;
  return geoJsonResponse(
    await createHttpSettlementDetailRepository(api()).loadSurroundings(il, ilce, ad),
    surroundingFeatures,
  );
}
