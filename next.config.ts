export default {
  allowedDevOrigins: process.env.CODEX_PREVIEW_HOST
    ? [process.env.CODEX_PREVIEW_HOST]
    : [],
  devIndicators: false,
  poweredByHeader: false,
  images: {
    remotePatterns: [{ protocol: "https", hostname: "res.cloudinary.com" }],
  },
  async headers() {
    return [
      {
        source: "/:path*",
        headers: Object.entries({
          "X-Content-Type-Options": "nosniff",
          "X-Frame-Options": "DENY",
          "Referrer-Policy": "strict-origin-when-cross-origin",
          "Content-Security-Policy":
            "base-uri 'self'; object-src 'none'; frame-ancestors 'none'; form-action 'self'",
        }).map(([key, value]) => ({ key, value })),
      },
    ];
  },
};
