import { shareImage, SHARE_IMAGE_SIZE } from "@/app/_components/shareImage";

export const alt = "TAYERS: Köyünüz bir yangında kaç yoldan çıkabilir?";
export const size = SHARE_IMAGE_SIZE;
export const contentType = "image/png";

export default function Image() {
  return shareImage({
    title: "Köyünüz bir yangında kaç yoldan çıkabilir?",
    subtitle: "Türkiye'deki köy ve mahallelerin tahliye riski haritası",
  });
}
