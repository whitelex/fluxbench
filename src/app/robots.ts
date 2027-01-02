import type { MetadataRoute } from "next";

export default function robots(): MetadataRoute.Robots {
  return {
    rules: [
      {
        userAgent: "*",
        allow: "/",
        disallow: ["/api/auth/", "/api/simulations/", "/api/mcp/keys/"],
      },
    ],
    sitemap: "https://www.fluxbench.org/sitemap.xml",
    host: "https://www.fluxbench.org",
  };
}
