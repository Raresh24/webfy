# Webfy — platformă de creat și publicat site-uri — Design

Data: 2026-12-03 · Autori: Rares + Claude · Status: draft, așteaptă aprobare

## 1. Intenție și de ce

O platformă web în care Rares și câțiva prieteni își construiesc site-uri direct în browser, într-un editor vizual pe secțiuni, și le publică cu un click pe un subdomeniu propriu (`nume.<domeniu-platformă>`).

De ce: în primul rând e o piesă de portofoliu. Trebuie să arate profesionist, să fie stabilă în demo și să aibă o arhitectură curată, ușor de explicat. Dacă iese bine, poate fi extinsă la utilizatori reali mai târziu, dar asta **nu** e un obiectiv acum.

Utilizatori v1: Rares + prieteni (sub ~20 de conturi), invitați manual.

## 2. Obiective

- Editor vizual pe **secțiuni** (varianta A): o pagină = listă ordonată de secțiuni; fiecare secțiune are un tip, câteva variante de design și conținut editabil.
- Site-uri cu **mai multe pagini**, navigație, galerii, formulare: de la landing page de o pagină la portofoliu complet.
- Previzualizare live în editor, cu comutare desktop / tabletă / telefon.
- **Publicare cu un click** → site static, rapid, pe `slug.<domeniu>`, cu HTTPS.
- Istoric de publicări + **rollback** la o versiune anterioară.
- Teme globale (paletă, pereche de fonturi, rotunjiri, spațiere) aplicate pe tot site-ul.
- Șabloane de pornire (3–5) ca un site nou să nu înceapă gol.
- Formulare de contact funcționale: trimiterile apar în dashboard.
- Arhitectură care permite trecerea ulterioară spre varianta C (elemente libere în interiorul secțiunilor) fără rescriere.

## 3. Non-obiective (v1)

- Pânză liberă / drag oriunde (varianta B).
- Upload de cod sau deploy din GitHub (ca Vercel).
- Domenii proprii ale utilizatorilor (ulterior, prin Cloudflare for SaaS).
- Plăți, abonamente, e-commerce, blog/CMS cu articole.
- Moderare, anti-abuz, scalare pentru public larg.
- Colaborare în timp real pe același site.
- Funcții AI.

## 4. Anti-obiective (eșec chiar dacă „merge tehnic”)

- Site-uri publicate care arată stricat pe telefon.
- Funcții de editor începute și lăsate pe jumătate. Mai bine mai puține și șlefuite.
- Site-uri publicate lente (trebuie să fie HTML/CSS static, JS minim).
- Pierderea muncii (fără autosave / fără undo).
- Cost lunar peste ~10 €.

## 5. Constrângeri

- Rares e relativ nou la unelte de developer; Claude scrie majoritatea codului. Setup-ul trebuie să fie scriptat și documentat pas cu pas.
- Buget: ~0–10 €/lună + un domeniu (~10–15 €/an).
- Cont Cloudflare al lui Rares. Claude nu poate crea conturi sau introduce parole; Rares face pașii de cont, Claude îl ghidează.
- Codul stă într-un repo GitHub (e piesă de portofoliu, deci repo public cu README bun).

## 6. Abordări considerate (pentru editor)

| | Abordare | Compromis |
|---|---|---|
| **A** ✅ | **Pe secțiuni**: listă de secțiuni cu variante + temă globală | Arată mereu bine, responsive automat, se poate face foarte bine; libertate mai mică |
| B | Pânză liberă (Wix/Framer) | Spectaculos, dar se strică pe mobil, de câteva ori mai mult de lucru, greu de făcut bine |
| C | Hibrid: secțiuni + grid liber în interior | Compromis bun, dar mai mult de lucru decât A |

**Ales: A**, de Rares, la recomandarea lui Claude. Modelul de date e gândit să permită trecerea spre C mai târziu.

Platforma de hosting (decizia lui Claude): **Cloudflare** (Workers + R2 + D1). Pentru volumul ăsta e gratuit, are HTTPS și subdomenii wildcard și un singur furnizor. Alternativa VPS + Coolify a fost respinsă: costă lunar și e mai multă administrare de server, fără câștig la scara asta.

## 7. Arhitectură (decizii Claude)

```
 Browser (editor React)  ──API──▶  Worker "api"  ──▶ D1 (conturi, site-uri, pagini, deploy-uri, formulare)
                                      │          └─▶ R2 (imagini, HTML publicat)
 Vizitator ──▶ slug.domeniu ──▶ Worker "sites" ──▶ R2: sites/{siteId}/deploys/{deployId}/...
```

- **Monorepo** (pnpm workspaces), TypeScript peste tot:
  - `apps/editor`: React + Vite, dashboard și editor (servit ca static pe Cloudflare).
  - `apps/api`: Cloudflare Worker (Hono): auth, CRUD site-uri, upload imagini, publicare, formulare.
  - `apps/sites`: Cloudflare Worker care servește site-urile publicate după subdomeniu.
  - `packages/schema`: tipurile documentului de site + validare (Zod).
  - `packages/renderer`: componentele secțiunilor. Aceleași componente randează previzualizarea din editor **și** HTML-ul static la publicare, ca ce vezi să fie exact ce se publică.
- **Documentul de site** (JSON, salvat în D1):
  `Site { id, slug, name, theme, pages: Page[] }` · `Page { id, slug, title, seo, sections: Section[] }` · `Section { id, type, variant, props, style? }`.
  Pentru calea spre C: `props` poate conține mai târziu o listă de `elements`.
