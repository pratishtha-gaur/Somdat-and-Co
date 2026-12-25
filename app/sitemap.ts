import { site, models, origin } from "@/lib/db";
export const dynamic = "force-dynamic";
export default async function sitemap() {
  const { visible, categories, brands } = await site();
  const products = await models.products.find(visible).select("slug").lean();
  return [
    "",
    "about",
    "products",
    "contact",
    "quote",
    "privacy",
    "brands",
    "spare-parts",
    ...products.map((x) => "products/" + x.slug),
    ...categories.map((x) => "products/category/" + x.slug),
    ...brands.map((x) => "brands/" + x.slug),
  ].map((path) => ({ url: origin() + "/" + path }));
}
