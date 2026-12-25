import { isPrototype } from "./prototype";
import { z } from "zod";
const str = z.string().trim().max(180),
  req = str.min(1),
  long = z.string().trim().max(5000),
  phone = z.string().regex(/^\+[1-9][\d ]{7,20}$/),
  url = z.url({ protocol: /^https$/ }).max(800),
  media = url.refine(
    (x) => URL.canParse(x) && new URL(x).hostname === "res.cloudinary.com",
  ),
  optional = <T extends z.ZodType<string>>(s: T) => s.or(z.literal(""));
const listing = {
  name: req,
  slug: z
    .string()
    .max(120)
    .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
  published: z.boolean(),
};
export const statuses = [
  "New",
  "Contacted",
  "Quotation Sent",
  "Converted",
  "Closed",
] as const;
export const schemas = {
  categories: z.strictObject(listing),
  brands: z.strictObject(listing),
  products: z.strictObject({
    ...listing,
    brand: req,
    category: req,
    model: req,
    type: str,
    summary: long,
    description: long,
    features: long,
    applications: long,
    specifications: z.array(z.tuple([req, req])).max(80),
    images: z
      .array(
        z.union([
          media,
          z
            .enum([
              "/samples/seam.svg",
              "/samples/edge.svg",
              "/samples/bag.svg",
            ])
            .refine(isPrototype),
        ]),
      )
      .max(10),
    brochure: media.or(z.literal("")),
    price: z.number().positive().nullable(),
    availability: str,
    featured: z.boolean(),
    seoTitle: str,
    seoDescription: str,
  }),
  faqs: z.strictObject({
    question: req,
    answer: long.min(1),
    published: z.boolean(),
  }),
  settings: z.strictObject({
    logo: media.or(z.literal("")),
    phones: z.array(phone).min(1).max(8),
    whatsapp: optional(phone),
    email: optional(z.email()),
    hours: str,
    address: req,
    map: url,
    social: z.array(url).max(10),
    headline: req,
    accent: req,
    intro: long.min(1),
    about: long.min(1),
    seoTitle: req,
    seoDescription: req,
  }),
  enquiries: z.strictObject({ status: z.enum(statuses), notes: long }),
};
export type Section = keyof typeof schemas;
export type Product = z.infer<typeof schemas.products>;
export type Settings = z.infer<typeof schemas.settings>;
export type Listing = z.infer<typeof schemas.brands>;
export const quote = z
  .strictObject({
    name: req.min(2),
    company: str,
    mobile: phone.refine((x) =>
      /^\+[1-9]\d{7,14}$/.test(x.replaceAll(" ", "")),
    ),
    email: optional(z.email()),
    city: req,
    product: req,
    quantity: z.number().int().min(1).max(1000000),
    message: long.min(3),
    preferred: z.enum(["Phone", "Email"]),
    consent: z.literal(true),
    website: z.literal(""),
    id: z.uuid(),
  })
  .refine((v) => v.preferred !== "Email" || v.email, {
    path: ["email"],
    message: "Enter an email address for replies",
  });
export const defaults: Settings = {
  logo: "",
  phones: ["+91 11 2510 1254", "+91 11 2591 2974"],
  whatsapp: "",
  hours: "",
  email: "",
  address: "H-62, Tanwar Road, Bali Nagar, New Delhi, Delhi – 110015, India",
  map: "https://www.google.com/maps/dir/?api=1&destination=H-62+Tanwar+Road+Bali+Nagar+New+Delhi+110015",
  social: [],
  headline: "Precision Machines.",
  accent: "Powerful Performance.",
  intro:
    "Industrial sewing machines and stitching solutions for garment manufacturers, factories, tailoring businesses and professionals.",
  about:
    "Somdat & Company is a sewing machine dealer based in Bali Nagar, New Delhi, offering industrial and domestic sewing machinery for a variety of stitching applications. The company focuses on helping businesses and sewing professionals find suitable equipment for their requirements.",
  seoTitle: "Industrial Sewing Machine Dealer in Delhi | Somdat & Company",
  seoDescription:
    "Explore industrial sewing machines and request a quotation from Somdat & Company in Bali Nagar, near Ramesh Nagar Metro Station, New Delhi.",
};
