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
  FileText,
  LayoutDashboard,
  Package,
  Search,
  ShoppingBag,
  Sparkles,
  Users,
  Wallet,
} from "lucide-react";
import InvoiceReader from "./InvoiceReader.jsx";
import AmazonConnectionSettings from "./AmazonConnectionSettings.jsx";

const transactions = [
  { id: "#ORD-7352", customer: "Elif Yılmaz", initials: "EY", color: "lavender", date: "Bugün, 14:32", amount: "₺2.450,00", status: "Tamamlandı" },
  { id: "#ORD-7351", customer: "Can Demir", initials: "CD", color: "mint", date: "Bugün, 13:18", amount: "₺1.280,00", status: "Beklemede" },
  { id: "#ORD-7350", customer: "Zeynep Kaya", initials: "ZK", color: "peach", date: "Bugün, 12:45", amount: "₺3.750,00", status: "Tamamlandı" },
  { id: "#ORD-7349", customer: "Mert Şahin", initials: "MŞ", color: "blue", date: "Bugün, 11:06", amount: "₺890,00", status: "İade edildi" },
  { id: "#ORD-7348", customer: "Ada Çelik", initials: "AÇ", color: "rose", date: "Dün, 16:52", amount: "₺1.640,00", status: "Tamamlandı" },
];

const inventory = [
  { id: "SKU-1001", name: "Minimalist Seramik Vazo", category: "Ev & Yaşam", price: 749, stock: 24 },
  { id: "SKU-1002", name: "Pamuklu Dokuma Kırlent", category: "Ev & Yaşam", price: 389, stock: 8 },
  { id: "SKU-1003", name: "Paslanmaz Çelik Termos", category: "Mutfak", price: 529, stock: 3 },
  { id: "SKU-1004", name: "Deri Kartlık", category: "Aksesuar", price: 649, stock: 0 },
  { id: "SKU-1005", name: "Masaüstü LED Lamba", category: "Elektronik", price: 1199, stock: 17 },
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
  { label: "Ödemeler", icon: CreditCard },
  { label: "Stoklar", icon: Package },
  { label: "Fatura Okuma", icon: FileText, badge: "AI" },
];

const orderStatuses = ["Tamamlandı", "Beklemede", "İade edildi"];

function getStockStatus(stock) {
  if (stock === 0) return { label: "Tükendi", className: "out-of-stock" };
  if (stock <= 5) return { label: "Kritik seviye", className: "critical-stock" };
  if (stock <= 10) return { label: "Az stok", className: "low-stock" };
  return { label: "Stokta", className: "in-stock" };
}

function parseAmount(amount) {
  return Number(amount.replace(/[^\d,]/g, "").replace(",", "."));
}

function formatAmount(amount) {
  return new Intl.NumberFormat("tr-TR", {
    style: "currency",
    currency: "TRY",
    minimumFractionDigits: 2,
  }).format(amount);
}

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

function OrdersTable({ orders, onStatusChange, paymentView = false }) {
  return (
    <div className="table-scroll">
      <table>
        <thead>
          <tr>
            <th>{paymentView ? "ÖDEME" : "SİPARİŞ"}</th>
            <th>MÜŞTERİ</th>
            <th>TARİH</th>
            <th>TUTAR</th>
            <th>DURUM</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.id}>
              <td className="order-id">{order.id}</td>
              <td>
                <span className="customer-cell">
                  <span className={`customer-avatar ${order.color}`}>{order.initials}</span>
                  {order.customer}
                </span>
              </td>
              <td className="date-cell">{order.date}</td>
              <td className="amount-cell">{order.amount}</td>
              <td>
                {paymentView ? (
                  <span className={`status-pill ${order.status === "Tamamlandı" ? "complete" : order.status === "Beklemede" ? "pending" : "refunded"}`}>
                    <span />
                    {order.status}
                  </span>
                ) : (
                  <select
                    className={`status-select ${order.status === "Tamamlandı" ? "complete" : order.status === "Beklemede" ? "pending" : "refunded"}`}
                    value={order.status}
                    onChange={(event) => onStatusChange(order.id, event.target.value)}
                    aria-label={`${order.id} durumunu değiştir`}
                  >
                    {orderStatuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                )}
              </td>
            </tr>
          ))}
          {orders.length === 0 && (
            <tr><td className="empty-state" colSpan="5">Aramanla eşleşen kayıt bulunamadı.</td></tr>
          )}
        </tbody>
      </table>
    </div>
  );
}

