import assert from "node:assert/strict";
import test from "node:test";
import { checkInvoiceMath } from "../src/invoice-checks.js";

test("checks line items, subtotal, and invoice total", () => {
  const checks = checkInvoiceMath({
    lineItems: [
      { description: "Ürün A", quantity: 2, unitPrice: 10, lineTotal: 20 },
      { description: "Ürün B", quantity: 1, unitPrice: 15, lineTotal: 15 },
    ],
    subtotal: 35,
    tax: 7,
    shipping: 3,
    discount: 5,
    total: 40,
  });

  assert.equal(checks.length, 4);
  assert.ok(checks.every((check) => check.status === "pass"));
});

test("reports mismatched arithmetic with the difference", () => {
  const checks = checkInvoiceMath({
    lineItems: [{ description: "Ürün", quantity: 3, unitPrice: 10, lineTotal: 25 }],
    subtotal: 25,
    tax: 5,
    shipping: 0,
    discount: 0,
    total: 35,
  });

  assert.equal(checks[0].status, "issue");
  assert.equal(checks[0].difference, -5);
  assert.equal(checks.at(-1).status, "issue");
  assert.equal(checks.at(-1).difference, 5);
});

test("marks the total as unverifiable when invoice components are missing", () => {
  const checks = checkInvoiceMath({ lineItems: [], subtotal: 100, tax: null, shipping: 0, discount: 0, total: 120 });
  assert.equal(checks.length, 1);
  assert.equal(checks[0].status, "unavailable");
  assert.equal(checks[0].reported, 120);
});

test("marks incomplete line data as unverifiable instead of passing the invoice", () => {
  const checks = checkInvoiceMath({
    lineItems: [
      { description: "Ürün A", quantity: 1, unitPrice: 10, lineTotal: 10 },
      { description: "Ürün B", quantity: null, unitPrice: 12, lineTotal: 12 },
    ],
    subtotal: 22,
    tax: 0,
    shipping: 0,
    discount: 0,
    total: 22,
  });

  assert.equal(checks[1].status, "unavailable");
  assert.equal(checks[2].status, "unavailable");
  assert.equal(checks.at(-1).status, "pass");
});
