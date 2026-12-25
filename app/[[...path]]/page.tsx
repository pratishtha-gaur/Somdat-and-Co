import { isPrototype } from "@/lib/prototype";
import Image from "next/image";
import { Suspense, cache } from "react";
import { notFound } from "next/navigation";
import {
  Phone,
  MapPin,
  ArrowRight,
  FileText,
  Layers,
  Factory,
  Scissors,
  Shirt,
  Package,
  BriefcaseBusiness,
  MessageCircle,
  Check,
  Cog,
  Headphones,
  Boxes,
} from "lucide-react";
import { site, catalog, models, origin } from "@/lib/db";
import type { Product } from "@/lib/schema";
import { Nav, Gallery, Quote } from "../widgets";
export const dynamic = "force-dynamic";
type Props = {
  params: Promise<{ path?: string[] }>;
  searchParams: Promise<Record<string, string | string[]>>;
};
const get = cache(site);
const detail = cache(async (slug: string) =>
  models.products.findOne({ ...(await get()).visible, slug }).lean(),
);
const titles: Record<string, string> = {
  "": "Home",
  products: "Industrial Sewing Machines",
  brands: "Sewing Machine Brands",
  about: "About Us",
  contact: "Contact Us",
  quote: "Request a Quote",
  privacy: "Privacy Policy",
  "spare-parts": "Industrial Sewing Machine Spare Parts in Delhi",
};
async function route(params: Props["params"]) {
  const { path = [] } = await params,
    [root = "", slug, key] = path;
  const data = await get();
  const product =
    path.length === 2 && root === "products" ? await detail(slug) : null;
  const title =
    path.length <= 1 && Object.hasOwn(titles, root)
      ? titles[root]
      : product?.name ||
        (path.length === 2 && root === "brands"
          ? data.brands.find((x) => x.slug === slug)?.name
          : path.length === 3 && root === "products" && slug === "category"
            ? data.categories.find((x) => x.slug === key)?.name
            : null);
  if (!title) notFound();
  return {
    ...data,
    title,
    product,
    root,
    slug,
    key,
    url: origin() + "/" + path.join("/"),
  };
}
export async function generateMetadata({ params }: Props) {
  const { title: t, root, product: p, s, url } = await route(params);
  const title = p?.seoTitle || (root ? t + " | Somdat & Company" : s.seoTitle),
    description = p?.seoDescription || p?.summary || s.seoDescription;
  return {
    title,
    description,
    robots: isPrototype() ? { index: false, follow: false } : undefined,
    alternates: { canonical: url },
    openGraph: {
      title,
      description,
      url,
      images: [p?.images[0] || origin() + "/machine.webp"],
    },
  };
}
function Json({ data }: { data: unknown }) {
  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{
        __html: JSON.stringify(data).replaceAll("<", "\\u003c"),
      }}
    />
  );
}
const productLabel = (p: Product) =>
  p.name.includes(p.model) ? p.name : p.name + " (" + p.model + ")";
const quoteLink = (p = "") =>
  "/quote" + (p ? "?product=" + encodeURIComponent(p) : "");
