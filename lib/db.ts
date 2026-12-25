import mongoose, { Schema, Model } from "mongoose";
import { z } from "zod";
import {
  defaults,
  schemas,
  quote,
  statuses,
  type Product,
  type Listing,
  type Settings,
} from "./schema";
import { scrypt, randomBytes, createHash } from "node:crypto";
import { promisify } from "node:util";
let connecting: Promise<typeof mongoose> | undefined;
export async function db() {
  const uri = z
    .string()
    .regex(/^mongodb(\+srv)?:\/\//)
    .parse(process.env.MONGODB_URI);
  if (!mongoose.connection.readyState)
    connecting = mongoose.connect(uri, {
      serverSelectionTimeoutMS: 5000,
      maxPoolSize: 8,
    });
  await connecting;
}
export function origin() {
  return new URL(z.url({ protocol: /^https?$/ }).parse(process.env.SITE_URL))
    .origin;
}
export const digest = (s: string) =>
  createHash("sha256").update(s).digest("hex");
export async function hash(
  password: string,
  salt = randomBytes(16).toString("hex"),
) {
  return (
    salt +
    ":" +
    ((await promisify(scrypt)(password, salt, 64)) as Buffer).toString("hex")
  );
}
const required = { type: String, required: true },
  unique = { ...required, unique: true };
function model<T>(name: string, fields: Record<string, unknown>) {
  const schema = new Schema(fields as mongoose.SchemaDefinition, {
    timestamps: true,
    versionKey: false,
    strict: "throw",
  });
  return (mongoose.models[name] || mongoose.model(name, schema)) as Model<
    T & { createdAt: Date }
  >;
}
const listing = {
  name: required,
  slug: unique,
  published: { type: Boolean, index: true, default: false },
};
export const models = {
  categories: model<Listing>("Category", listing),
  brands: model<Listing>("Brand", listing),
  products: model<Product>("Product", {
    ...listing,
    brand: { ...required, index: true },
    category: { ...required, index: true },
    model: { ...required, index: true },
    type: { type: String, index: true },
    summary: String,
    description: String,
    features: String,
    applications: String,
    specifications: [[String]],
    images: [String],
    brochure: String,
    price: { type: Number, min: 0 },
    availability: String,
    featured: { type: Boolean, index: true },
    seoTitle: String,
    seoDescription: String,
  }),
  settings: model<Settings>("SiteSettings", {
    logo: String,
    phones: [String],
    whatsapp: String,
    email: String,
    hours: String,
    address: required,
    map: required,
    social: [String],
    headline: required,
    accent: required,
    intro: required,
    about: required,
    seoTitle: required,
    seoDescription: required,
  }),
  faqs: model<z.infer<typeof schemas.faqs>>("FAQ", {
    question: required,
    answer: required,
    published: Boolean,
  }),
  enquiries: model<
    Omit<z.infer<typeof quote>, "website"> &
      z.infer<typeof schemas.enquiries> & { reference: string }
  >("Enquiry", {
    name: { ...required, index: true },
    company: String,
    mobile: required,
    email: String,
    city: required,
    product: required,
    quantity: { type: Number, min: 1 },
    message: required,
    preferred: required,
    consent: Boolean,
    id: unique,
    reference: unique,
    status: { type: String, enum: statuses, index: true },
    notes: String,
  }),
};
export const Admin = model<{
  email: string;
  password: string;
  session: string;
  expires: Date;
}>("Admin", {
  email: unique,
  password: required,
  session: String,
  expires: Date,
});
export const Limit = model<{ key: string; count: number; expires: Date }>(
  "Limit",
  { key: unique, count: Number, expires: { type: Date, expires: 0 } },
);
export const settingsId = "000000000000000000000001";
export async function site() {
  await db();
  const [settings, brands, categories] = await Promise.all([
    models.settings.findById(settingsId).lean(),
    models.brands.find({ published: true }).sort("name").lean(),
    models.categories.find({ published: true }).sort("name").lean(),
  ]);
  return {
    s: settings || defaults,
    brands,
    categories,
    visible: {
      published: true,
      brand: { $in: brands.map((b) => b.slug) },
      category: { $in: categories.map((c) => c.slug) },
    },
  };
}
export const search = (s: string, keys: string[]) => ({
  $or: keys.map((k) => ({
    [k]: new RegExp(
      s.slice(0, 100).replace(/[.*+?^${}()|[\]\\]/g, "\\$&"),
      "i",
    ),
  })),
});
export async function catalog(
  data: Awaited<ReturnType<typeof site>>,
  q: Record<string, string>,
) {
  const where = {
    ...data.visible,
    ...(q.q ? search(q.q, ["name", "model", "brand"]) : {}),
    ...(q.type && { type: q.type }),
    ...(q.brand && {
      brand: { $in: data.visible.brand.$in.filter((x) => x === q.brand) },
    }),
    ...(q.category && {
      category: {
        $in: data.visible.category.$in.filter((x) => x === q.category),
      },
    }),
  };
  const page = Math.max(1, Math.min(10000, parseInt(q.page) || 1));
  const [items, total] = await Promise.all([
    models.products
      .find(where)
      .sort(
        q.sort === "name"
          ? "name _id"
          : q.sort === "newest"
            ? "-createdAt -_id"
            : "-featured name _id",
      )
      .skip((page - 1) * 12)
      .limit(12)
      .lean(),
    models.products.countDocuments(where),
  ]);
  return { items, total, page };
}
