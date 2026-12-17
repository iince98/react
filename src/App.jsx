import { useMemo, useState } from "react";
import {
  ArrowDownRight,
  ArrowUpRight,
  Bell,
  CalendarDays,
  ChevronDown,
  CircleHelp,
  CreditCard,
  Download,
  Ellipsis,
  LayoutDashboard,
  Search,
  ShoppingBag,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";

const transactions = [
  { id: "#ORD-7352", customer: "Elif Yılmaz", initials: "EY", color: "lavender", date: "Bugün, 14:32", amount: "₺2.450,00", status: "Tamamlandı" },
  { id: "#ORD-7351", customer: "Can Demir", initials: "CD", color: "mint", date: "Bugün, 13:18", amount: "₺1.280,00", status: "Beklemede" },
  { id: "#ORD-7350", customer: "Zeynep Kaya", initials: "ZK", color: "peach", date: "Bugün, 12:45", amount: "₺3.750,00", status: "Tamamlandı" },
  { id: "#ORD-7349", customer: "Mert Şahin", initials: "MŞ", color: "blue", date: "Bugün, 11:06", amount: "₺890,00", status: "İade edildi" },
  { id: "#ORD-7348", customer: "Ada Çelik", initials: "AÇ", color: "rose", date: "Dün, 16:52", amount: "₺1.640,00", status: "Tamamlandı" },
];

const chartData = {
  "7 gün": {
    labels: ["10 Haz", "11 Haz", "12 Haz", "13 Haz", "14 Haz", "15 Haz", "16 Haz"],
    values: [38, 54, 45, 70, 58, 83, 74, 96, 79, 91, 68, 87],
  },
  "30 gün": {
    labels: ["17 May", "22 May", "27 May", "1 Haz", "6 Haz", "11 Haz", "16 Haz"],
    values: [32, 45, 39, 61, 52, 72, 64, 84, 69, 92, 75, 98],
  },
  "90 gün": {
    labels: ["Mar", "Nis", "May", "Haz", "Tem", "Ağu", "Eyl"],
    values: [24, 37, 34, 51, 47, 67, 58, 77, 65, 88, 79, 100],
  },
};

const navigation = [
  { label: "Genel Bakış", icon: LayoutDashboard },
  { label: "Siparişler", icon: ShoppingBag, badge: "12" },
  { label: "Müşteriler", icon: Users },
  { label: "Ödemeler1", icon: CreditCard },
];

function RevenueChart({ values, labels }) {
  const points = values
    .map((value, index) => `${(index / (values.length - 1)) * 720},${180 - value * 1.55}`)
    .join(" ");

  return (
    <div className="chart-wrap">
      <div className="chart-y-labels" aria-hidden="true">
        <span>₺12.000</span>
        <span>₺9.000</span>
        <span>₺6.000</span>
        <span>₺3.000</span>
        <span>₺0</span>
      </div>
      <div className="chart-content">
        <div className="chart-grid" aria-hidden="true">
          {[0, 1, 2, 3, 4].map((line) => <span key={line} />)}
        </div>
        <svg className="revenue-chart" viewBox="0 0 720 190" preserveAspectRatio="none" role="img" aria-label="Seçilen döneme ait satış grafiği">
          <defs>
            <linearGradient id="chartFill" x1="0" x2="0" y1="0" y2="1">
              <stop offset="0%" stopColor="#7467f0" stopOpacity=".2" />
              <stop offset="100%" stopColor="#7467f0" stopOpacity="0" />
            </linearGradient>
          </defs>
          <polygon points={`0,190 ${points} 720,190`} fill="url(#chartFill)" />
          <polyline points={points} fill="none" stroke="#7668f2" strokeWidth="3" strokeLinecap="round" strokeLinejoin="round" vectorEffect="non-scaling-stroke" />
        </svg>
        <div className="chart-x-labels">
          {labels.map((label, index) => (
            <span key={`${label}-${index}`} className={index === 6 ? "current-day" : ""}>{label}</span>
          ))}
        </div>
      </div>
    </div>
  );
}

function MetricCard({ title, value, change, icon: Icon, tone, negative = false }) {
  return (
    <article className="metric-card">
      <div className="metric-top">
        <span className={`metric-icon ${tone}`}><Icon size={19} strokeWidth={1.8} /></span>
        <button className="icon-button subtle-button" aria-label={`${title} seçenekleri`}><Ellipsis size={19} /></button>
      </div>
      <p className="metric-title">{title}</p>
      <div className="metric-bottom">
        <strong>{value}</strong>
        <span className={`metric-change ${negative ? "negative" : ""}`}>
          {negative ? <ArrowDownRight size={14} /> : <ArrowUpRight size={14} />}
          {change}
        </span>
      </div>
      <span className="metric-caption">geçen aya göre</span>
    </article>
  );
}

function App() {
  const [period, setPeriod] = useState("30 gün");
  const [search, setSearch] = useState("");
  const [activeNav, setActiveNav] = useState("Genel Bakış");
  const [notice, setNotice] = useState(false);

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr");
    if (!query) return transactions;
    return transactions.filter((transaction) =>
      `${transaction.id} ${transaction.customer} ${transaction.status}`.toLocaleLowerCase("tr").includes(query),
    );
  }, [search]);

  function exportTransactions() {
    const rows = [
      ["Sipariş No", "Müşteri", "Tarih", "Tutar", "Durum"],
      ...filteredTransactions.map(({ id, customer, date, amount, status }) => [id, customer, date, amount, status]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(";")).join("\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "verta-siparisler.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const selectedChart = chartData[period];

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Verta ana sayfa">
          <span className="brand-mark"><span /><span /><span /></span>
          <span>verta</span>
        </a>

        <div className="workspace-switcher">
          <span className="workspace-avatar">N</span>
          <span className="workspace-copy"><strong>Nova Studio2</strong><small>Ücretsiz plan</small></span>
          <ChevronDown size={16} className="workspace-chevron" />
        </div>

        <span className="nav-heading">MENÜ</span>
        <nav className="main-nav" aria-label="Ana menü">
          {navigation.map(({ label, icon: Icon, badge }) => (
            <button key={label} className={`nav-link ${activeNav === label ? "active" : ""}`} onClick={() => setActiveNav(label)}>
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {badge && <span className="nav-badge">{badge}</span>}
            </button>
          ))}
        </nav>

        <span className="nav-heading tools-heading">ÇALIŞMA ALANI</span>
        <nav className="main-nav" aria-label="Çalışma alanı">
          <button className="nav-link" onClick={() => setActiveNav("Analizler")}><Sparkles size={18} strokeWidth={1.8} /><span>Analizler</span><span className="new-badge">Yeni</span></button>
          <button className="nav-link" onClick={() => setActiveNav("Ayarlar")}><Wallet size={18} strokeWidth={1.8} /><span>Ayarlar</span></button>
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <span className="upgrade-icon"><Sparkles size={17} /></span>
            <strong>Daha fazlasını keşfet</strong>
            <p>İşini büyütmek için Pro'ya geç.</p>
            <button onClick={() => setNotice(true)}>Planları gör <span>→</span></button>
          </div>
          <button className="help-link" onClick={() => setNotice(true)}><CircleHelp size={17} /> Yardım merkezi</button>
          <button className="profile-link" onClick={() => setNotice(true)}>
            <span className="profile-avatar">AY</span>
            <span className="profile-copy"><strong>Ahmet Yılmaz</strong><small>Yönetici</small></span>
            <Ellipsis size={19} className="profile-more" />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Çalışma alanı</span><span className="breadcrumb-divider">/</span><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            <label className="search-box">
              <Search size={16} />
              <input value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Siparişlerde ara..." aria-label="Siparişlerde ara" />
              <kbd>⌘ K</kbd>
            </label>
            <button className={`icon-button notification-button ${notice ? "has-notice" : ""}`} aria-label="Bildirimler" onClick={() => setNotice(!notice)}>
              <Bell size={18} />
              <span />
            </button>
            <span className="topbar-divider" />
            <button className="topbar-profile" onClick={() => setNotice(true)} aria-label="Profil menüsü"><span className="profile-avatar small-avatar">AY</span><ChevronDown size={15} /></button>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <span className="eyebrow">PAZARTESİ, 16 HAZİRAN 2025</span>
              <h1>Günaydın, Ahmet <span className="wave">✦</span></h1>
              <p>İşletmenin bugünkü performansına genel bir bakış.</p>
            </div>
            <button className="date-button"><CalendarDays size={16} /> 1 Haz — 30 Haz, 2025 <ChevronDown size={15} /></button>
          </section>

          <section className="metrics-grid" aria-label="Temel metrikler">
            <MetricCard title="Toplam gelir" value="₺48.295" change="%12,8" icon={Wallet} tone="purple" />
            <MetricCard title="Toplam sipariş" value="1.284" change="%8,2" icon={ShoppingBag} tone="blue" />
            <MetricCard title="Yeni müşteriler" value="356" change="%4,6" icon={Users} tone="orange" />
            <MetricCard title="Dönüşüm oranı" value="%3,24" change="%1,2" icon={CreditCard} tone="green" negative />
          </section>

          <section className="content-grid">
            <article className="panel revenue-panel">
              <div className="panel-heading">
                <div><h2>Gelir özeti</h2><p>Satış performansının zaman içindeki değişimi</p></div>
                <div className="period-tabs" role="group" aria-label="Grafik tarih aralığı">
                  {Object.keys(chartData).map((range) => (
                    <button key={range} className={period === range ? "selected" : ""} onClick={() => setPeriod(range)}>{range}</button>
                  ))}
                </div>
              </div>
              <div className="revenue-total"><strong>₺48.295,00</strong><span className="metric-change"><ArrowUpRight size={14} /> %12,8</span></div>
              <RevenueChart values={selectedChart.values} labels={selectedChart.labels} />
              <div className="chart-legend"><span /><span>Bu dönem</span><span className="legend-muted" /><span>Önceki dönem</span></div>
            </article>

            <article className="panel sources-panel">
              <div className="panel-heading">
                <div><h2>Trafik kaynakları</h2><p>Ziyaretçiler nereden geliyor?</p></div>
                <button className="icon-button subtle-button" aria-label="Trafik kaynakları seçenekleri"><Ellipsis size={19} /></button>
              </div>
              <div className="source-summary"><strong>12.486</strong><span>toplam ziyaretçi</span></div>
              <div className="source-list">
                <div className="source-row"><div className="source-label"><span className="source-dot direct" />Doğrudan</div><strong>4.869</strong><span>%39</span></div>
                <div className="source-track"><span className="direct-track" /></div>
                <div className="source-row"><div className="source-label"><span className="source-dot social" />Sosyal medya</div><strong>3.745</strong><span>%30</span></div>
                <div className="source-track"><span className="social-track" /></div>
                <div className="source-row"><div className="source-label"><span className="source-dot search-source" />Arama motoru</div><strong>2.497</strong><span>%20</span></div>
                <div className="source-track"><span className="search-track" /></div>
                <div className="source-row"><div className="source-label"><span className="source-dot referral" />Yönlendirme</div><strong>1.375</strong><span>%11</span></div>
                <div className="source-track"><span className="referral-track" /></div>
              </div>
              <button className="text-link" onClick={() => setActiveNav("Analizler")}>Tüm analizleri gör <span>→</span></button>
            </article>
          </section>

          <section className="panel orders-panel">
            <div className="panel-heading orders-heading">
              <div><h2>Son siparişler</h2><p>Mağazandaki en yeni işlemler</p></div>
              <div className="orders-actions">
                <button className="export-button" onClick={exportTransactions}><Download size={15} /> Dışa aktar</button>
                <button className="view-all-button" onClick={() => setActiveNav("Siparişler")}>Tümünü gör <span>→</span></button>
              </div>
            </div>
            <div className="table-scroll">
              <table>
                <thead><tr><th>SİPARİŞ</th><th>MÜŞTERİ</th><th>TARİH</th><th>TUTAR</th><th>DURUM</th><th /></tr></thead>
                <tbody>
                  {filteredTransactions.map((transaction) => (
                    <tr key={transaction.id}>
                      <td className="order-id">{transaction.id}</td>
                      <td><span className="customer-cell"><span className={`customer-avatar ${transaction.color}`}>{transaction.initials}</span>{transaction.customer}</span></td>
                      <td className="date-cell">{transaction.date}</td>
                      <td className="amount-cell">{transaction.amount}</td>
                      <td><span className={`status-pill ${transaction.status === "Tamamlandı" ? "complete" : transaction.status === "Beklemede" ? "pending" : "refunded"}`}><span />{transaction.status}</span></td>
                      <td><button className="icon-button row-more" aria-label={`${transaction.id} seçenekleri`}><Ellipsis size={18} /></button></td>
                    </tr>
                  ))}
                  {filteredTransactions.length === 0 && <tr><td className="empty-state" colSpan="6">Aramanla eşleşen sipariş bulunamadı.</td></tr>}
                </tbody>
              </table>
            </div>
            <div className="table-footer"><span>Toplam <strong>{filteredTransactions.length}</strong> sipariş gösteriliyor</span><div><button disabled>←</button><button className="page-number">1</button><button disabled>→</button></div></div>
          </section>

          <footer className="page-footer"><span>© 2025 Verta. Tüm hakları saklıdır.</span><span>Güvenli ve hızlı yönetim <span className="footer-sparkle">✦</span></span></footer>
        </div>
      </main>

      {notice && (
        <div className="toast" role="status">
          <span className="toast-check">✓</span>
          <span>Her şey güncel, iyi çalışmalar!</span>
          <button onClick={() => setNotice(false)} aria-label="Bildirimi kapat">×</button>
        </div>
      )}
    </div>
  );
}

export default App;
