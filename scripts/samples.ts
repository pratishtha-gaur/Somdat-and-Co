import { models } from "../lib/db";
import { isPrototype } from "../lib/prototype";
export async function samples() {
  if (!isPrototype()) throw new Error("Prototype database required");
  const entries = [
    [
      "Lockstitch",
      "Everyday seams for shirts, uniforms and lightweight garments.",
      "Garment assembly and tailoring",
      "seam",
    ],
    [
      "Overlock",
      "Finish raw fabric edges on knitwear and stretch garments.",
      "Knitwear and edge finishing",
      "edge",
    ],
    [
      "Bag Closing",
      "Close filled sacks and woven bags for industrial packaging.",
      "Packaging and sack closing",
      "bag",
    ],
  ] as const;
  for (const [i, [type, summary, applications, art]] of entries.entries()) {
    const brand = i === 2 ? "sample-b" : "sample-a",
      category = "example-" + art,
      slug = "sample-" + art;
    await models.brands.updateOne(
      { slug: brand },
      {
        $setOnInsert: {
          name: i === 2 ? "Sample B" : "Sample A",
          published: true,
        },
      },
      { upsert: true },
    );
    await models.categories.updateOne(
      { slug: category },
      { $setOnInsert: { name: type + " Machines", published: true } },
      { upsert: true },
    );
    await models.products.updateOne(
      { slug },
      {
        $setOnInsert: {
          name: type + " Machine",
          model: "DEMO-0" + (i + 1),
          brand,
          category,
          type,
          summary,
          description:
            summary +
            " This example illustrates the enquiry process. It does not represent stock or a confirmed model.",
          applications,
          features: "",
          specifications: [["Machine type", type]],
          images: ["/samples/" + art + ".svg"],
          price: null,
          brochure: "",
          availability: "",
          featured: true,
          published: true,
          seoTitle: "",
          seoDescription: "",
        },
      },
      { upsert: true },
    );
  }
}
