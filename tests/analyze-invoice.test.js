import assert from "node:assert/strict";
import test from "node:test";
import analyzeInvoice from "../api/analyze-invoice.js";

function createResponse() {
  return {
    headers: {},
    setHeader(name, value) {
      this.headers[name] = value;
    },
    end(body) {
      this.body = JSON.parse(body);
    },
  };
}

test("sends the invoice to the LLM and checks returned arithmetic in the API", async () => {
  const originalKey = process.env.OPENAI_API_KEY;
  const originalFetch = globalThis.fetch;
  const invoice = {
    isInvoice: true,
    supplier: "Örnek Ltd.",
    customer: "Müşteri A.Ş.",
    invoiceNumber: "F-100",
    invoiceDate: "2026-01-01",
    dueDate: null,
    currency: "TRY",
    subtotal: 100,
    tax: 20,
    shipping: 0,
    discount: 0,
    total: 130,
    lineItems: [{ description: "Hizmet", quantity: 1, unitPrice: 100, lineTotal: 100 }],
    observations: [],
  };
  let upstreamRequest;

  process.env.OPENAI_API_KEY = "test-key";
  globalThis.fetch = async (url, options) => {
    upstreamRequest = { url, headers: options.headers, body: JSON.parse(options.body) };
    return new Response(JSON.stringify({ output_text: JSON.stringify(invoice) }), {
      status: 200,
      headers: { "Content-Type": "application/json" },
    });
  };

  try {
    const req = {
      method: "POST",
      headers: {},
      socket: { remoteAddress: "invoice-api-test" },
      body: {
        filename: "fatura.pdf",
        mimeType: "application/pdf",
        fileData: Buffer.from("%PDF-1.4\n%%EOF").toString("base64"),
      },
    };
    const res = createResponse();
    await analyzeInvoice(req, res);

    assert.equal(res.statusCode, 200);
    assert.equal(res.body.checks.at(-1).status, "issue");
    assert.equal(res.body.checks.at(-1).calculated, 120);
    assert.equal(upstreamRequest.url, "https://api.openai.com/v1/responses");
    assert.equal(upstreamRequest.headers.Authorization, "Bearer test-key");
    assert.equal(upstreamRequest.body.store, false);
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalKey;
  }
});

test("distinguishes invalid API keys from project or model access denials", async () => {
  const originalKey = process.env.OPENAI_API_KEY;
  const originalFetch = globalThis.fetch;
  process.env.OPENAI_API_KEY = "test-key";

  try {
    for (const [status, expected] of [
      [401, "OpenAI 401"],
      [403, "OpenAI 403"],
    ]) {
      globalThis.fetch = async () => new Response("{}", { status });
      const req = {
        method: "POST",
        headers: {},
        socket: { remoteAddress: `auth-status-${status}` },
        body: {
          filename: "fatura.pdf",
          mimeType: "application/pdf",
          fileData: Buffer.from("%PDF-1.4\n%%EOF").toString("base64"),
        },
      };
      const res = createResponse();
      await analyzeInvoice(req, res);
      assert.equal(res.statusCode, 502);
      assert.match(res.body.error, new RegExp(expected));
    }
  } finally {
    globalThis.fetch = originalFetch;
    if (originalKey === undefined) delete process.env.OPENAI_API_KEY;
    else process.env.OPENAI_API_KEY = originalKey;
  }
});
