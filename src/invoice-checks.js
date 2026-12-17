function roundMoney(value) {
  return Math.round((value + Number.EPSILON) * 100) / 100;
}

function compare(label, calculated, reported) {
  if (!Number.isFinite(calculated) || !Number.isFinite(reported)) {
    return {
      label,
      status: "unavailable",
      calculated: null,
      reported: Number.isFinite(reported) ? roundMoney(reported) : null,
      difference: null,
    };
  }

  const expected = roundMoney(calculated);
  const actual = roundMoney(reported);
  const difference = roundMoney(actual - expected);
  return {
    label,
    status: Math.abs(difference) <= 0.02 ? "pass" : "issue",
    calculated: expected,
    reported: actual,
    difference,
  };
}

export function checkInvoiceMath(invoice) {
  const checks = [];
  const items = invoice.lineItems || [];

  if (items.length > 0) {
    const itemChecks = items
      .map((item) => Number.isFinite(item.quantity) && Number.isFinite(item.unitPrice) && Number.isFinite(item.lineTotal)
        ? compare(`Satır tutarı: ${item.description}`, item.quantity * item.unitPrice, item.lineTotal)
        : compare(`Satır tutarı: ${item.description}`, null, item.lineTotal));

    checks.push(...itemChecks);

    checks.push(itemChecks.every((check) => check.status !== "unavailable")
      ? compare(
        "Ara toplam ve kalemler",
        items.reduce((sum, item) => sum + item.lineTotal, 0),
        invoice.subtotal,
      )
      : compare("Ara toplam ve kalemler", null, invoice.subtotal));
  }

  const adjustments = [invoice.tax, invoice.shipping, invoice.discount];
  if (Number.isFinite(invoice.subtotal) && Number.isFinite(invoice.total)) {
    checks.push(adjustments.every(Number.isFinite)
      ? compare(
        "Genel toplam",
        invoice.subtotal + invoice.tax + invoice.shipping - invoice.discount,
        invoice.total,
      )
      : compare("Genel toplam", null, invoice.total));
  }

  return checks;
}
