import { isPrototype } from "../lib/prototype";
import { samples } from "./samples";
import { models, db, Admin, hash, settingsId } from "../lib/db";
import { defaults } from "../lib/schema";
import { z } from "zod";
import mongoose from "mongoose";
const categories = [
  "Industrial Sewing Machines",
  "Single Needle Lockstitch Machines",
  "Overlock Machines",
  "Computerized Sewing Machines",
  "Heavy-Duty Sewing Machines",
  "Zigzag Machines",
  "Flatlock and Hemming Machines",
  "Bag Closing Machines",
  "Domestic Sewing Machines",
  "Spare Parts and Accessories",
];
const slug = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-");
async function setup() {
  if (process.argv.includes("--prototype") && !isPrototype()) throw Error();
  await db();
  if (process.argv.includes("--admin")) {
    const email = z.email().parse(process.env.ADMIN_EMAIL).toLowerCase();
    const password = await hash(
      z.string().min(14).max(128).parse(process.env.ADMIN_PASSWORD),
    );
    await Admin.create({ email, password });
    return;
  }
  if (
    process.argv.includes("--prototype") &&
    (await models.settings.exists({ _id: settingsId }))
  )
    return;
  await models.settings.updateOne(
    { _id: settingsId },
    { $setOnInsert: defaults },
    { upsert: true },
  );
  for (const [group, names] of [
    ["categories", categories],
    ["brands", ["JACK", "JUKI", "USHA", "Siruba", "Taking", "Revo"]],
  ] as const)
    for (const name of names)
      await models[group].updateOne(
        { slug: slug(name) },
        { $setOnInsert: { name, published: false } },
        { upsert: true },
      );
  for (const [brand, model, type, i] of [
    ["JACK", "A5E", "Computerized Lockstitch", 3],
    ["Siruba", "DT8200-72-HL/C-11", "Lockstitch", 1],
    ["Siruba", "C007K-W542-/CFC", "Elastic Hemming", 6],
    ["Taking", "TK-457A-105-L", "Zigzag Lockstitch", 5],
    ["Taking", "TK-471", "Heavy-Duty Lockstitch", 4],
    ["Revo", "DA", "Bag Closer", 7],
    ["USHA", "Anand Composite", "Domestic", 8],
  ] as const) {
    await models.products.updateOne(
      { slug: slug(brand + " " + model) },
      {
        $setOnInsert: {
          name: [brand, model, type, "Sewing Machine"].join(" "),
          model,
          brand: slug(brand),
          category: slug(categories[i]),
          type,
          featured: false,
          published: false,
          price: null,
          summary: "",
          description: "",
          features: "",
          applications: "",
          availability: "",
          seoTitle: "",
          seoDescription: "",
          brochure: "",
        },
      },
      { upsert: true },
    );
  }
  for (const [question, answer] of [
    [
      "How can I request the price of a machine?",
      "Send the model and quantity through Request a Quote, or call us directly.",
    ],
    [
      "Can I enquire about multiple machines?",
      "Yes. List each model and quantity in your message.",
    ],
    [
      "How do I find a suitable machine for my fabric?",
      "Tell us the fabric weight, layers, stitch and daily production volume.",
    ],
    [
      "How can I check product availability?",
      "Call with the model number before visiting.",
    ],
    [
      "Where is Somdat & Company located?",
      "In Bali Nagar, New Delhi, near Ramesh Nagar Metro Station, pillar 366.",
    ],
    [
      "How can I enquire about spare parts?",
      "Include the machine model and part number in your enquiry.",
    ],
  ])
    await models.faqs.updateOne(
      { question },
      { $setOnInsert: { answer, published: true } },
      { upsert: true },
    );
  if (process.argv.includes("--prototype")) await samples();
}
setup()
  .catch(() => {
    console.error(
      "Setup failed. Check credentials, database access and duplicate accounts.",
    );
    process.exitCode = 1;
  })
  .finally(() => mongoose.disconnect());
