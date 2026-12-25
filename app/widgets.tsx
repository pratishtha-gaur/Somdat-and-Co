"use client";
import { useState, useRef } from "react";
import { Menu, X, ZoomIn, ChevronDown } from "lucide-react";
import Image from "next/image";
import dynamic from "next/dynamic";
import type { Listing } from "@/lib/schema";
export const Quote = dynamic(() => import("./quote").then((m) => m.Quote), {
  loading: () => (
    <div className="panel animate-pulse h-96" role="status">
      Loading enquiry form…
    </div>
  ),
});
export function Nav({
  active,
  categories,
}: {
  active: string;
  categories: Listing[];
}) {
  const [open, set] = useState(false);
  return (
    <>
      <button
        className="menu"
        aria-label="Navigation"
        aria-expanded={open}
        onClick={() => set(!open)}
      >
        {open ? <X /> : <Menu />}
      </button>
      <nav className={open ? "open" : ""}>
        {[
          "Home",
          "About Us",
          "Products",
          "Brands",
          "Spare Parts",
          "Contact Us",
        ].map((n, i) => {
          const path = [
            "",
            "about",
            "products",
            "brands",
            "spare-parts",
            "contact",
          ][i];
          return (
            <div key={n}>
              <a className={active === path ? "active" : ""} href={"/" + path}>
                {n}
                {i === 2 && <ChevronDown size={15} />}
              </a>
              {i === 2 && (
                <aside>
                  <a href="/products">All products</a>
                  {categories.map((c) => (
                    <a key={c.slug} href={"/products/category/" + c.slug}>
                      {c.name}
                    </a>
                  ))}
                  <a href="/contact">Machine selection help</a>
                </aside>
              )}
            </div>
          );
        })}
      </nav>
    </>
  );
}
export function Gallery({ images, name }: { images: string[]; name: string }) {
  const [i, set] = useState(0),
    ref = useRef<HTMLDialogElement>(null);
  return (
    <div>
      <button
        className="relative block w-full"
        aria-label="Zoom image"
        onClick={() => ref.current?.showModal()}
      >
        <Image
          width={720}
          height={620}
          className="object-contain w-full h-96"
          alt={name}
          src={images[i]}
        />
        <ZoomIn className="absolute right-2 bottom-2" />
      </button>
      {images.map((url, j) => (
        <button key={j} onClick={() => set(j)}>
          <Image
            width={80}
            height={80}
            src={url}
            alt={name + " view " + (j + 1)}
          />
        </button>
      ))}
      <dialog className="m-auto" ref={ref}>
        <button aria-label="Close" onClick={() => ref.current?.close()}>
          <X />
        </button>
        <Image
          src={images[i]}
          width={1400}
          height={1200}
          className="max-h-[85vh] object-contain"
          alt={name}
        />
      </dialog>
    </div>
  );
}
