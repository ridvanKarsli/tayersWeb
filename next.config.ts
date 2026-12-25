import type { NextConfig } from "next";

const development = process.env.NODE_ENV === "development";

/**
 * Site dışarıya hiç istek yapmaz. Next.js sayfa verisini satır içi betiklerle taşıdığı için
 * `script-src` satır içine izin verir; geliştirme sunucusu ayrıca `eval` kullanır.
 */
const contentSecurityPolicy = [
  "default-src 'self'",
  `script-src 'self' 'unsafe-inline'${development ? " 'unsafe-eval'" : ""}`,
  "style-src 'self' 'unsafe-inline'",
  "img-src 'self' data: blob:",
  "worker-src 'self' blob:",
  "object-src 'none'",
  "base-uri 'self'",
  "form-action 'self'",
  "frame-ancestors 'none'",
].join("; ");

const securityHeaders = [
  { key: "Content-Security-Policy", value: contentSecurityPolicy },
  { key: "X-Content-Type-Options", value: "nosniff" },
  { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
  { key: "Permissions-Policy", value: "camera=(), geolocation=(), microphone=()" },
  // Yalnızca HTTPS üzerinden gelen yanıtta geçerlidir; yerel geliştirmeyi etkilemez.
  { key: "Strict-Transport-Security", value: "max-age=31536000" },
];

const nextConfig: NextConfig = {
  // Docker imajı için yalnızca gerekli dosyaları içeren bağımsız çıktı.
  output: "standalone",
  reactStrictMode: true,
  poweredByHeader: false,
  // Üretilen sayfalar ve API yanıtları yalnız bellekte, bu sınıra kadar saklanır. Diske yazılsa eski
  // kayıtlar silinmez; uydurma adreslerle gelen istekler diski doldurabilirdi.
  cacheMaxMemorySize: 128 * 1024 * 1024,
  experimental: { isrFlushToDisk: false },
  async headers() {
    return [{ source: "/:path*", headers: securityHeaders }];
  },
};

export default nextConfig;
