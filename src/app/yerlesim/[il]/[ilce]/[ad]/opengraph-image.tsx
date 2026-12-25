import { shareImage, SHARE_IMAGE_SIZE } from "@/app/_components/shareImage";
import { getSettlement } from "@/app/_data/pageData";
import { verdict } from "@/features/settlement-detail";
import { RISK_COLORS } from "@/shared/assessment/assessment";
import { describeExits } from "@/shared/assessment/settlement";

export const alt = "Yerleşimin tahliye riski ve bağımsız çıkış sayısı";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default async function Image({
  params,
}: {
  readonly params: Promise<{ readonly il: string; readonly ilce: string; readonly ad: string }>;
}) {
  const { il, ilce, ad } = await params;
  const detail = await getSettlement(il, ilce, ad);
  const { name, districtName, provinceName } = detail.settlement;
  return shareImage({
    title: name,
    subtitle: `${districtName}, ${provinceName}`,
    result: {
      color: RISK_COLORS[detail.fire?.riskClass ?? "none"],
      text: verdict(detail),
      detail: describeExits(detail.access?.nodeDisjointExits ?? null),
    },
  });
}
