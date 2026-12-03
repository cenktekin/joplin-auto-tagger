# PROJECT TRACKER — AI Tag Suggester

## Durum Özeti

| Alan | Durum |
|------|-------|
| **Son Sürüm** | **v1.1.0** (commit edildi, npm/GitHub release bekliyor) · npm'de yayında olan: v1.0.6 |
| **npm (scoped)** | ✅ `@cenktekin2008/joplin-plugin-ai-tag-suggester` 1.0.6 — bakımı yapılan paket |
| **npm (scopesuz)** | ⚠️ `joplin-plugin-ai-tag-suggester` 1.0.6 — bakımı yok; `deprecate` **henüz çalıştırılmadı** |
| **Joplin Plugin Repo** | ❌ Listede değil (2026-11-09 doğrulandı: `manifests/com.cenktekin.ai-tag-suggester.json` → 404) |
| **GitHub Release** | ✅ v1.0.6 (`.jpl` asset mevcut) · v1.1.0 tag/release **yok** |
| **Test** | ✅ 30 vitest testi · `npm test` CI'da (Build + Release) |
| **LLM erişimi** | ✅ Merkezi gateway (`127.0.0.1:7799`, proje `joplin-auto-tagger`); v1.1.0 olarak commit edildi. Joplin smoke (N3) **hâlâ yapılmadı** |
| **Joplin'de kurulu sürüm** | ⚠️ 04.01.2026 tarihli ESKİ build (Gemini yolu); yeni `.jpl` kurulmadı |

## Tamamlanan Görevler

- [2026-12-03] İCRA turu: v1.1.0 pivotu commit+push (`b779388`) · test altyapısı 0→30 test + CI adımı (`9b60c6e`) · `onStart` 219→84 satır, 5 modül (`88272a4`) · sha256 LRU önbellek + 10 test (`671dbb2`) · CI Build + Secret Scan 3 koşu yeşil · skor 77→89.
- [2026-11-09] 2 haftalık kontrol: typecheck 0 hata · build/dist exit 0 · gitleaks 24 commit temiz · CI son 2 koşu yeşil · gateway canlı (`deepseek/deepseek-v4.1-flash`) · plugin repo manifest 404 doğrulandı.
- [2026-11-09] PUBLIC repo gizlilik ihlali düzeltildi: `src/llmClient.ts` hata mesajı ve `README.md` kurulum notundaki mutlak dosya yolu kaldırıldı.
- [2026-11-03] Gemini/OpenRouter doğrudan çağrıları tek `src/llmClient.ts` üzerinden merkezi gateway'e taşındı; Joplin ayarlarından sağlayıcı/anahtar alanları kaldırıldı (commit edilmedi).
- [2026-10-25] Git hijyeni: 66 dosyalık mode-churn (100755 → 100644) kalıcı düzeltildi, `.gitattributes` eklendi.
- [2026-10-25] Ölü kod temizlendi: 0 baytlık `src/webview/constants.ts`, kullanılmayan `fs`/`path` import'ları.
- [2026-10-25] Boş `catch` blokları gerekçeli `console.warn` ile dolduruldu.
- [2026-10-25] `geminiApiKey` ayarı `secure: true` yapıldı (OpenRouter anahtarıyla tutarlı).
- [2026-10-25] `tsconfig` → `strict: true` + `npm run typecheck` + CI adımı.
- [2026-10-25] Mevcut etiketler prompt'a dahil edildi — tekrar eden öneri engellendi.
- [2026-10-25] Eski/çelişkili artefaktlar `archive/` altına alındı (eski `com.joplin.AutoTag` manifestosu, 1.0.2 tarball, pnpm lock/workspace).
- [2026-03-30] v1.0.6 npmjs.com'a publish edildi (joplin-plugin-ai-tag-suggester, scopesuz).
- [2026-03-30] İki ayrı npm hesabı/paketi sorunu tespit edildi ve çözümü uygulandı.

## Alınan Kararlar

- [2026-11-09] Gateway pivotu **ayrı sürüm (1.1.0)** olarak yayınlanacak; npm'deki 1.0.6 dokunulmadan kalacak.
- [2026-11-03] LLM erişimi **merkezi gateway** üzerinden; plugin içinde API anahtarı tutulmaz, sağlayıcı/model Karargah'tan seçilir.
- [2026-10-25] Paket yöneticisi **npm** (tek lockfile: `package-lock.json`); pnpm dosyaları arşivlendi. CI `npm ci` ile tutarlı.
- [2026-10-25] Depo **PUBLIC**; `NEXT_ACTIONS.md` yerel `.git/info/exclude`'ta tutulur, iç yollar commit edilmez.
- [2026-10-25] `archive/` derleme kapsamı dışında (`tsconfig.exclude`) — arşiv kodu tip kapısını kıramaz.
- [2026-03-30] Joplin plugin yayınlama için `cenktekin` hesabı (scopesuz paket) kullanılacak.
- [2026-03-30] Publish öncesi package.json name scopesuz'a çevrilecek, publish sonrası geri alınacak.

## İleride Yapılacaklar (Backlog)

- [ ] **P0** Pivotu kapat: lock hizala (`npm install --package-lock-only`) + sürüm 1.1.0 + CHANGELOG + commit/push.
- [ ] Gerçek Joplin smoke: yeni `.jpl`'i kur, 5 adımı elle doğrula (panel, 5 etiket, F1 tekrar yok, Apply, gateway kapalıyken hata).
- [ ] Test altyapısı: vitest + `parseTags` / `normalizeTags` / `buildPrompt`; CI'a `npm test`. Şu an 0 test.
- [ ] `onStart` monolitini (219 satır) parçala: `settings` / `messaging` / `suggest` / `index`.
- [ ] Joplin Plugin Repo'ya başvuru (1.1.0 release sonrası).
- [ ] Scopesuz npm paketini `npm deprecate` ile işaretle (09.11'de hâlâ yapılmadı).
- [ ] Publish workflow otomasyonu (script).

---
*Son Güncelleme: 2026-11-09*
