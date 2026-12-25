import { api } from "@/app/_data/pageData";
import { geoJsonResponse } from "@/app/harita-veri/geoJsonResponse";
import { createHttpSettlementDetailRepository, exitFeatures } from "@/features/settlement-detail";

/** İl haritasında seçilen yerleşimin çıkış yolları. */
export async function GET(
  _request: Request,
  { params }: { params: Promise<{ il: string; ilce: string; ad: string }> },
): Promise<Response> {
  const { il, ilce, ad } = await params;
  return geoJsonResponse(
    await createHttpSettlementDetailRepository(api()).load(il, ilce, ad),
    ({ access }) => exitFeatures(access?.exits ?? []),
  );
}
