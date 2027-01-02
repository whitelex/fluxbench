import type { MetadataRoute } from "next";

const SITE_URL = "https://www.fluxbench.org";

export default function sitemap(): MetadataRoute.Sitemap {
  const now = new Date();

  const routes: Array<{
    path: string;
    changeFrequency: MetadataRoute.Sitemap[number]["changeFrequency"];
    priority: number;
  }> = [
    { path: "/", changeFrequency: "weekly", priority: 1.0 },
    { path: "/mcp", changeFrequency: "weekly", priority: 0.95 },
    { path: "/ai-circuit-design", changeFrequency: "weekly", priority: 0.95 },
    { path: "/ai-pcb-design", changeFrequency: "weekly", priority: 0.9 },
    { path: "/breadboard-simulator", changeFrequency: "weekly", priority: 0.9 },
    { path: "/online-spice-simulator", changeFrequency: "weekly", priority: 0.9 },
    { path: "/esp32-simulator", changeFrequency: "weekly", priority: 0.9 },
    { path: "/alternatives/tinkercad", changeFrequency: "weekly", priority: 0.85 },
    { path: "/labs", changeFrequency: "weekly", priority: 0.85 },
  ];

  return routes.map((route) => ({
    url: `${SITE_URL}${route.path}`,
    lastModified: now,
    changeFrequency: route.changeFrequency,
    priority: route.priority,
  }));
}