function Cards({ items }: { items: Product[] }) {
  return (
    <div className="cards">
      {items.map((p) => (
        <article className="panel flex flex-col gap-3" key={p.slug}>
          <Image
            className="object-contain w-full h-52"
            width={380}
            height={250}
            alt={p.name}
            src={p.images[0]}
          />
          <b className="uppercase">
            {p.brand} · {p.model}
          </b>
          <h3>{p.name}</h3>
          <p>{p.summary}</p>
          <strong className="mt-auto">
            {p.price
              ? "₹" + p.price.toLocaleString("en-IN")
              : "Price on Request"}
          </strong>
          <div className="actions">
            <a href={"/products/" + p.slug}>View Details</a>
            <a className="btn" href={quoteLink(productLabel(p))}>
              Get Quote
            </a>
          </div>
        </article>
      ))}
    </div>
  );
}
const applications = [
  ["Garment manufacturing", "Assembly lines and garment seams", Factory],
  ["Textile production", "Joining and finishing fabrics", Layers],
  ["Tailoring & boutiques", "Alterations and custom garments", Scissors],
  [
    "Leather & heavy materials",
    "Bags, upholstery and thick seams",
    BriefcaseBusiness,
  ],
  ["Industrial packaging", "Closing woven sacks and bags", Package],
  ["Fashion production", "Samples and decorative stitching", Shirt],
] as const;
export default async function Page({ params, searchParams }: Props) {
  const {
    root,
    title,
    product: p,
    s,
    brands,
    categories,
    visible,
    slug,
    key,
    url,
  } = await route(params);
  const q = Object.fromEntries(
    Object.entries(await searchParams).map(([k, v]) => [
      k,
      Array.isArray(v) ? v[0] : v,
    ]),
  );
  const tel = "tel:" + s.phones[0].replaceAll(" ", ""),
    wa =
      "https://wa.me/" +
      s.whatsapp.replace(/\D/g, "") +
      "?text=" +
      encodeURIComponent(
        "Hello Somdat & Company, I am interested in " +
          (p ? productLabel(p) : "sewing machines") +
          ". Please share price and availability.",
      );
  const call = (
    <a className="btn dark" href={tel}>
      <Phone /> Call Now
    </a>
  );
  const cta = (
    <a className="btn" href={quoteLink(p ? productLabel(p) : "")}>
      <FileText /> Request a Quote
    </a>
  );
  const contact = (
    <div className="grid gap-4 content-start">
      <h3>Somdat & Company</h3>
      <p>{s.address}</p>
      <p>Near Ramesh Nagar Metro Station, Metro Pillar No. 366</p>
      {s.phones.map((n) => (
        <a key={n} href={"tel:" + n}>
          {n}
        </a>
      ))}
      {s.email && <a href={"mailto:" + s.email}>{s.email}</a>}
      {s.hours}
      <a href={s.map} className="inline-flex gap-2">
        <MapPin />
        Get Directions
      </a>
      {s.whatsapp && <a href={wa}>WhatsApp</a>}
      {s.social.map((x) => (
        <a key={x} href={x}>
          {new URL(x).hostname}
        </a>
      ))}
    </div>
  );
  const brandList = (
    <div className="actions">
      {brands.map((x) => (
        <a className="panel" key={x.slug} href={"/brands/" + x.slug}>
          {x.name}
        </a>
      ))}
    </div>
  );
  const about = (
    <div>
      <span className="tag">About Somdat & Company</span>
      <h2>Sewing machine dealer in Delhi</h2>
      <p>{s.about}</p>
      <p>
        With multiple decades in the sewing machine industry, we help you
        compare equipment for individual and bulk requirements.
      </p>
    </div>
  );
  const why = (
    <div className="panel">
      <h3>Why choose us</h3>
      {[
        "Industry-focused machine selection",
        "Industrial and domestic equipment",
        "Help matching machines to fabric",
        "Convenient West Delhi location",
        "Individual and bulk enquiries",
      ].map((x) => (
        <div className="flex gap-3 mt-4" key={x}>
          <Check color="#b86c00" />
          {x}
        </div>
      ))}
    </div>
  );
  let body;
  if (!root) {
    const [featured, faq] = await Promise.all([
      models.products
        .find({ ...visible, featured: true })
        .limit(6)
        .lean(),
      models.faqs.find({ published: true }).lean(),
    ]);
    body = (
      <>
        <section className="hero">
          <Image
            src="/machine.webp"
            fill
            fetchPriority="high"
            loading="eager"
            sizes="100vw"
            alt="Illustration of an industrial sewing machine stitching denim"
            className="object-cover"
          />
          <div className="wrap relative">
            <span className="tag">Industrial sewing solutions</span>
            <h1>
              {s.headline}
              <br />
              <em>{s.accent}</em>
            </h1>
            <p>{s.intro}</p>
            <div className="actions">
              <a className="btn" href="/products">
                Explore Products <ArrowRight />
              </a>
              <a className="btn outlineBtn" href="/quote">
                <FileText />
                Request a Quote
              </a>
            </div>
          </div>
        </section>
        <div className="strip">
          <div className="wrap">
            {(
              [
                ["Industry Experience", "Multiple decades", Cog],
                ["Selection Assistance", "Find the right machine", Headphones],
                ["Bulk Enquiries", "For businesses of all sizes", Boxes],
                ["Based in New Delhi", "Bali Nagar, West Delhi", MapPin],
              ] as const
            ).map(([a, b, Icon]) => (
              <div key={a}>
                <Icon />
                <div>
                  <strong>{a}</strong>
                  <span>{b}</span>
                </div>
              </div>
            ))}
          </div>
        </div>
        {!!categories.length && (
          <section className="wrap blockspace">
            <span className="tag">Our range</span>
            <h2>Browse by category</h2>
            <div className="cards">
              {categories.map((x) => (
                <a
                  className="panel flex justify-between"
                  key={x.slug}
                  href={"/products/category/" + x.slug}
                >
                  {x.name}
                  <ArrowRight />
                </a>
              ))}
            </div>
          </section>
        )}
        {!!featured.length && (
          <section className="wrap blockspace">
            <h2>Featured products</h2>
            <Cards items={featured} />
          </section>
        )}
        <section className="light">
          <div className="wrap blockspace">
            <span className="tag">Industries & applications</span>
            <div className="flex flex-wrap justify-between items-baseline">
              <h2>Find your sewing solution</h2>
              <a className="flex gap-2 font-bold mb-5" href="/products">
                View All Products <ArrowRight />
              </a>
            </div>
            <div className="cards">
              {applications.map(([a, b, Icon]) => (
                <a className="panel" key={a} href={quoteLink(a)}>
                  <Icon size={34} />
                  <h3 className="mt-5">{a}</h3>
                  <p>{b}</p>
                </a>
              ))}
            </div>
          </div>
        </section>
        <section className="wrap blockspace split">
          <div>
            {about}
            <a className="btn dark" href="/about">
              Learn More About Us <ArrowRight />
            </a>
          </div>
          {why}
        </section>
        {!!brands.length && (
          <section className="wrap blockspace">
            <h2>Brands</h2>
            {brandList}
          </section>
        )}
        {!!faq.length && (
          <section className="light">
            <div className="wrap blockspace">
              <h2>Frequently asked questions</h2>
              {faq.map((f) => (
                <details key={String(f._id)}>
                  <summary>{f.question}</summary>
                  <p>{f.answer}</p>
                </details>
              ))}
            </div>
          </section>
        )}
        <div className="wrap blockspace">
          <h2>Looking for the right sewing machine for your business?</h2>
          <div className="actions">
            {cta}
            {call}
          </div>
        </div>
      </>
    );
  } else if (p) {
    const category = categories.find((c) => c.slug === p.category)!,
      brand = brands.find((c) => c.slug === p.brand)!;
    const related = await models.products
      .find({ ...visible, category: p.category, slug: { $ne: p.slug } })
      .limit(3)
      .lean();
    body = (
      <>
        <Json
          data={{
            "@context": "https://schema.org",
            "@type": "Product",
            name: p.name,
            model: p.model,
            image: p.images,
            brand: { "@type": "Brand", name: brand.name },
            description: p.description,
            url,
          }}
        />
        <div className="split">
          <Gallery name={p.name} images={p.images} />
          <div>
            <b>
              {brand.name} · {p.model} · {category.name}
            </b>
            <p>{p.description || p.summary}</p>
            <h3>
              {p.price
                ? "₹" + p.price.toLocaleString("en-IN")
                : "Price on Request"}
            </h3>
            <p>{p.availability}</p>
            <div className="actions">
              {cta}
              {call}
              {s.whatsapp && <a href={wa}>WhatsApp</a>}
              {p.brochure && <a href={p.brochure}>Download brochure</a>}
            </div>
          </div>
        </div>
        {p.features && (
          <>
            <h2>Features</h2>
            <p>{p.features}</p>
          </>
        )}
        {p.applications && (
          <>
            <h2>Applications</h2>
            <p>{p.applications}</p>
          </>
        )}
        {!!p.specifications.length && (
          <>
            <h2>Specifications</h2>
            <table>
              <tbody>
                {p.specifications.map(([a, b], i) => (
                  <tr key={i}>
                    <th>{a}</th>
                    <td>{b}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        )}
        {!!related.length && (
          <>
            <h2>Related products</h2>
            <Cards items={related} />
          </>
        )}
      </>
    );
  } else if (root === "products" || (root === "brands" && slug)) {
    if (key) q.category = key;
    if (root === "brands") q.brand = slug;
    body = (
      <Suspense
        fallback={
          <div
            className="cards animate-pulse"
            role="status"
            aria-label="Loading products"
          >
            {[1, 2, 3].map((i) => (
              <div key={i} className="light h-72" />
            ))}
          </div>
        }
      >
        <Catalog data={{ s, visible, brands, categories }} q={q} cta={cta} />
      </Suspense>
    );
  } else if (root === "about")
    body = (
      <div className="split">
        {about}
        {why}
      </div>
    );
  else if (root === "brands")
    body = (
      <>
        {brandList}
        <p>
          Looking for a particular brand? Share the name and model to check
          availability.
        </p>
        {cta}
      </>
    );
  else if (root === "privacy")
    body = (
      <>
        <h3>How we use your information</h3>
        <p>
          Somdat & Company collects your contact details, city, business and
          machine requirements to respond, prepare quotations and follow up. We
          store enquiries and internal correspondence in our database. Hosting,
          database and email providers process data to provide these services.
          We do not sell enquiry information.
        </p>
        <p>
          We use short-lived security records for abuse prevention and an
          essential session cookie for administrator access. We retain enquiries
          for business follow-up and applicable recordkeeping obligations.
          Contact us to request access, correction, withdrawal of consent or
          deletion.
        </p>
        {contact}
      </>
    );
  else
    body = (
      <div className="split">
        {root === "contact" ? (
          contact
        ) : (
          <div>
            <h3>
              {root === "quote"
                ? "Tell us what you need"
                : "Looking for a replacement part?"}
            </h3>
            <p>
              {root === "quote"
                ? "Include your fabric, stitch and production requirements for a more precise quotation."
                : "Share your machine model, part number and quantity to check compatibility and availability."}
            </p>
            {call}
          </div>
        )}
        <Quote
          product={root === "spare-parts" ? "Spare parts" : q.product || ""}
        />
      </div>
    );
  return (
    <>
      <Json
        data={{
          "@context": "https://schema.org",
          "@type": "LocalBusiness",
          name: "Somdat & Company",
          address: s.address,
          telephone: s.phones,
          url: origin(),
        }}
      />
      {isPrototype() && (
        <div className="bg-amber-100 text-center px-3 py-2 text-sm">
          <strong>Prototype</strong> · Sample catalog only. Use test details for
          quotes. No emails are sent.
        </div>
      )}
      <div className="top">
        <div className="wrap">
          <span>
            <MapPin />
            Bali Nagar, New Delhi
          </span>
          <a href={tel}>
            <Phone />
            {s.phones[0]}
          </a>
          {s.hours && <span>{s.hours}</span>}
        </div>
      </div>
      <header>
        <div className="wrap">
          <a className="logo" href="/">
            {s.logo ? (
              <Image
                src={s.logo}
                width={185}
                height={54}
                alt="Somdat & Company"
              />
            ) : (
              <>
                <svg viewBox="0 0 58 46" width="54" aria-hidden>
                  <path
                    fill="currentColor"
                    d="M3 9Q3 5 8 5H45Q51 5 51 12V35H33V21Q33 17 29 17H17V23H3ZM1 37H54V43H1ZM53 10H57V23H53ZM10 1H23V4H10Z"
                  />
                  <path
                    stroke="#f59e0b"
                    strokeWidth="3"
                    d="M10 24V34M4 34H28"
                  />
                  <circle cx="42" cy="14" r="4" fill="white" />
                </svg>
                <div>
                  SOMDAT<span>& COMPANY</span>
                </div>
              </>
            )}
          </a>
          <Nav
            active={root}
            categories={categories.map(({ slug, name, published }) => ({
              slug,
              name,
              published,
            }))}
          />
          {cta}
        </div>
      </header>
      <main>
        {root ? (
          <div className="wrap blockspace">
            <Json
              data={{
                "@context": "https://schema.org",
                "@type": "BreadcrumbList",
                itemListElement: [
                  ["Home", origin()],
                  ...(slug ? [[titles[root], origin() + "/" + root]] : []),
                  [title, url],
                ].map(([name, item], i) => ({
                  "@type": "ListItem",
                  name,
                  item,
                  position: i + 1,
                })),
              }}
            />
            <div className="crumb">
              <a href="/">Home</a> /{" "}
              {slug && (
                <>
                  <a href={"/" + root}>{titles[root]}</a> /{" "}
                </>
              )}
              {title}
            </div>
            <h1>{title}</h1>
            {body}
          </div>
        ) : (
          body
        )}
      </main>
      <footer>
        <div className="wrap blockspace cards">
          <div>
            <h3>Somdat & Company</h3>
            <p>{s.about}</p>© {new Date().getFullYear()} Somdat & Company
          </div>
          <div className="grid gap-3 content-start">
            <h3>Quick links</h3>
            {Object.entries(titles).map(([k, v]) => (
              <a key={k} href={"/" + k}>
                {v}
              </a>
            ))}
            {categories.map((c) => (
              <a key={c.slug} href={"/products/category/" + c.slug}>
                {c.name}
              </a>
            ))}
          </div>
          {contact}
        </div>
      </footer>
      {s.whatsapp && (
        <a className="floating" aria-label="WhatsApp" href={wa}>
          <MessageCircle />
        </a>
      )}
      <div className="mobilebar">
        {call}
        {cta}
      </div>
    </>
  );
}

async function Catalog({
  data,
  q,
  cta,
}: {
  data: Awaited<ReturnType<typeof site>>;
  q: Record<string, string>;
  cta: React.ReactNode;
}) {
  const { s, visible, brands, categories } = data;
  const [{ items, total, page }, types] = await Promise.all([
    catalog({ s, visible, brands, categories }, q),
    models.products.distinct("type", visible),
  ]);
  return (
    <>
      <form className="filters" action="/products">
        <input
          name="q"
          aria-label="Search products"
          placeholder="Name, brand or model"
          defaultValue={q.q}
        />
        {Object.entries({
          category: categories,
          brand: brands,
          type: types.filter(Boolean).map((name) => ({ name, slug: name })),
        }).map(([k, list]) => (
          <select key={k} aria-label={k} name={k} defaultValue={q[k]}>
            <option value="">
              All {k === "category" ? "categories" : k + "s"}
            </option>
            {list.map((x) => (
              <option key={x.slug} value={x.slug}>
                {x.name}
              </option>
            ))}
          </select>
        ))}
        <select name="sort" aria-label="Sort" defaultValue={q.sort}>
          <option value="featured">Featured</option>
          <option value="newest">Newest</option>
          <option value="name">Name</option>
        </select>
        <button className="btn">Search</button>
        <a href="/products">Clear Filters</a>
      </form>
      {items.length ? (
        <Cards items={items} />
      ) : (
        <div className="panel">
          <h3>
            {total || Object.values(q).some(Boolean)
              ? "No matching products"
              : "Enquire about our machine range"}
          </h3>
          <p>
            Tell us your fabric, stitch type and quantity to check suitable
            models and availability.
          </p>
          {cta}
        </div>
      )}
      <div className="actions">
        {[page - 1, page + 1]
          .filter((n) => n > 0 && (n - 1) * 12 < total)
          .map((n) => (
            <a
              key={n}
              href={
                "/products?" + new URLSearchParams({ ...q, page: String(n) })
              }
            >
              Page {n}
            </a>
          ))}
      </div>
    </>
  );
}
