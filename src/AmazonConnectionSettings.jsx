import { useEffect, useState } from "react";
import { Check, ExternalLink, LoaderCircle, Package, Unplug } from "lucide-react";

const regions = [
  { value: "tr", label: "Türkiye" },
  { value: "eu", label: "Avrupa (Türkiye hariç)" },
  { value: "na", label: "ABD" },
  { value: "jp", label: "Japonya" },
  { value: "sg", label: "Singapur" },
  { value: "au", label: "Avustralya" },
];

async function requestAmazon(path, options = {}) {
  const config = window.vertaAmazon;
  const response = await fetch(`${config.restUrl}amazon/${path}`, {
    credentials: "same-origin",
    ...options,
    headers: {
      "X-WP-Nonce": config.nonce,
      ...(options.headers || {}),
    },
  });
  const result = await response.json();
  if (!response.ok) throw new Error(result.message || "Amazon bağlantı isteği başarısız oldu.");
  return result;
}

function AmazonConnectionSettings() {
  const config = window.vertaAmazon;
  const [region, setRegion] = useState("tr");
  const [connection, setConnection] = useState(null);
  const [loading, setLoading] = useState(Boolean(config));
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [message, setMessage] = useState("");

  useEffect(() => {
    if (!config) return;

    const callbackResult = new URLSearchParams(window.location.search).get("amazon");
    if (callbackResult === "connected") setMessage("Amazon hesabı başarıyla bağlandı.");
    if (callbackResult === "error") setError("Amazon bağlantısı tamamlanamadı. Tekrar deneyin veya site yöneticinize başvurun.");
    if (callbackResult) {
      const cleanUrl = new URL(window.location.href);
      cleanUrl.searchParams.delete("amazon");
      window.history.replaceState({}, "", cleanUrl);
    }

    requestAmazon("status")
      .then((result) => {
        setConnection(result);
        if (result.region) setRegion(result.region);
      })
      .catch((requestError) => setError(requestError.message))
      .finally(() => setLoading(false));
  }, [config]);

  async function connectAccount() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      const result = await requestAmazon("connect", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ region }),
      });
      window.location.assign(result.authorizationUrl);
    } catch (requestError) {
      setError(requestError.message);
      setBusy(false);
    }
  }

  async function disconnectAccount() {
    setBusy(true);
    setError("");
    setMessage("");
    try {
      await requestAmazon("disconnect", { method: "DELETE" });
      setConnection({ connected: false });
      setMessage("Amazon bağlantı bilgisi bu WordPress hesabından kaldırıldı.");
    } catch (requestError) {
      setError(requestError.message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <section className="amazon-settings">
      <div className="amazon-settings-heading">
        <span className="amazon-connect-icon"><Package size={18} /></span>
        <div>
          <h3>Amazon Seller Central</h3>
          <p>Amazon hesabınızı güvenli şekilde bağlayın. Yetki yalnızca kendi WordPress hesabınıza kaydedilir.</p>
        </div>
      </div>

      <div className="amazon-settings-body">
        <div className="amazon-settings-status">
          <span className={`connection-status ${connection && connection.connected ? "connected" : ""}`}>
            <span />
            {loading ? "Durum kontrol ediliyor" : connection && connection.connected ? "Bağlı" : "Bağlı değil"}
          </span>
          {connection && connection.connected && connection.sellerId && (
            <span className="amazon-seller-id">Satıcı: {connection.sellerId}</span>
          )}
        </div>

        {!connection?.connected && (
          <div className="amazon-connect-controls">
            <label>
              Amazon bölgesi
              <select value={region} onChange={(event) => setRegion(event.target.value)} disabled={busy}>
                {regions.map((item) => <option key={item.value} value={item.value}>{item.label}</option>)}
              </select>
            </label>
            <button className="save-button amazon-action-button" type="button" onClick={connectAccount} disabled={!config?.configured || loading || busy}>
              {busy ? <LoaderCircle size={15} className="spin" /> : <ExternalLink size={15} />}
              Amazon hesabını bağla
            </button>
          </div>
        )}

        {connection?.connected && (
          <button className="amazon-disconnect-button" type="button" onClick={disconnectAccount} disabled={busy}>
            {busy ? <LoaderCircle size={15} className="spin" /> : <Unplug size={15} />}
            Bağlantıyı kaldır
          </button>
        )}

        {!config && <p className="amazon-settings-help">Bu bağlantı WordPress yönetim panelinde, Verta eklentisi etkinleştirildiğinde kullanılabilir.</p>}
        {config && !config.configured && <p className="amazon-settings-help">Bağlan düğmesini etkinleştirmek için site yöneticisi Amazon uygulama bilgilerini WordPress sunucusunda yapılandırmalıdır.</p>}
        {message && <p className="amazon-feedback success-feedback"><Check size={14} />{message}</p>}
        {error && <p className="amazon-feedback error-feedback" role="alert">{error}</p>}
        <p className="amazon-settings-help">Amazon’un izin ekranında onay vermeniz gerekir. Şifre ve erişim tokenları bu sayfada gösterilmez.</p>
      </div>
    </section>
  );
}

export default AmazonConnectionSettings;