function App() {
  const [period, setPeriod] = useState("30 gün");
  const [search, setSearch] = useState("");
  const [activeNav, setActiveNav] = useState("Genel Bakış");
  const [orders, setOrders] = useState(transactions);
  const [orderFilter, setOrderFilter] = useState("Tümü");
  const [notice, setNotice] = useState("");
  const [settings, setSettings] = useState(() => {
    const savedSettings = window.localStorage.getItem("verta-settings");
    return savedSettings
      ? JSON.parse(savedSettings)
      : { storeName: "Nova Studio", ownerName: "Ahmet Yılmaz", email: "ahmet@example.com" };
  });

  const filteredTransactions = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr");
    return orders.filter((transaction) =>
      `${transaction.id} ${transaction.customer} ${transaction.status}`.toLocaleLowerCase("tr").includes(query),
    );
  }, [orders, search]);

  const visibleOrders = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr");
    return orders.filter((order) => {
      const matchesQuery = `${order.id} ${order.customer} ${order.status}`.toLocaleLowerCase("tr").includes(query);
      const matchesStatus = orderFilter === "Tümü" || order.status === orderFilter;
      return matchesQuery && matchesStatus;
    });
  }, [orders, orderFilter, search]);

  const customers = useMemo(() => {
    const grouped = new Map();
    orders.forEach((order) => {
      const customer = grouped.get(order.customer) || {
        name: order.customer,
        initials: order.initials,
        color: order.color,
        orderCount: 0,
        total: 0,
        lastOrder: order.date,
      };
      customer.orderCount += 1;
      customer.total += parseAmount(order.amount);
      grouped.set(order.customer, customer);
    });
    const query = search.trim().toLocaleLowerCase("tr");
    return [...grouped.values()].filter((customer) => customer.name.toLocaleLowerCase("tr").includes(query));
  }, [orders, search]);

  const pageInfo = {
    "Genel Bakış": [`Günaydınla, ${settings.ownerName.split(" ")[0]}`, "İşletmenin bugünkü performansına genel bir bakış."],
    Siparişler: ["Siparişler", "Siparişlerini görüntüle ve durumlarını güncelle."],
    Müşteriler: ["Müşteriler", "Müşteri siparişlerini ve toplam harcamalarını takip et."],
    Ödemeler: ["Ödemeler", "Mağazandaki ödeme işlemlerini incele."],
    Stoklar: ["Stoklar", "Ürün stok seviyelerini takip et ve kritik stokları görüntüle."],
    "Fatura Okuma": ["Fatura okuma", "Faturaları yükle, alanlarını çıkar ve hesaplamaları kontrol et."],
    Analizler: ["Analizler", "Satış ve trafik performansını takip et."],
    Ayarlar: ["Ayarlar", "Mağaza ve hesap bilgilerini düzenle."],
  }[activeNav];

  function navigateTo(label) {
    setActiveNav(label);
    setSearch("");
    setOrderFilter("Tümü");
  }

  function updateOrderStatus(orderId, status) {
    setOrders((currentOrders) =>
      currentOrders.map((order) => order.id === orderId ? { ...order, status } : order),
    );
    setNotice(`${orderId} durumu güncellendi.`);
  }

  function saveSettings(event) {
    event.preventDefault();
    window.localStorage.setItem("verta-settings", JSON.stringify(settings));
    setNotice("Ayarlar bu tarayıcıya kaydedildi.");
  }

  function exportTransactions() {
    const exportRows = activeNav === "Siparişler" ? visibleOrders : filteredTransactions;
    const rows = [
      ["Sipariş No", "Müşteri", "Tarih", "Tutar", "Durum"],
      ...exportRows.map(({ id, customer, date, amount, status }) => [id, customer, date, amount, status]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map((cell) => `"${cell.replaceAll('"', '""')}"`).join(";")).join("\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = activeNav === "Ödemeler" ? "verta-odemeler.csv" : "verta-siparisler.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  function exportInventory() {
    const rows = [
      ["SKU", "Ürün", "Kategori", "Birim fiyatı", "Stok", "Durum"],
      ...filteredInventory.map((product) => [
        product.id,
        product.name,
        product.category,
        formatAmount(product.price),
        product.stock,
        getStockStatus(product.stock).label,
      ]),
    ];
    const csv = `\uFEFF${rows.map((row) => row.map((cell) => `"${String(cell).replaceAll('"', '""')}"`).join(";")).join("\n")}`;
    const url = URL.createObjectURL(new Blob([csv], { type: "text/csv;charset=utf-8;" }));
    const link = document.createElement("a");
    link.href = url;
    link.download = "verta-stoklar.csv";
    link.click();
    URL.revokeObjectURL(url);
  }

  const filteredInventory = useMemo(() => {
    const query = search.trim().toLocaleLowerCase("tr");
    return inventory.filter((product) =>
      `${product.id} ${product.name} ${product.category}`.toLocaleLowerCase("tr").includes(query),
    );
  }, [search]);

  const selectedChart = chartData[period];
  const searchable = ["Genel Bakış", "Siparişler", "Müşteriler", "Ödemeler", "Stoklar"].includes(activeNav);
  const ownerInitials = settings.ownerName.split(" ").map((part) => part[0]).join("").slice(0, 2).toLocaleUpperCase("tr");

  return (
    <div className="app-shell">
      <aside className="sidebar">
        <a className="brand" href="#" aria-label="Verta ana sayfa">
          <span className="brand-mark"><span /><span /><span /></span>
          <span>verta</span>
        </a>

        <div className="workspace-switcher">
          <span className="workspace-avatar">N</span>
          <span className="workspace-copy"><strong>{settings.storeName}</strong><small>Ücretsiz plan</small></span>
          <ChevronDown size={16} className="workspace-chevron" />
        </div>

        <span className="nav-heading">MENÜ</span>
        <nav className="main-nav" aria-label="Ana menü">
          {navigation.map(({ label, icon: Icon, badge }) => (
            <button key={label} className={`nav-link ${activeNav === label ? "active" : ""}`} onClick={() => navigateTo(label)} aria-label={label} aria-current={activeNav === label ? "page" : undefined} title={label}>
              <Icon size={18} strokeWidth={1.8} />
              <span>{label}</span>
              {badge && <span className="nav-badge">{badge}</span>}
            </button>
          ))}
        </nav>

        <span className="nav-heading tools-heading">ÇALIŞMA ALANI</span>
        <nav className="main-nav" aria-label="Çalışma alanı">
          <button className={`nav-link ${activeNav === "Analizler" ? "active" : ""}`} onClick={() => navigateTo("Analizler")} aria-label="Analizler" aria-current={activeNav === "Analizler" ? "page" : undefined} title="Analizler"><Sparkles size={18} strokeWidth={1.8} /><span>Analizler</span><span className="new-badge">Yeni</span></button>
          <button className={`nav-link ${activeNav === "Ayarlar" ? "active" : ""}`} onClick={() => navigateTo("Ayarlar")} aria-label="Ayarlar" aria-current={activeNav === "Ayarlar" ? "page" : undefined} title="Ayarlar"><Wallet size={18} strokeWidth={1.8} /><span>Ayarlar</span></button>
        </nav>

        <div className="sidebar-bottom">
          <div className="upgrade-card">
            <span className="upgrade-icon"><Sparkles size={17} /></span>
            <strong>Daha fazlasını keşfet</strong>
            <p>İşini büyütmek için Pro'ya geç.</p>
            <button onClick={() => setNotice("Plan seçenekleri yakında burada.")}>Planları gör <span>→</span></button>
          </div>
          <button className="help-link" onClick={() => setNotice("Yardım merkezi için destek ekibine ulaşabilirsiniz.")}><CircleHelp size={17} /> Yardım merkezi</button>
          <button className="profile-link" onClick={() => navigateTo("Ayarlar")}>
            <span className="profile-avatar">{ownerInitials}</span>
            <span className="profile-copy"><strong>{settings.ownerName}</strong><small>Yönetici</small></span>
            <Ellipsis size={19} className="profile-more" />
          </button>
        </div>
      </aside>

      <main className="main-area">
        <header className="topbar">
          <div className="breadcrumbs"><span>Çalışma alanı</span><span className="breadcrumb-divider">/</span><strong>{activeNav}</strong></div>
          <div className="topbar-actions">
            <label className={`search-box ${!searchable ? "search-disabled" : ""}`}>
              <Search size={16} />
              <input
                value={search}
                onChange={(event) => setSearch(event.target.value)}
                placeholder={activeNav === "Müşteriler" ? "Müşterilerde ara..." : activeNav === "Stoklar" ? "Ürünlerde ara..." : "Siparişlerde ara..."}
                aria-label={activeNav === "Müşteriler" ? "Müşterilerde ara" : activeNav === "Stoklar" ? "Ürünlerde ara" : "Siparişlerde ara"}
                disabled={!searchable}
              />
              <kbd>⌘ K</kbd>
            </label>
            <button className={`icon-button notification-button ${notice ? "has-notice" : ""}`} aria-label="Bildirimler" onClick={() => setNotice(notice ? "" : "Yeni bildiriminiz yok.")}>
              <Bell size={18} />
              <span />
            </button>
            <span className="topbar-divider" />
            <button className="topbar-profile" onClick={() => navigateTo("Ayarlar")} aria-label="Profil menüsü"><span className="profile-avatar small-avatar">{ownerInitials}</span><ChevronDown size={15} /></button>
          </div>
        </header>

        <div className="page-content">
          <section className="page-heading">
            <div>
              <span className="eyebrow">PAZARTESİ, 16 HAZİRAN 2025</span>
              <h1>{pageInfo[0]} {activeNav === "Genel Bakış" && <span className="wave">✦</span>}</h1>
              <p>{pageInfo[1]}</p>
            </div>
            {!["Ayarlar", "Fatura Okuma"].includes(activeNav) && <button className="date-button"><CalendarDays size={16} /> 1 Haz — 30 Haz, 2025 <ChevronDown size={15} /></button>}
          </section>

          {activeNav === "Fatura Okuma" && <InvoiceReader />}

          {activeNav === "Genel Bakış" && <>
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
              <button className="text-link" onClick={() => navigateTo("Analizler")}>Tüm analizleri gör <span>→</span></button>
            </article>
          </section>

          <section className="panel orders-panel">
            <div className="panel-heading orders-heading">
              <div><h2>Son siparişler</h2><p>Mağazandaki en yeni işlemler</p></div>
              <div className="orders-actions">
                <button className="export-button" onClick={exportTransactions}><Download size={15} /> Dışa aktar</button>
                <button className="view-all-button" onClick={() => navigateTo("Siparişler")}>Tümünü gör <span>→</span></button>
              </div>
            </div>
            <OrdersTable orders={filteredTransactions} onStatusChange={updateOrderStatus} />
            <div className="table-footer"><span>Toplam <strong>{filteredTransactions.length}</strong> sipariş gösteriliyor</span><div><button disabled>←</button><button className="page-number">1</button><button disabled>→</button></div></div>
          </section>
          </>}

          {activeNav === "Siparişler" && (
            <section className="panel data-panel">
              <div className="panel-heading orders-heading">
                <div><h2>Tüm siparişler</h2><p>Durumu güncellemek için sipariş satırındaki listeyi kullan.</p></div>
                <div className="orders-actions">
                  <select className="filter-select" value={orderFilter} onChange={(event) => setOrderFilter(event.target.value)} aria-label="Sipariş durumuna göre filtrele">
                    <option>Tümü</option>
                    {orderStatuses.map((status) => <option key={status}>{status}</option>)}
                  </select>
                  <button className="export-button" onClick={exportTransactions}><Download size={15} /> Dışa aktar</button>
                </div>
              </div>
              <OrdersTable orders={visibleOrders} onStatusChange={updateOrderStatus} />
              <div className="table-footer"><span>Toplam <strong>{visibleOrders.length}</strong> sipariş gösteriliyor</span></div>
            </section>
          )}

          {activeNav === "Müşteriler" && (
            <section className="panel data-panel">
              <div className="panel-heading orders-heading">
                <div><h2>Müşteri listesi</h2><p>Sipariş geçmişinden oluşturulan müşteri özeti</p></div>
                <span className="record-count">{customers.length} müşteri</span>
              </div>
              <div className="table-scroll">
                <table>
                  <thead><tr><th>MÜŞTERİ</th><th>SİPARİŞ SAYISI</th><th>TOPLAM HARCAMA</th><th>SON SİPARİŞ</th></tr></thead>
                  <tbody>
                    {customers.map((customer) => (
                      <tr key={customer.name}>
                        <td><span className="customer-cell"><span className={`customer-avatar ${customer.color}`}>{customer.initials}</span>{customer.name}</span></td>
                        <td>{customer.orderCount}</td>
                        <td className="amount-cell">{formatAmount(customer.total)}</td>
                        <td className="date-cell">{customer.lastOrder}</td>
                      </tr>
                    ))}
                    {customers.length === 0 && <tr><td className="empty-state" colSpan="4">Aramanla eşleşen müşteri bulunamadı.</td></tr>}
                  </tbody>
                </table>
              </div>
            </section>
          )}

          {activeNav === "Ödemeler" && (
            <section className="panel data-panel">
              <div className="panel-heading orders-heading">
                <div><h2>Ödeme hareketleri</h2><p>Ödeme durumu sipariş durumuna göre güncellenir.</p></div>
                <button className="export-button" onClick={exportTransactions}><Download size={15} /> Dışa aktar</button>
              </div>
              <div className="payment-summary">
                <div><span>Tamamlanan ödemeler</span><strong>{formatAmount(orders.filter((order) => order.status === "Tamamlandı").reduce((sum, order) => sum + parseAmount(order.amount), 0))}</strong></div>
                <div><span>Bekleyen ödemeler</span><strong>{formatAmount(orders.filter((order) => order.status === "Beklemede").reduce((sum, order) => sum + parseAmount(order.amount), 0))}</strong></div>
              </div>
              <OrdersTable orders={visibleOrders} paymentView />
              <div className="table-footer"><span>Toplam <strong>{visibleOrders.length}</strong> ödeme gösteriliyor</span></div>
            </section>
          )}

          {activeNav === "Stoklar" && (
            <>
              <section className="inventory-summary" aria-label="Stok özeti">
                <article className="inventory-stat">
                  <span>Toplam ürün</span>
                  <strong>{inventory.length}</strong>
                </article>
                <article className="inventory-stat">
                  <span>Toplam stok adedi</span>
                  <strong>{inventory.reduce((total, product) => total + product.stock, 0)}</strong>
                </article>
                <article className="inventory-stat inventory-stat-warning">
                  <span>Az stok / kritik</span>
                  <strong>{inventory.filter((product) => product.stock > 0 && product.stock <= 10).length}</strong>
                </article>
                <article className="inventory-stat inventory-stat-danger">
                  <span>Stokta yok</span>
                  <strong>{inventory.filter((product) => product.stock === 0).length}</strong>
                </article>
              </section>

              <section className="panel inventory-panel">
                <div className="panel-heading orders-heading">
                  <div><h2>Ürün envanteri</h2><p>Stok seviyeleri örnek veridir; Amazon hesabından alınmamıştır.</p></div>
                  <div className="orders-actions">
                    <span className="demo-badge">Örnek veri</span>
                    <button className="export-button" onClick={exportInventory}><Download size={15} /> Dışa aktar</button>
                  </div>
                </div>
                <div className="table-scroll">
                  <table>
                    <thead><tr><th>ÜRÜN</th><th>SKU</th><th>KATEGORİ</th><th>BİRİM FİYATI</th><th>STOK</th><th>DURUM</th></tr></thead>
                    <tbody>
                      {filteredInventory.map((product) => {
                        const status = getStockStatus(product.stock);
                        return (
                          <tr key={product.id}>
                            <td className="inventory-product">{product.name}</td>
                            <td className="order-id">{product.id}</td>
                            <td className="date-cell">{product.category}</td>
                            <td className="amount-cell">{formatAmount(product.price)}</td>
                            <td className="inventory-quantity">{product.stock} adet</td>
                            <td><span className={`stock-status ${status.className}`}><span />{status.label}</span></td>
                          </tr>
                        );
                      })}
                      {filteredInventory.length === 0 && <tr><td className="empty-state" colSpan="6">Aramanla eşleşen ürün bulunamadı.</td></tr>}
                    </tbody>
                  </table>
                </div>
              </section>

              <section className="amazon-connect-panel">
                <span className="amazon-connect-icon"><Package size={18} /></span>
                <div className="amazon-connect-copy">
                  <strong>Amazon stok senkronizasyonu</strong>
                  <p>Amazon hesabı Ayarlar bölümünden bağlanabilir. Bu listedeki stoklar örnek veridir; Amazon’dan canlı stok senkronizasyonu henüz eklenmedi.</p>
                </div>
                <button className="view-all-button" onClick={() => navigateTo("Ayarlar")}>Bağlantı ayarları <span>→</span></button>
              </section>
            </>
          )}

          {activeNav === "Analizler" && (
            <>
              <section className="metrics-grid" aria-label="Analiz metrikleri">
                <MetricCard title="Toplam gelir" value="₺48.295" change="%12,8" icon={Wallet} tone="purple" />
                <MetricCard title="Toplam sipariş" value="1.284" change="%8,2" icon={ShoppingBag} tone="blue" />
                <MetricCard title="Yeni müşteriler" value="356" change="%4,6" icon={Users} tone="orange" />
                <MetricCard title="Dönüşüm oranı" value="%3,24" change="%1,2" icon={CreditCard} tone="green" negative />
              </section>
              <section className="content-grid">
                <article className="panel revenue-panel">
                  <div className="panel-heading">
                    <div><h2>Gelir özeti</h2><p>Seçilen döneme göre satış performansı</p></div>
                    <div className="period-tabs" role="group" aria-label="Grafik tarih aralığı">
                      {Object.keys(chartData).map((range) => (
                        <button key={range} className={period === range ? "selected" : ""} onClick={() => setPeriod(range)}>{range}</button>
                      ))}
                    </div>
                  </div>
                  <div className="revenue-total"><strong>₺48.295,00</strong><span className="metric-change"><ArrowUpRight size={14} /> %12,8</span></div>
                  <RevenueChart values={selectedChart.values} labels={selectedChart.labels} />
                </article>
                <article className="panel sources-panel">
                  <div className="panel-heading"><div><h2>Trafik kaynakları</h2><p>Ziyaretçilerin geldiği kanallar</p></div></div>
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
                </article>
              </section>
            </>
          )}

          {activeNav === "Ayarlar" && (
            <section className="panel settings-panel">
              <div className="panel-heading">
                <div><h2>Mağaza bilgileri</h2><p>Bu örnek uygulamada ayarlar yalnızca bu tarayıcıda saklanır.</p></div>
              </div>
              <form className="settings-form" onSubmit={saveSettings}>
                <label>Mağaza adı<input required value={settings.storeName} onChange={(event) => setSettings({ ...settings, storeName: event.target.value })} /></label>
                <label>Yetkili adı<input required value={settings.ownerName} onChange={(event) => setSettings({ ...settings, ownerName: event.target.value })} /></label>
                <label>E-posta<input required type="email" value={settings.email} onChange={(event) => setSettings({ ...settings, email: event.target.value })} /></label>
                <button className="save-button" type="submit">Değişiklikleri kaydet</button>
              </form>
              <AmazonConnectionSettings />
            </section>
          )}

          <footer className="page-footer"><span>© 2025 Verta. Tüm hakları saklıdır.</span><span>Güvenli ve hızlı yönetim <span className="footer-sparkle">✦</span></span></footer>
        </div>
      </main>

      {notice && (
        <div className="toast" role="status">
          <span className="toast-check">✓</span>
          <span>{notice}</span>
          <button onClick={() => setNotice("")} aria-label="Bildirimi kapat">×</button>
        </div>
      )}
    </div>
  );
}

export default App;
