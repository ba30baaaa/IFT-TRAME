import { ImageResponse } from "next/og";

export const size = { width: 512, height: 512 };
export const contentType = "image/png";

export default function Icon() {
  return new ImageResponse(
    <div style={{ display: "flex", width: "100%", height: "100%", background: "#0E0E0E", color: "#F4F3EF", alignItems: "center", justifyContent: "center", gap: 24 }}>
      <div style={{ display: "flex", height: 160, gap: 4 }}>
        {["#000091", "#FFFFFF", "#E1000F"].map((background) => <div key={background} style={{ width: 12, height: "100%", background }} />)}
      </div>
      <div style={{ display: "flex", fontSize: 176, fontWeight: 700, letterSpacing: -8 }}>IFT</div>
    </div>, size,
  );
}
