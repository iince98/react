import { useRef, useState } from "react";
import {
  AlertCircle,
  Check,
  CheckCircle2,
  FileCheck2,
  FileText,
  LoaderCircle,
  RefreshCw,
  ShieldCheck,
  Upload,
  X,
} from "lucide-react";

const MAX_FILE_SIZE = Math.floor(2.8 * 1024 * 1024);
const allowedTypes = new Map([
  ["application/pdf", ".pdf"],
  ["image/jpeg", ".jpg"],
  ["image/png", ".png"],
  ["image/webp", ".webp"],
]);

function getMimeType(file) {
  if (allowedTypes.has(file.type)) return file.type;
  const extension = file.name.toLowerCase().match(/\.[^.]+$/)?.[0];
  if (extension === ".jpeg") return "image/jpeg";
  return [...allowedTypes.entries()].find(([, allowedExtension]) => allowedExtension === extension)?.[0] || "";
}

function formatCurrency(value, currency) {
  if (!Number.isFinite(value)) return "Belirtilmemiş";
  const safeCurrency = /^[A-Z]{3}$/.test(currency || "") ? currency : "TRY";
  try {
    return new Intl.NumberFormat("tr-TR", {
      style: "currency",
      currency: safeCurrency,
      minimumFractionDigits: 2,
    }).format(value);
  } catch {
    return `${value.toLocaleString("tr-TR", { minimumFractionDigits: 2 })} ${safeCurrency}`;
  }
}

function formatFileSize(size) {
  return `${(size / (1024 * 1024)).toFixed(2)} MB`;
}