- **Publicare**: API-ul ia documentul → `renderer` generează HTML + un CSS per site (fără framework la runtime, JS doar pentru galerie/lightbox, meniu mobil, formular) → urcă în R2 sub un `deployId` nou → mută pointerul „deploy activ”. Rollback = mutarea pointerului.
- **Imagini**: redimensionate și comprimate în browser înainte de upload (WebP, mai multe lățimi pentru `srcset`), stocate în R2. Fără serviciu plătit de imagini.
- **Auth**: email + parolă (hash PBKDF2 în Worker), înregistrare doar cu **cod de invitație**. Sesiune prin cookie httpOnly.
- **Formulare**: site-ul publicat trimite la `api/forms/{siteId}` → salvat în D1 → vizibil în dashboard. Protecție de bază: honeypot + rate limit.

## 8. Experiența în editor

```
┌──────────────┬───────────────────────────────────┬──────────────┐
│ Pagini       │   [🖥 💻 📱]   previzualizare live  │ Inspector    │
│  • Acasă     │                                   │  Varianta: ▾ │
│  • Galerie   │   ┌─────────── Hero ───────────┐  │  Titlu: ___  │
│  • Contact   │   │  text editabil direct       │  │  Imagine: 🖼  │
│ Secțiuni     │   └─────────────────────────────┘  │  Fundal: ▾   │
│  ≡ Hero      │   ┌────────── Galerie ──────────┐  │              │
│  ≡ Galerie   │   └─────────────────────────────┘  │ Temă globală │
│  + Adaugă    │                                   │              │
└──────────────┴───────────────────────────────────┴──────────────┘
                [Undo] [Redo]  Salvat ✓        [Publică ▸]
```

- Secțiuni reordonate prin drag în lista din stânga; text editat direct în previzualizare sau în inspector.
- Autosave + undo/redo.
- Buton „Publică” → link-ul site-ului + istoric de versiuni.

**Biblioteca de secțiuni v1** (fiecare cu 2–3 variante): Navigație, Hero, Text, Text + imagine, Galerie (grid / masonry / carusel, cu lightbox), Carduri/caracteristici, Citate/testimoniale, Formular de contact, Call-to-action, Video încorporat (YouTube/Vimeo), Subsol.

**Dashboard**: lista site-urilor, „Site nou” din șablon, istoric publicări + rollback, trimiteri de formular, setări site (nume, slug, favicon, SEO de bază).

## 9. Ordinea de livrare (fiecare pas e demonstrabil)

1. Fundație: repo, monorepo, schema, deploy pe Cloudflare, auth cu invitații.
2. Renderer + 4 secțiuni de bază + publicare statică pe subdomeniu (primul site live).
3. Editorul: layout, inspector, previzualizare responsive, drag, autosave, undo.
4. Restul secțiunilor, galerii, imagini, multi-pagină, teme.
5. Formulare, istoric și rollback, șabloane, SEO, finisaj vizual, README de portofoliu.

### Decizii Claude după review

- Un singur domeniu: `app.<domeniu>` = dashboard + editor, `api.<domeniu>` = API, `*.<domeniu>` = site-uri publicate. Slug-urile `app`, `api`, `www`, `admin`, `mail` sunt rezervate. Cookie-urile de sesiune sunt host-only pe `app`/`api`, ca site-urile publicate să nu le poată citi. CORS: formularele publicate trimit către `api` de pe orice subdomeniu, doar pe ruta de formulare.
- Editorul e gândit pentru desktop. Pe telefon dashboard-ul merge, dar editarea nu e prioritate.
- Documentul de site are un câmp `version` pentru migrări viitoare.
- Codurile de invitație le generează Rares dintr-o comandă/pagină de admin.
- Dacă limitele gratuite Cloudflare devin strâmte: Workers Paid, 5 $/lună (încape în buget).

## 10. Lăsat la latitudinea constructorului

Biblioteci exacte (drag-and-drop, editare de text, iconițe), structura internă a fișierelor, designul vizual concret al fiecărei variante de secțiune, nume de tabele, detaliile testelor.

## 11. Decizii Rares (după review)

- **Nume: Webfy.** Domeniul nu e cumpărat încă. Rares îl cumpără și îl adaugă în contul lui Cloudflare înainte de pasul 2 (primul site publicat). Disponibilitatea extensiei (.com / .app / .site etc.) se verifică la cumpărare. Până atunci folosim un domeniu provizoriu în config, ușor de înlocuit.
- **Limba: engleză** pentru interfață, șabloane, texte implicite, README. Fără sistem de traduceri în v1.
- **Fără termen.** Prioritatea e calitatea; pașii din secțiunea 9 se livrează în ordine, fiecare terminat și șlefuit înainte de următorul.
- **Vizitatorii portofoliului pot încerca editorul singuri.** Asta adaugă un **mod demo** (decizii Claude pentru cum):
  - Buton „Try the editor” pe pagina de start → creează un spațiu de lucru de musafir, fără cont (sesiune anonimă).
  - Musafirul poate construi și publica, dar doar pe `demo-<id>.<domeniu>`, cu un banner mic „Made with Webfy · demo” și `noindex`.
  - Tot ce creează un musafir se șterge automat după 24h (Cron Trigger în Worker).
  - Limite: 1 site, max ~5 pagini, ~20 imagini mici, câteva publicări pe oră; Cloudflare Turnstile (gratuit) pe crearea sesiunii demo; formularele din site-urile demo nu trimit nimic real.
  - Conturile reale (Rares + prieteni) rămân doar cu cod de invitație.
  - Modul demo intră în pasul 1 (auth) și pasul 2 (publicare), nu e lipit la final.
