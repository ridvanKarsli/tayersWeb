import { ImageResponse } from "next/og";
import { Wordmark } from "@/shared/ui/Logo";

export const SHARE_IMAGE_SIZE = { width: 1200, height: 630 };

export interface ShareImageContent {
  readonly title: string;
  readonly subtitle: string;
  /** Alttaki şerit: rengi ve yazısı; genel görselde yoktur. */
  readonly result?: { readonly color: string; readonly text: string; readonly detail: string };
}

/** Bağlantı mesajlaşma uygulamalarında paylaşılınca görünen resim. */
export function shareImage({ title, subtitle, result }: ShareImageContent): ImageResponse {
  return new ImageResponse(
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        flexDirection: "column",
        justifyContent: "space-between",
        padding: 72,
        background: "#0f332a",
        color: "#f2f7f4",
      }}
    >
      <Wordmark height={64} lettersColor="#f2f7f4" treeColor="#7cc3a6" />
      <div style={{ display: "flex", flexDirection: "column", gap: 16 }}>
        <div style={{ display: "flex", fontSize: title.length > 28 ? 72 : 104, lineHeight: 1.05 }}>
          {title}
        </div>
        <div style={{ display: "flex", fontSize: 40, color: "#c5d8cf" }}>{subtitle}</div>
      </div>
      {result ? (
        <div style={{ display: "flex", alignItems: "center", gap: 28, fontSize: 44 }}>
          <div style={{ width: 56, height: 56, borderRadius: 28, background: result.color }} />
          <div style={{ display: "flex" }}>{result.text}</div>
          <div style={{ display: "flex", color: "#c5d8cf" }}>{result.detail}</div>
        </div>
      ) : (
        <div style={{ display: "flex", height: 20 }}>
          {["#f2d16b", "#ec9a3c", "#c8451f", "#8f1d21"].map((color) => (
            <div key={color} style={{ flex: 1, background: color }} />
          ))}
        </div>
      )}
    </div>,
    SHARE_IMAGE_SIZE,
  );
}