function InvoiceReader() {
  const inputRef = useRef(null);
  const [file, setFile] = useState(null);
  const [consent, setConsent] = useState(false);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [result, setResult] = useState(null);
  const [dragging, setDragging] = useState(false);

  function selectFile(nextFile) {
    if (!nextFile) return;
    setError("");
    setResult(null);
    setConsent(false);

    if (!getMimeType(nextFile)) {
      setFile(null);
      setError("PDF, JPG, PNG veya WEBP dosyası seçin.");
      return;
    }
    if (nextFile.size > MAX_FILE_SIZE) {
      setFile(null);
      setError("Dosya boyutu 2,8 MB sınırını aşmamalı.");
      return;
    }
    if (nextFile.size === 0) {
      setFile(null);
      setError("Seçilen dosya boş görünüyor.");
      return;
    }
    setFile(nextFile);
  }

  async function analyzeInvoice(event) {
    event.preventDefault();
    if (!file || !consent || loading) return;

    setLoading(true);
    setError("");
    setResult(null);
    try {
      const fileData = await new Promise((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(reader.result);
        reader.onerror = () => reject(new Error("Dosya okunamadı. Lütfen yeniden seçin."));
        reader.readAsDataURL(file);
      });

      const response = await fetch("/api/analyze-invoice", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          filename: file.name,
          mimeType: getMimeType(file),
          fileData,
        }),
      });
      const payload = await response.json();
      if (!response.ok) throw new Error(payload.error || "Fatura incelenemedi.");
      setResult(payload);
    } catch (requestError) {
      setError(requestError.message || "Fatura incelenirken beklenmeyen bir hata oluştu.");
    } finally {
      setLoading(false);
    }
  }

  function reset() {
    setFile(null);
    setConsent(false);
    setError("");
    setResult(null);
    if (inputRef.current) inputRef.current.value = "";
  }

  const invoice = result?.invoice;
  const issues = result?.checks.filter((check) => check.status === "issue") || [];
  const hasChecks = result?.checks.length > 0;
  const checksPassed = hasChecks && result.checks.every((check) => check.status === "pass");

  return (
    <div className="invoice-reader">
      <section className="panel invoice-upload-panel">
        <div className="panel-heading">
          <div>
            <h2>Fatura dosyası</h2>
            <p>PDF veya fatura görselini yükleyerek alanları ve hesaplamaları kontrol et.</p>
          </div>
          <span className="invoice-heading-icon"><FileCheck2 size={19} /></span>
        </div>

        <input
          ref={inputRef}
          className="visually-hidden"
          type="file"
          accept=".pdf,.jpg,.jpeg,.png,.webp,application/pdf,image/jpeg,image/png,image/webp"
          onChange={(event) => {
            selectFile(event.target.files?.[0]);
            event.target.value = "";
          }}
          aria-label="Fatura dosyası seç"
        />

        {!file ? (
          <button
            type="button"
            className={`invoice-dropzone ${dragging ? "dragging" : ""}`}
            onClick={() => inputRef.current?.click()}
            onDragOver={(event) => { event.preventDefault(); setDragging(true); }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault();
              setDragging(false);
              selectFile(event.dataTransfer.files?.[0]);
            }}
          >
            <span className="dropzone-icon"><Upload size={20} /></span>
            <strong>Dosyanı buraya sürükle veya seç</strong>
            <span>PDF, JPG, PNG veya WEBP · En fazla 2,8 MB</span>
          </button>
        ) : (
          <div className="selected-invoice">
            <span className="selected-file-icon"><FileText size={20} /></span>
            <span className="selected-file-info"><strong>{file.name}</strong><small>{formatFileSize(file.size)}</small></span>
            <button type="button" className="icon-button" onClick={reset} aria-label="Dosyayı kaldır"><X size={18} /></button>
          </div>
        )}

        <div className="invoice-privacy">
          <ShieldCheck size={17} />
          <p>Fatura içeriği inceleme için OpenAI API'ye gönderilir. Uygulama dosyayı saklamaz; hassas belgeleri yüklemeden önce kurumunuzun veri ve gizlilik politikalarını kontrol edin.</p>
        </div>

        <form className="invoice-submit-form" onSubmit={analyzeInvoice}>
          <label className="consent-label">
            <input type="checkbox" checked={consent} onChange={(event) => setConsent(event.target.checked)} />
            <span>Bu belgenin yapay zekâ tarafından incelenmek üzere gönderilmesini onaylıyorum.</span>
          </label>
          <button className="analyze-button" type="submit" disabled={!file || !consent || loading}>
            {loading ? <><LoaderCircle className="spin" size={16} /> Fatura inceleniyor...</> : <><FileCheck2 size={16} /> Faturayı incele</>}
          </button>
        </form>

        {error && <div className="invoice-alert error-alert" role="alert"><AlertCircle size={17} /><span>{error}</span></div>}
      </section>

      {result && invoice && (
        <section className="panel invoice-result-panel" aria-live="polite">
          <div className="panel-heading invoice-result-heading">
            <div>
              <span className="eyebrow">LLM İLE BELGE OKUMA · ARİTMETİK UYGULAMADA HESAPLANDI</span>
              <h2>İnceleme sonucu</h2>
            </div>
            <button className="export-button" onClick={reset}><RefreshCw size={14} /> Yeni fatura</button>
          </div>

          <div className={`invoice-verdict ${issues.length ? "verdict-warning" : checksPassed ? "verdict-pass" : "verdict-neutral"}`}>
            {issues.length ? <AlertCircle size={19} /> : checksPassed ? <CheckCircle2 size={19} /> : <FileText size={19} />}
            <div>
              <strong>{issues.length ? `${issues.length} hesaplama farkı bulundu` : checksPassed ? "Hesaplama kontrolleri geçti" : "Bazı hesaplamalar doğrulanamadı"}</strong>
              <span>Sonuçları resmi muhasebe veya vergi danışmanlığı yerine kullanmayın; asıl belgeyle karşılaştırın.</span>
            </div>
          </div>

          <div className="invoice-fields-grid">
            <div><span>Satıcı</span><strong>{invoice.supplier || "Belirtilmemiş"}</strong></div>
            <div><span>Alıcı</span><strong>{invoice.customer || "Belirtilmemiş"}</strong></div>
            <div><span>Fatura no</span><strong>{invoice.invoiceNumber || "Belirtilmemiş"}</strong></div>
            <div><span>Fatura tarihi</span><strong>{invoice.invoiceDate || "Belirtilmemiş"}</strong></div>
            <div><span>Vade tarihi</span><strong>{invoice.dueDate || "Belirtilmemiş"}</strong></div>
            <div><span>Para birimi</span><strong>{invoice.currency || "Belirtilmemiş"}</strong></div>
          </div>

          <div className="invoice-amounts">
            <div><span>Ara toplam</span><strong>{formatCurrency(invoice.subtotal, invoice.currency)}</strong></div>
            <div><span>Vergi</span><strong>{formatCurrency(invoice.tax, invoice.currency)}</strong></div>
            <div><span>Kargo</span><strong>{formatCurrency(invoice.shipping, invoice.currency)}</strong></div>
            <div><span>İndirim</span><strong>{formatCurrency(invoice.discount, invoice.currency)}</strong></div>
            <div className="invoice-total"><span>Fatura toplamı</span><strong>{formatCurrency(invoice.total, invoice.currency)}</strong></div>
          </div>

          {invoice.lineItems.length > 0 && (
            <div className="invoice-lines">
              <h3>Fatura kalemleri</h3>
              <div className="table-scroll">
                <table>
                  <thead><tr><th>AÇIKLAMA</th><th>MİKTAR</th><th>BİRİM FİYAT</th><th>SATIR TOPLAMI</th></tr></thead>
                  <tbody>
                    {invoice.lineItems.map((item, index) => (
                      <tr key={`${item.description}-${index}`}>
                        <td>{item.description}</td>
                        <td>{item.quantity ?? "—"}</td>
                        <td>{formatCurrency(item.unitPrice, invoice.currency)}</td>
                        <td className="amount-cell">{formatCurrency(item.lineTotal, invoice.currency)}</td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          <div className="invoice-checks">
            <h3>Aritmetik kontrolü</h3>
            {hasChecks ? result.checks.map((check) => (
              <div className={`invoice-check-row ${check.status}`} key={check.label}>
                <span className="check-status-icon">{check.status === "pass" ? <Check size={14} /> : <AlertCircle size={14} />}</span>
                <span className="check-label">{check.label}</span>
                {check.status === "pass" ? (
                  <strong>{formatCurrency(check.calculated, invoice.currency)} · Uyumlu</strong>
                ) : check.status === "issue" ? (
                  <strong>Hesaplanan {formatCurrency(check.calculated, invoice.currency)} · Belgede {formatCurrency(check.reported, invoice.currency)}</strong>
                ) : <strong>Kontrol edilemedi</strong>}
              </div>
            )) : <p className="invoice-empty-checks">Tutar bileşenleri bulunamadığı için otomatik karşılaştırma yapılamadı.</p>}
          </div>

          {invoice.observations.length > 0 && (
            <div className="invoice-observations">
              <h3>LLM notları</h3>
              <ul>{invoice.observations.map((observation, index) => <li key={`${observation}-${index}`}>{observation}</li>)}</ul>
            </div>
          )}
        </section>
      )}
    </div>
  );
}

export default InvoiceReader;
