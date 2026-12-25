"use client";
import { useEffect, useState, type FormEvent } from "react";
import { defaults, statuses, type Section } from "@/lib/schema";
type Row = Record<
  string,
  string | number | boolean | null | string[] | string[][]
>;
type Group = Section | "overview";
const listing = { name: "", slug: "", published: false };
const template: Record<Section, Row> = {
  products: {
    name: "",
    slug: "",
    brand: "",
    category: "",
    model: "",
    type: "",
    summary: "",
    description: "",
    features: "",
    applications: "",
    specifications: [],
    images: [],
    brochure: "",
    price: null,
    availability: "",
    seoTitle: "",
    seoDescription: "",
    featured: false,
    published: false,
  },
  categories: listing,
  brands: listing,
  enquiries: { status: "New", notes: "" },
  settings: defaults,
  faqs: { question: "", answer: "", published: false },
};
const labels: Record<string, string> = {
  createdAt: "Submitted",
  type: "Machine type",
  slug: "URL slug",
  model: "Model number",
  price: "Price in INR (blank for Price on Request)",
  published: "Publish verified content",
  whatsapp: "Verified WhatsApp (+country code)",
  phones: "Phone numbers (one per line)",
  social: "Verified social links (one per line)",
  images: "Product images (first image is primary)",
  specifications: "Specifications (one per line, label: value)",
  seoTitle: "SEO title",
  seoDescription: "SEO description",
  map: "Directions URL",
  brochure: "PDF brochure",
};
const display = (k: string) => labels[k] || k[0].toUpperCase() + k.slice(1);
async function api(path: string, body?: unknown) {
  const res = await fetch("/api/" + path, {
    cache: "no-store",
    ...(body
      ? {
          method: "POST",
          body: body instanceof FormData ? body : JSON.stringify(body),
        }
      : {}),
  });
  const data = await res.json();
  if (!res.ok) throw Error(data.error);
  return data;
}
function Editor({
  group,
  row,
  done,
  cancel,
}: {
  group: Section;
  row: Row;
  done: () => void;
  cancel: () => void;
}) {
  const [images, setImages] = useState((row.images || []) as string[]);
  const [files, setFiles] = useState<Record<string, string>>({
    logo: String(row.logo || ""),
    brochure: String(row.brochure || ""),
  });
  const [busy, wait] = useState(false),
    [error, fail] = useState("");
  const [options, setOptions] = useState<Record<string, Row[]>>({});
  useEffect(() => {
    if (group === "products")
      Promise.all([api("brands"), api("categories")])
        .then(([b, c]) => setOptions({ brand: b.items, category: c.items }))
        .catch((e) => fail(e.message));
  }, [group]);
  async function upload(k: string, list: FileList) {
    wait(true);
    fail("");
    try {
      for (const f of Array.from(list)) {
        const form = new FormData();
        form.set("file", f);
        const { url } = await api("upload", form);
        if (k === "images") setImages((old) => [...old, url]);
        else setFiles((old) => ({ ...old, [k]: url }));
      }
    } catch (e) {
      fail(String(e));
    } finally {
      wait(false);
    }
  }
  async function save(e: FormEvent<HTMLFormElement>) {
    e.preventDefault();
    wait(true);
    fail("");
    const form = new FormData(e.currentTarget),
      data: Row = {};
    for (const [k, v] of Object.entries(template[group])) {
      const raw = String(form.get(k) ?? "").trim();
      data[k] =
        k === "images"
          ? images
          : Object.hasOwn(files, k)
            ? files[k]
            : typeof v === "boolean"
              ? form.has(k)
              : k === "price"
                ? raw
                  ? Number(raw)
                  : null
                : Array.isArray(v)
                  ? raw
                      .split("\n")
                      .filter(Boolean)
                      .map((x) => x.trim())
                  : raw;
      if (k === "specifications")
        data[k] = (data[k] as string[]).map((x) =>
          x.split(/:(.*)/s, 2).map((s) => s.trim()),
        );
    }
    try {
      await api(group, { id: row._id, data });
      done();
    } catch (e) {
      fail(String(e));
    } finally {
      wait(false);
    }
  }
  return (
    <form onSubmit={save} className="panel grid gap-4 sm:grid-cols-2">
      {group === "enquiries" && (
        <dl className="sm:col-span-2">
          {Object.entries(row)
            .filter(([k]) => !["_id", "id", "notes", "status"].includes(k))
            .map(([k, v]) => (
              <div key={k}>
                <b>{display(k)}</b> {String(v)}
              </div>
            ))}
        </dl>
      )}
      {Object.entries(template[group]).map(([k, v]) => {
        const val = row[k] ?? v;
        const list =
          k === "status"
            ? statuses.map((name) => ({ name, slug: name }))
            : ["brand", "category"].includes(k)
              ? options[k] || []
              : null;
        if (["images", "logo", "brochure"].includes(k))
          return (
            <div key={k} className="sm:col-span-2">
              <label>
                {display(k)}
                <input
                  type="file"
                  disabled={busy}
                  multiple={k === "images"}
                  accept={
                    k === "brochure"
                      ? "application/pdf"
                      : "image/jpeg,image/png,image/webp"
                  }
                  onChange={(e) => e.target.files && upload(k, e.target.files)}
                />
              </label>
              {(k === "images" ? images : [files[k]])
                .filter(Boolean)
                .map((url, i) => (
                  <div key={url} className="flex gap-4 items-center">
                    <a href={url} target="_blank" rel="noreferrer">
                      View {i + 1}
                    </a>
                    {i > 0 && (
                      <button
                        type="button"
                        onClick={() =>
                          setImages(
                            images.toSpliced(i, 1).toSpliced(i - 1, 0, url),
                          )
                        }
                      >
                        Move up
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() =>
                        k === "images"
                          ? setImages(images.filter((x) => x !== url))
                          : setFiles({ ...files, [k]: "" })
                      }
                    >
                      Remove
                    </button>
                  </div>
                ))}
            </div>
          );
        return (
          <label key={k}>
            {typeof v === "boolean" ? (
              <>
                <input name={k} type="checkbox" defaultChecked={Boolean(val)} />{" "}
                {display(k)}
              </>
            ) : (
              <>
                {display(k)}
                {list ? (
                  <select
                    name={k}
                    key={list.length}
                    defaultValue={String(val)}
                    required
                  >
                    {k !== "status" && <option value="">Choose…</option>}
                    {list.map((x) => (
                      <option key={String(x.slug)} value={String(x.slug)}>
                        {String(x.name)}
                      </option>
                    ))}
                  </select>
                ) : Array.isArray(val) ||
                  [
                    "description",
                    "features",
                    "applications",
                    "answer",
                    "summary",
                    "notes",
                    "about",
                    "intro",
                  ].includes(k) ? (
                  <textarea
                    name={k}
                    defaultValue={
                      Array.isArray(val)
                        ? val
                            .map((x) => (Array.isArray(x) ? x.join(": ") : x))
                            .join("\n")
                        : String(val)
                    }
                  />
                ) : (
                  <input
                    name={k}
                    type={k === "price" ? "number" : "text"}
                    step="any"
                    defaultValue={String(val ?? "")}
                  />
                )}
              </>
            )}
          </label>
        );
      })}
      <div className="actions sm:col-span-2">
        <button disabled={busy} className="btn">
          {busy ? "Working…" : "Save"}
        </button>
        <button type="button" onClick={cancel}>
          Cancel
        </button>
        <small role="alert">{error}</small>
      </div>
    </form>
  );
}
export default function Dashboard() {
  const [auth, setAuth] = useState<boolean | null>(null),
    [error, fail] = useState(""),
    [group, setGroup] = useState<Group>("overview"),
    [rows, setRows] = useState<Row[]>([]),
    [stats, setStats] = useState<Record<string, number>>({}),
    [edit, setEdit] = useState<Row | null>(null),
    [query, setQuery] = useState("");
  async function load(g: Group, q = "") {
    try {
      const data = await api(
        (g === "products" ? "admin-products" : g) + "?" + q,
      );
      fail("");
      setRows(data.items);
      setStats(data.stats || {});
      setAuth(true);
      setGroup(g);
      setQuery(q);
      setEdit(g === "settings" ? data.items[0] || defaults : null);
    } catch (e) {
      if (String(e).includes("Sign in required")) setAuth(false);
      else fail(String(e));
    }
  }
  useEffect(() => {
    let active = true;
    api("overview")
      .then((data) => {
        if (active) {
          setAuth(true);
          setRows(data.items);
          setStats(data.stats);
        }
      })
      .catch((e) => {
        if (active) {
          setAuth(false);
          if (!e.message.includes("Sign in required")) fail(e.message);
        }
      });
    return () => {
      active = false;
    };
  }, []);
  if (!auth)
    return (
      <main className="light min-h-screen p-6 grid place-items-center">
        {auth === null ? (
          <p>{error || "Loading…"}</p>
        ) : (
          <form
            className="panel grid gap-5 max-w-md w-full"
            onSubmit={async (e) => {
              e.preventDefault();
              try {
                await api(
                  "login",
                  Object.fromEntries(new FormData(e.currentTarget)),
                );
                await load("overview");
              } catch (e) {
                fail(String(e));
              }
            }}
          >
            <b>Somdat & Company</b>
            <h2>Admin sign in</h2>
            <label>
              Email
              <input
                name="email"
                type="email"
                autoComplete="username"
                required
              />
            </label>
            <label>
              Password
              <input
                name="password"
                type="password"
                autoComplete="current-password"
                required
              />
            </label>
            <small role="alert">{error}</small>
            <button className="btn">Sign in</button>
          </form>
        )}
      </main>
    );
  const enquiry = group === "overview" || group === "enquiries";
  const columns = enquiry
    ? [
        "name",
        "company",
        "mobile",
        "product",
        "quantity",
        "message",
        "createdAt",
        "status",
        "notes",
      ]
    : group === "faqs"
      ? ["question", "published"]
      : group === "settings"
        ? ["headline"]
        : ["name", "slug", "published"];
  return (
    <main className="admin">
      <aside>
        <h3 className="mb-6">Somdat & Co.</h3>
        {(["overview", ...Object.keys(template)] as Group[]).map((g) => (
          <button
            key={g}
            className={group === g ? "current" : ""}
            onClick={() => load(g)}
          >
            {g}
          </button>
        ))}
        <button
          onClick={async () => {
            await api("logout", {});
            location.reload();
          }}
        >
          Sign out
        </button>
      </aside>
      <section>
        <h1>{display(group)}</h1>
        <small role="alert">{error}</small>
        {group === "overview" && (
          <>
            <div className="flex gap-4 flex-wrap mb-8">
              {Object.entries(stats).map(([k, n]) => (
                <div key={k} className="panel grow">
                  {k}
                  <h2>{n}</h2>
                </div>
              ))}
            </div>
            <h3>Recent enquiries</h3>
          </>
        )}
        {edit ? (
          <Editor
            key={group + String(edit._id)}
            group={group === "overview" ? "enquiries" : group}
            row={edit}
            cancel={() => setEdit(null)}
            done={() => load(group, query)}
          />
        ) : (
          <>
            {group === "enquiries" && (
              <form
                className="filters"
                onSubmit={(e) => {
                  e.preventDefault();
                  load(
                    group,
                    new URLSearchParams(
                      new FormData(e.currentTarget) as unknown as Record<
                        string,
                        string
                      >,
                    ).toString(),
                  );
                }}
              >
                <input
                  name="search"
                  aria-label="Search"
                  placeholder="Name, phone or product"
                />
                <select name="status" aria-label="Status">
                  <option value="">All statuses</option>
                  {statuses.map((x) => (
                    <option key={x}>{x}</option>
                  ))}
                </select>
                <button className="btn">Filter</button>
                <a href={"/api/enquiries?csv=1&" + query}>Export CSV</a>
              </form>
            )}
            {!enquiry && group !== "settings" && (
              <button className="btn" onClick={() => setEdit(template[group])}>
                Add new
              </button>
            )}
            <div className="panel overflow-auto mt-5">
              <table>
                <thead>
                  <tr>
                    <th>Actions</th>
                    {columns.map((k) => (
                      <th key={k}>
                        {k === "published" ? "Visibility" : display(k)}
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {rows.map((row) => (
                    <tr key={String(row._id)}>
                      <td>
                        <button
                          className="font-bold"
                          onClick={() => setEdit(row)}
                        >
                          {enquiry ? "Review" : "Edit"}
                        </button>
                        {!enquiry && group !== "settings" && (
                          <button
                            className="block text-red-800"
                            onClick={async () => {
                              if (confirm("Delete this record?"))
                                try {
                                  await api(group, {
                                    id: row._id,
                                    remove: true,
                                  });
                                  load(group);
                                } catch (e) {
                                  fail(String(e));
                                }
                            }}
                          >
                            Delete
                          </button>
                        )}
                      </td>
                      {columns.map((k) => (
                        <td key={k}>
                          {k === "published"
                            ? row[k]
                              ? "Published"
                              : "Draft"
                            : k === "createdAt"
                              ? new Date(String(row[k])).toLocaleString(
                                  "en-IN",
                                  { timeZone: "Asia/Kolkata" },
                                )
                              : String(row[k] ?? "")}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              {!rows.length && <p>No records found.</p>}
            </div>
          </>
        )}
      </section>
    </main>
  );
}
