# 🩺 Joplin Auto-Tagger — Proje Sağlık Raporu

**Son ölçüm:** 2026-11-09 (önceki ölçüm 2026-10-25)
**Yöntem:** kapılar gerçekten koşturuldu (`tsc --noEmit`, `build`, `dist`, `gitleaks`, `npm ci --dry-run`, CI `gh run list`, gateway canlı istek), tahmin yok.

---

## Sağlık Puanı: 77/100 🟡 (25.10: 78 → **−1**)

| Kriter | Puan | Önceki | Gerekçe |
|--------|------|--------|---------|
| Dokümantasyon | 17/20 | 17 | README merkezi gateway'i anlatıyor; TRACKER/HEALTH 09.11'de hizalandı. LÂKİN CHANGELOG'da 1.1.0 yok, `App.tsx:39-40` yorumu hâlâ "Gemini/HF" diyor |
| Kod Kalitesi | 17/20 | 17 | `strict: true`, 0 hata, ölü kod/boş catch yok. `onStart` 232 → **219 satır** (pivot küçülttü, hâlâ >50). `parseTags` normalizasyon (lowercase/hyphen/dedup) yapmıyor |
| Test Coverage | 5/15 | 5 | **Hâlâ 0 test**, `test` script yok; CI yalnız typecheck+build+dist |
| Git Sağlığı | 12/15 | 14 | mode-churn bitti. LÂKİN **03.11 pivotu commit edilmemiş** (3 M + 1 untracked), yerel = origin `b922e9f` |
| Yayın Durumu | 10/10 | 10 | npm 1.0.6 + GitHub Release + `.jpl` (2,0 MB) üretiliyor |
| Altyapı | 10/10 | 10 | Webpack 5.107.2 + TS + CI (typecheck/build/dist) yeşil; gitleaks CLI 24 commit temiz |
| Bakım | 6/10 | 5 | Pivot yarım ve sürüm artmadı; son yayın 2026-01. Gateway canlı ve uçtan uca yanıt veriyor (+1) |

---

## Güçlü Yanlar 💪

- **Yayınlanmış npm paketi**: `@cenktekin2008/joplin-plugin-ai-tag-suggester` v1.0.6 (scoped) + eski scopesuz paket.
- **Merkezi LLM**: Gemini/OpenRouter doğrudan çağrıları `src/llmClient.ts` üzerinden gateway'e (`127.0.0.1:7799`, proje `joplin-auto-tagger`) taşındı; canlı istekte `deepseek/deepseek-v4.1-flash` geçerli JSON döndü. Plugin içinde API anahtarı tutulmuyor.
- **Temiz tip kapısı**: `tsc --noEmit` strict modda 0 hata.
- **Tekrarlayan derleme**: `npm run build` / `npm run dist` exit 0, `publish/*.jpl` üretiliyor.
- **Gizlilik altyapısı**: pre-commit/pre-push secret taraması + GitHub Actions secret scan (pinlenmiş gitleaks CLI).
- **Anahtar güvenliği**: API anahtarları artık gateway'de (`secrets.json`); Joplin ayarlarında anahtar yok.

---

## Riskler ⚠️

| Risk | Seviye | Detay |
|------|--------|-------|
| **Test yok** | 🔴 | Davranış tamamen elle doğrulamaya bağlı; `parseTags`/prompt mantığı regresyona açık |
| **Commit edilmemiş pivot** | 🔴 | 03.11 gateway değişikliği 6 gündür ağaçta; push edilmedi → CI bu kodu hiç görmedi |
| **Joplin'de hiç denenmedi** | 🟡 | Kurulu `.jpl` = 04.01.2026 eski build; yeni gateway sürümü Joplin'de açılmadı |
| **Tek nokta bağımlılık: gateway** | 🟡 | Gateway kapalıysa eklenti etiket üretemez; adres sabit `127.0.0.1:7799` |
| **Joplin Plugin Repo'da yok** | 🟡 | `manifests/com.cenktekin.ai-tag-suggester.json` → 404 |
| **`onStart` monoliti** | 🟡 | 219 satır, 4+ sorumluluk; 50 satır kuralını aşıyor |
| **`api/types.ts` (869 satır)** | 🟡 | Joplin API otomatik üretimi, elle güncelleniyor |
| **TypeScript 4.9** | 🟡 | TS 5.x değil; ts-loader ile uyum nedeniyle ertelenebilir |

---

## Öneriler 🎯

| # | Öneri | Öncelik |
|---|-------|---------|
| 1 | Pivotu kapat: lock hizala + sürüm 1.1.0 + CHANGELOG + commit/push, sonra `.jpl`'i Joplin'e kur | Yüksek |
| 2 | `parseTags`/`normalizeTags` + `buildPrompt` için vitest ile ≥15 test, CI'a `npm test` | Yüksek |
| 3 | `onStart` bölme: settings / message handlers / suggest akışı | Orta |
| 4 | Joplin Plugin Repo başvurusu (1.1.0 release sonrası) | Orta |
| 5 | TypeScript + loader zincirini birlikte yükselt | Düşük |

---

## Detaylar

- **Proje:** joplin-plugin-ai-tag-suggester v1.0.6 (pivot 1.1.0 olarak yayınlanmayı bekliyor)
- **Lisans:** MIT
- **ID:** `com.cenktekin.ai-tag-suggester`
- **Dil:** TypeScript (TSX), React 18
- **Kaynak:** ~700 satır (`src/`) + 869 satır (`api/types.ts`)
- **Joplin min:** v2.10
- **Build:** Webpack 5 + ts-loader
- **LLM:** Merkezi gateway (`127.0.0.1:7799`, proje `joplin-auto-tagger`); sağlayıcı/model Karargah'tan
- **Dağıtım:** npm (scoped) + GitHub Releases
