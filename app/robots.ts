import { isPrototype } from "@/lib/prototype";
import { origin } from "@/lib/db";
export const dynamic = "force-dynamic";
export default function robots() {
  if (isPrototype()) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: { userAgent: "*", disallow: ["/admin", "/api/"] },
    sitemap: origin() + "/sitemap.xml",
  };
}
