"use client";
import { useState, useRef } from "react";
import { ArrowRight } from "lucide-react";

import { useForm } from "react-hook-form";
import { zodResolver } from "@hookform/resolvers/zod";
import { z } from "zod";
import { quote } from "@/lib/schema";
export function Quote({ product }: { product: string }) {
  const [result, set] = useState(""),
    [error, fail] = useState("");
  const {
    register,
    handleSubmit,
    formState: { errors, isSubmitting },
  } = useForm<z.infer<typeof quote>>({
    resolver: zodResolver(quote),
    defaultValues: { product, mobile: "+91 ", quantity: 1, website: "" },
  });
  const id = useRef("");
  if (result)
    return (
      <section className="panel" role="status">
        <h2>Enquiry received</h2>Your reference is <b>{result}</b>.
      </section>
    );
  return (
    <form
      className="panel grid gap-4 sm:grid-cols-2"
      onSubmit={handleSubmit(async (values) => {
        fail("");
        try {
          const r = await fetch("/api/quote", {
            method: "POST",
            body: JSON.stringify(values),
            headers: { "Content-Type": "application/json" },
          });
          const data = await r.json();
          if (!r.ok) fail(data.error);
          else set(data.reference);
        } catch {
          fail("Unable to confirm submission. Try again or call us.");
        }
      })}
    >
      <input
        type="hidden"
        {...register("id", {
          setValueAs: () => (id.current ||= crypto.randomUUID()),
        })}
      />
      <input hidden tabIndex={-1} autoComplete="off" {...register("website")} />
      {(
        [
          "name",
          "company",
          "mobile",
          "email",
          "city",
          "quantity",
          "product",
          "preferred",
          "message",
        ] as const
      ).map((key, i) => (
        <label key={key} className={i === 8 ? "sm:col-span-2" : ""}>
          {
            [
              "Full name",
              "Company (optional)",
              "Mobile with country code",
              "Email (optional)",
              "City",
              "Quantity",
              "Machine or category",
              "Preferred contact",
              "Your requirements",
            ][i]
          }
          {key === "message" ? (
            <textarea {...register(key)} />
          ) : key === "preferred" ? (
            <select {...register(key)}>
              <option>Phone</option>
              <option>Email</option>
            </select>
          ) : (
            <input
              defaultValue={key === "product" ? product : undefined}
              type={
                key === "quantity"
                  ? "number"
                  : key === "mobile"
                    ? "tel"
                    : key === "email"
                      ? "email"
                      : "text"
              }
              {...register(key, { valueAsNumber: key === "quantity" })}
            />
          )}
          {errors[key] && <small>{errors[key]?.message}</small>}
        </label>
      ))}
      <label className="sm:col-span-2">
        <input type="checkbox" {...register("consent")} /> I agree to be
        contacted about this enquiry under the{" "}
        <a href="/privacy" className="underline">
          Privacy Policy
        </a>
        .
      </label>
      {(error || Object.keys(errors).length > 0) && (
        <small className="sm:col-span-2" role="alert">
          {error || "Check the required fields and consent."}
        </small>
      )}
      <button className="btn" disabled={isSubmitting}>
        {isSubmitting ? "Sending…" : "Send Enquiry"} <ArrowRight />
      </button>
    </form>
  );
}
