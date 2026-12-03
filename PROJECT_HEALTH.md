# 🩺 Joplin Auto-Tagger — Proje Sağlık Raporu

**Son ölçüm:** 2026-12-03 (önceki ölçüm 2026-11-09)
**Yöntem:** kapılar gerçekten koşturuldu (`tsc --noEmit`, `npm test`, `build`, `dist`, `gitleaks`, CI `gh run list`, gateway canlı istek + gerçek model çıktısı), tahmin yok.

---

## Sağlık Puanı: 89/100 🟢 (09.11: 77 → **+12**)

| Kriter | Puan | Önceki | Gerekçe |
|--------|------|--------|---------|
| Dokümantasyon | 19/20 | 17 | v1.1.0 CHANGELOG'a girdi, README gateway'i anlatıyor, bayat "Gemini/HF" yorumu ve `gemini` keyword'ü temizlendi |
| Kod Kalitesi | 19/20 | 17 | `onStart` 219 → **84 satır**, tüm fonksiyonlar <50, dosyalar <400 (N2 kapandı). `parseTags` artık normalize ediyor |
| Test Coverage | 12/15 | 5 | 0 → **30 test**, `npm test` CI'da (Build + Release). Kırmızı test kanıtlandı. Eksik: `completeJson` gaxios mock'u |
| Git Sağlığı | 15/15 | 12 | 03.11 pivotu commit edildi (`b779388`), ağaç temiz, yerel = origin |
| Yayın Durumu | 8/10 | 10 | v1.1.0 commit edildi ama **npm publish + GitHub release + tag yok** |
| Altyapı | 10/10 | 10 | typecheck/test/build/dist yeşil; CI Build + Secret Scan yeşil (3 koşu) |
| Bakım | 6/10 | 6 | Pivot kapandı (+2), Joplin'de hâlâ denenmedi (−2). Son npm yayını 2026-01 |

---

## Güçlü Yanlar 💪

- **Yayınlanmış npm paketi**: `@cenktekin2008/joplin-plugin-ai-tag-suggester` v1.0.6 (scoped) — v1.1.0 kod olarak hazır, publish bekliyor.
- **Merkezi LLM**: Tüm etiket üretimi `src/llmClient.ts` → gateway (`127.0.0.1:7799`, proje `joplin-auto-tagger`). Canlı istek: `deepseek/deepseek-v4.1-flash`, geçerli JSON. Plugin içinde API anahtarı yok.
- **Test güvenliği**: 30 vitest testi, ağ çağrısı yok; `npm test` her push'ta CI'da koşuyor.
- **Modüler yapı**: `settings` / `suggest` / `notePanel` / `messaging` / `panelState` + 84 satırlık `index.ts`.
- **Sonuç önbelleği**: sha256 anahtarlı 50 girişli LRU → aynı notta ikinci istek gateway'e gitmiyor.
- **Temiz tip kapısı**: `tsc --noEmit` strict modda 0 hata.
- **Tekrarlayan derleme**: `npm run build` / `npm run dist` exit 0, `publish/*.jpl` üretiliyor.
- **Gizlilik altyapısı**: pre-commit/pre-push secret taraması + GitHub Actions secret scan (pinlenmiş gitleaks CLI).
- **Anahtar güvenliği**: API anahtarları artık gateway'de (`secrets.json`); Joplin ayarlarında anahtar yok.

---

## Riskler ⚠️

| Risk | Seviye | Detay |
|------|--------|-------|
| **Joplin'de hiç denenmedi** | 🔴 | Kurulu `.jpl` = 04.01.2026 eski Gemini build. Yeni 1.1.0 paketi kurulmadı → N3 smoke açık |
| **Tek nokta bağımlılık: gateway** | 🟡 | Gateway kapalıysa etiket üretilemez; adres sabit `127.0.0.1:7799`. Hata mesajı görünür (test edildi) |
| **npm/GitHub release yok** | 🟡 | v1.1.0 kod olarak hazır ama tag/release/publish yapılmadı |
| **Joplin Plugin Repo'da yok** | 🟡 | `manifests/com.cenktekin.ai-tag-suggester.json` → 404 |
| **`completeJson` mock'suz** | 🟡 | Hata yolları (timeout/4xx/boş yanıt) dâhil test edilmedi |
| **`api/types.ts` (869 satır)** | 🟡 | Joplin API otomatik üretimi, elle güncelleniyor |
| **TypeScript 4.9** | 🟡 | TS 5.x değil; ts-loader ile uyum nedeniyle ertelenebilir |

---

## Öneriler 🎯

| # | Öneri | Öncelik |
|---|-------|---------|
| 1 | `.jpl`'i Joplin'e kur, N3 5 adımlı smoke'u yap | Yüksek |
| 2 | `completeJson` için gaxios mock'lu hata yolu testleri | Yüksek |
| 3 | v1.1.0 tag + GitHub release + `npm publish` | Orta |
| 4 | Joplin Plugin Repo başvurusu (release sonrası) | Orta |
| 5 | `npm deprecate joplin-plugin-ai-tag-suggester` | Düşük |
| 6 | TypeScript + loader zincirini birlikte yükselt | Düşük |

---

## Detaylar

- **Proje:** joplin-plugin-ai-tag-suggester **v1.1.0** (npm'de yayında olan: v1.0.6)
- **Lisans:** MIT
- **ID:** `com.cenktekin.ai-tag-suggester`
- **Dil:** TypeScript (TSX), React 18
- **Kaynak:** `src/` 7 modül (~360 satır) + `tests/` 2 dosya (30 test) + 869 satır (`api/types.ts`)
- **Joplin min:** v2.10
- **Build:** Webpack 5 + ts-loader
- **LLM:** Merkezi gateway (`127.0.0.1:7799`, proje `joplin-auto-tagger`); sağlayıcı/model Karargah'tan
- **Dağıtım:** npm (scoped) + GitHub Releases
