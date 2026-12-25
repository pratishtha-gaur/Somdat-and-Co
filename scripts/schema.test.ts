import test from "node:test";
import assert from "node:assert/strict";
import { quote, schemas, defaults } from "../lib/schema";
import { search, hash } from "../lib/db";
const valid = {
  name: "Test Buyer",
  company: "",
  email: "",
  mobile: "+91 90000 00000",
  city: "Delhi",
  product: "Lockstitch",
  quantity: 2,
  message: "Sample enquiry",
  preferred: "Phone",
  consent: true,
  website: "",
  id: crypto.randomUUID(),
};
test("quote requires consent, phone, integer quantity and clean input", () => {
  assert.ok(quote.safeParse(valid).success);
  for (const bad of [
    { consent: false },
    { mobile: "123" },
    { quantity: 1.2 },
    { website: "bot" },
    { name: { $gt: "" } },
    { notes: "private" },
    { preferred: "Email" },
  ])
    assert.equal(quote.safeParse({ ...valid, ...bad }).success, false);
});
test("settings only accept secure links", () => {
  assert.ok(schemas.settings.safeParse(defaults).success);
  assert.equal(
    schemas.settings.safeParse({ ...defaults, map: "javascript:alert(1)" })
      .success,
    false,
  );
});
test("catalog searches treat regex syntax literally", () => {
  assert.equal(search(".*", ["name"]).$or[0].name.test("anything"), false);
});
test("each password hash has an independent salt", async () => {
  const a = await hash("example");
  assert.notEqual(a, await hash("example"));
  assert.equal(a, await hash("example", a.split(":")[0]));
});
