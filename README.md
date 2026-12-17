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
