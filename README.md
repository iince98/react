# Verta Dashboard

Türkçe arayüze sahip, örnek verilerle çalışan bir React dashboard'u.

## Başlatma

API anahtarını `.env` dosyasına ekleyin (`.env.example` dosyasına bakın), ardından:

```bash
npm install
npm run dev
```

Fatura incelemesi için `OPENAI_API_KEY` gereklidir. Yerel sunucu Vite arayüzünü ve `/api/analyze-invoice` endpoint'ini birlikte çalıştırır. Vercel'de aynı anahtarı Project Settings → Environment Variables bölümünde tanımlayın; API anahtarı istemci koduna eklenmemelidir.

Fatura dosyaları en fazla 2,8 MB olabilir; PDF, JPG, PNG ve WEBP desteklenir. Dosya, kullanıcı onayından sonra OpenAI Responses API'ye gönderilir. Uygulama faturayı saklamaz; LLM ile çıkarılan alanlar yaklaşık olabilir. Aritmetik karşılaştırmalar ayrıca sunucu kodunda hesaplanır ve muhasebe/vergi danışmanlığı yerine geçmez.

İnceleme endpoint'i IP başına süreç belleğinde 10 dakikada 8 istekle sınırlandırılır. Bu sınır serverless dağıtımlarda küresel/kalıcı bir kota değildir; herkese açık kullanımda kimlik doğrulama ve kalıcı rate limiting ekleyin ve sağlayıcı kullanım maliyetini izleyin.

Üretim derlemesini kontrol etmek için:

```bash
npm run build
```

Hesaplama kontrollerinin testleri:

```bash
npm test
```

## WordPress yönetim panelinde Amazon bağlantısı

Verta Dashboard eklentisi React uygulamasını WordPress yönetim panelinde açar. Her WordPress kullanıcısı kendi Amazon satıcı hesabını **Ayarlar → Amazon Seller Central** bölümünden bağlar. Amazon yenileme tokenı kullanıcıya özel WordPress tablosunda AES-256-GCM ile şifrelenir; Amazon uygulama sırları ve tokenlar tarayıcıya gönderilmez.

1. `npm run build` çalıştırın. Vercel'in beklediği `dist` klasörü oluşturulur; aynı dosyalar WordPress eklentisi için `wordpress-plugin/verta-dashboard/dist` içine de kopyalanır.
2. `wordpress-plugin/verta-dashboard` klasörünü WordPress kurulumundaki `wp-content/plugins/verta-dashboard` konumuna kopyalayıp eklentiyi etkinleştirin.
3. WordPress sitesi HTTPS kullanırken Amazon Developer Console'da herkese açık SP-API uygulamanızı oluşturun. OAuth Login URI olarak `https://SITENIZ/wp-json/verta/v1/amazon/login`, OAuth Redirect URI olarak `https://SITENIZ/wp-json/verta/v1/amazon/callback` değerlerini kaydedin. Uygulama ID'sini, LWA Client ID ve Client Secret'ı aynı uygulama için kullanın.
4. Aşağıdaki sabitleri `wp-config.php` içinde, `/* That's all, stop editing! */` satırından önce tanımlayın. Token anahtarını sunucuda bir kez üretin (PHP: `bin2hex(random_bytes(32))`) ve sonrasında değiştirmeyin:

```php
define('VERTA_AMAZON_APPLICATION_ID', 'Amazon uygulama ID');
define('VERTA_AMAZON_LWA_CLIENT_ID', 'LWA Client ID');
define('VERTA_AMAZON_LWA_CLIENT_SECRET', 'LWA Client Secret');
define('VERTA_AMAZON_TOKEN_KEY', 'Sunucuda oluşturulmuş rastgele token şifreleme anahtarı');
// Taslak SP-API uygulamasını test ederken isteğe bağlı:
define('VERTA_AMAZON_DRAFT', true);
```

Amazon uygulama bilgileri ayarlanana kadar bağlantı düğmesi devre dışı kalır. Kullanıcı düğmeye bastığında Seller Central izin ekranına yönlendirilir; WordPress dönüşünde kullanıcı oturumu ve tek kullanımlık `state` doğrulanır, ardından yetkilendirme kodu sunucuda tokena çevrilir. Her kullanıcı yalnızca kendi WordPress hesabına bağlı Amazon bağlantı durumunu görür. “Bağlantıyı kaldır” saklanan tokenı siler; Amazon tarafındaki izni ayrıca Seller Central → Manage Your Apps bölümünden iptal edin.

Bu sürüm hesap yetkilendirmesini ve güvenli token saklamayı kurar; Amazon ürün/stok verisini çekme ve stok ekranına aktarma henüz dahil değildir. Canlı stok senkronizasyonu için SP-API envanter uç noktası ve hangi stok türlerinin (FBA, satıcı gönderimli veya ikisi) gösterileceği ayrıca tamamlanmalıdır. Amazon herkese açık uygulama kaydı/yetkileri de Amazon tarafından onaylanmalıdır.
