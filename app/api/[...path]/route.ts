import { Types } from "mongoose";
import { NextRequest, NextResponse } from "next/server";
import { randomBytes, timingSafeEqual } from "node:crypto";
import { v2 as cloudinary } from "cloudinary";
import sharp from "sharp";
import { z } from "zod";
import {
  Admin,
  db,
  models,
  site,
  catalog,
  origin,
  hash,
  digest,
  Limit,
  settingsId,
  search,
} from "@/lib/db";
import { quote, schemas, type Section } from "@/lib/schema";
const json = NextResponse.json;
const error = (message: string, status = 400) =>
  json({ error: message }, { status });
const unauthorized = () => error("Sign in required", 401);
async function limited(req: NextRequest, action: string, max: number) {
  const ip =
    req.headers.get("x-real-ip") ||
    req.headers.get("x-forwarded-for")?.split(",").at(-1) ||
    "local";
  const key = digest([action, ip, Math.floor(Date.now() / 600000)].join("/"));
  const item = await Limit.findOneAndUpdate(
    { key },
    {
      $inc: { count: 1 },
      $setOnInsert: { expires: new Date(Date.now() + 1200000) },
    },
    { upsert: true, returnDocument: "after" },
  );
  return item.count > max;
}
async function notify(reference: string) {
  const { RESEND_API_KEY, MAIL_FROM, MAIL_TO } = process.env;
  try {
    if (!RESEND_API_KEY || !MAIL_FROM || !MAIL_TO) throw Error();
    const r = await fetch("https://api.resend.com/emails", {
      method: "POST",
      headers: {
        Authorization: "Bearer " + RESEND_API_KEY,
        "Content-Type": "application/json",
      },
      body: JSON.stringify({
        from: MAIL_FROM,
        to: [MAIL_TO],
        subject: "New enquiry " + reference,
        text: "Open " + origin() + "/admin to review enquiry " + reference,
      }),
      signal: AbortSignal.timeout(7000),
    });
    if (!r.ok) throw Error();
  } catch {
    console.warn("Enquiry saved. Email unavailable.", reference);
  }
}
async function upload(req: NextRequest) {
  const file = (await req.formData()).get("file");
  if (!(file instanceof File) || file.size > 4000000)
    return error("Select a file under 4 MB");
  let bytes: Buffer = Buffer.from(await file.arrayBuffer());
  const pdf =
    file.type === "application/pdf" &&
    bytes.subarray(0, 5).toString() === "%PDF-";
  if (!pdf) {
    try {
      const img = sharp(bytes, { limitInputPixels: 25000000 });
      if (!["jpeg", "png", "webp"].includes((await img.metadata()).format))
        return error("Unsupported image");
      bytes = await img
        .resize({ width: 1800, withoutEnlargement: true })
        .webp({ quality: 88 })
        .toBuffer();
    } catch {
      return error("Invalid image or PDF");
    }
  }
  if (!process.env.CLOUDINARY_URL)
    return error("Configure Cloudinary to upload files", 503);
  const url = await new Promise<string>((resolve, reject) =>
    cloudinary.uploader
      .upload_stream(
        { folder: "somdat", resource_type: "image" },
        (err, res) => (res ? resolve(res.secure_url) : reject(err)),
      )
      .end(bytes),
  );
  return json({ url });
}
function csv(rows: Record<string, unknown>[]) {
  const fields = [
    "reference",
    "createdAt",
    "name",
    "company",
    "mobile",
    "email",
    "city",
    "product",
    "quantity",
    "message",
    "preferred",
    "status",
    "notes",
  ];
  const cell = (x: unknown) => {
    const s = String(x ?? "");
    return (
      '"' + (/^\s*[=+@-]/.test(s) ? "'" : "") + s.replaceAll('"', '""') + '"'
    );
  };
  return new Response(
    [
      fields.join(","),
      ...rows.map((row) => fields.map((k) => cell(row[k])).join(",")),
    ].join("\r\n"),
    {
      headers: {
        "Content-Type": "text/csv;charset=utf-8",
        "Content-Disposition": "attachment; filename=enquiries.csv",
        "Cache-Control": "private,no-store",
      },
    },
  );
}
async function handle(req: NextRequest) {
  try {
    const path = req.nextUrl.pathname.slice(5),
      action = path === "admin-products" ? "products" : path;
    const q = Object.fromEntries(req.nextUrl.searchParams),
      get = req.method === "GET";
    if (!get && req.headers.get("origin") !== origin())
      return error("Origin rejected", 403);
    if (
      Number(req.headers.get("content-length")) >
      (action === "upload" ? 4200000 : 80000)
    )
      return error("Request too large", 413);
    await db();
    if (get && path === "products") return json(await catalog(await site(), q));
    if (!get && ["login", "quote"].includes(action)) {
      if (await limited(req, action, action === "login" ? 8 : 12))
        return error("Please try again in ten minutes", 429);
      const input = await req.json();
      if (action === "quote") {
        const data = quote.parse(input);
        const old = await models.enquiries.findOne({ id: data.id });
        if (old) return json({ reference: old.reference });
        const reference = "SC-" + randomBytes(7).toString("hex").toUpperCase();
        const record = {
          ...data,
          website: undefined,
          reference,
          status: "New" as const,
          notes: "",
        };
        Reflect.deleteProperty(record, "website");
        await models.enquiries.create(record);
        await notify(reference);
        return json({ reference }, { status: 201 });
      }
      const { email, password } = z
        .strictObject({
          email: z.email().toLowerCase(),
          password: z.string().max(128),
        })
        .parse(input);
      const user = await Admin.findOne({ email });
      const candidate = await hash(password, user?.password.split(":")[0]);
      if (
        !user ||
        !timingSafeEqual(Buffer.from(candidate), Buffer.from(user.password))
      )
        return error("Invalid credentials", 401);
      const token = randomBytes(32).toString("hex"),
        expires = new Date(Date.now() + 8 * 3600000);
      await Admin.updateOne(
        { _id: user._id },
        { session: digest(token), expires },
      );
      const response = json({ ok: true });
      response.cookies.set("session", token, {
        httpOnly: true,
        sameSite: "strict",
        secure: origin().startsWith("https:"),
        expires,
        path: "/",
      });
      return response;
    }
    const token = req.cookies.get("session")?.value;
    if (!token) return unauthorized();
    const user = await Admin.findOne({
      session: digest(token),
      expires: { $gt: new Date() },
    });
    if (!user) return unauthorized();
    if (action === "logout" && !get) {
      await Admin.updateOne({ _id: user._id }, { $unset: { session: 1 } });
      const r = json({ ok: true });
      r.cookies.delete("session");
      return r;
    }
    if (action === "upload" && !get) return await upload(req);
    const { products, enquiries } = models;
    if (action === "overview" && get) {
      const [total, published, count, fresh, items] = await Promise.all([
        products.countDocuments(),
        products.countDocuments({ published: true }),
        enquiries.countDocuments(),
        enquiries.countDocuments({ status: "New" }),
        enquiries.find().sort("-createdAt").limit(5).lean(),
      ]);
      return json({
        stats: {
          Products: total,
          Published: published,
          Drafts: total - published,
          Enquiries: count,
          New: fresh,
        },
        items,
      });
    }
    if (!Object.hasOwn(models, action)) return error("Unknown section", 404);
    const section = action as Section;
    const collection = models[section].collection;
    if (get) {
      const filter =
        section === "enquiries"
          ? {
              ...(q.status && { status: q.status }),
              ...(q.search &&
                search(q.search, [
                  "name",
                  "company",
                  "mobile",
                  "product",
                  "reference",
                  "email",
                ])),
            }
          : {};
      const items = await collection
        .find(filter)
        .sort({ createdAt: -1 })
        .toArray();
      if (section === "enquiries" && q.csv) return csv(items);
      return json({ items });
    }
    const { id, remove, data } = z
      .strictObject({
        id: z
          .string()
          .regex(/^[0-9a-f]{24}$/)
          .optional(),
        remove: z.boolean().optional(),
        data: z.unknown().optional(),
      })
      .parse(await req.json());
    const { ObjectId } = Types;
    const _id = new ObjectId(section === "settings" ? settingsId : id);
    if (section === "categories" || section === "brands") {
      const old = await collection.findOne({ _id });
      if (
        old &&
        (remove ||
          (data &&
            typeof data === "object" &&
            "slug" in data &&
            data.slug !== old.slug) ||
          (data &&
            typeof data === "object" &&
            "published" in data &&
            !data.published))
      ) {
        const associated =
          section === "brands" ? { brand: old.slug } : { category: old.slug };
        if (
          await products.exists({
            ...associated,
            ...(!remove &&
            data &&
            typeof data === "object" &&
            "slug" in data &&
            data.slug === old.slug
              ? { published: true }
              : {}),
          })
        )
          return error(
            "Reassign linked products or unpublish active listings first",
            409,
          );
      }
    }
    if (remove) {
      if (!id || section === "enquiries" || section === "settings")
        return error("Cannot delete");
      await collection.deleteOne({ _id });
    } else {
      const value = schemas[section].parse(data);
      if (section === "products") {
        const value = schemas.products.parse(data);
        const published = value.published ? { published: true } : {};
        if (
          !(await models.brands.exists({ slug: value.brand, ...published })) ||
          !(await models.categories.exists({
            slug: value.category,
            ...published,
          }))
        )
          return error(
            "Select an existing brand and category. Publish both before listing.",
          );
        if (value.published && (!value.images.length || !value.summary))
          return error("Add an approved image and summary before publishing");
      }
      if (id || section === "settings") {
        const result = await collection.updateOne(
          { _id },
          { $set: { ...value, updatedAt: new Date() } },
          { upsert: section === "settings" },
        );
        if (!result.matchedCount && !result.upsertedCount)
          return error("Record missing", 404);
      } else if (section !== "enquiries")
        await collection.insertOne({
          ...value,
          createdAt: new Date(),
          updatedAt: new Date(),
        });
      else return error("Select an enquiry");
    }
    return json({ ok: true });
  } catch (e) {
    if (e instanceof z.ZodError)
      return error("Check " + e.issues.map((i) => i.path.join(".")).join(", "));
    if (e instanceof SyntaxError) return error("Invalid request");
    if (e && typeof e === "object" && "code" in e && e.code === 11000)
      return error("This record already exists", 409);
    console.error(
      "Service operation failed",
      e instanceof Error ? e.name : "unknown",
    );
    return error("Service unavailable. Please try again or call us.", 503);
  }
}
export { handle as GET, handle as POST };
