/* =====================================================================
   SCRIPT.JS — Le moteur du calendrier
   Pas besoin de toucher à ce fichier pour changer les lettres :
   tout se règle dans lettres.js
   ===================================================================== */
(function () {
  "use strict";

  const $ = (sel) => document.querySelector(sel);
  const CLE_STOCKAGE = "avent-poudlard-ouvertes-" + CONFIG.annee;
  const MOIS = ["janvier", "février", "mars", "avril", "mai", "juin", "juillet",
                "août", "septembre", "octobre", "novembre", "décembre"];

  let ouvertes = new Set(JSON.parse(localStorage.getItem(CLE_STOCKAGE) || "[]"));
  let jourCourant = null;
  let etape = "ferme"; // ferme | arrivee | attente | ouverture | lecture
  let minuteurs = [];

  /* ---------- Outils ---------- */
  function aleatoire(graine) { // générateur pseudo-aléatoire reproductible
    return function () {
      graine = (graine * 9301 + 49297) % 233280;
      return graine / 233280;
    };
  }

  function nuance(hex, facteur) { // éclaircit (>1) ou assombrit (<1) une couleur
    const n = parseInt(hex.replace("#", ""), 16);
    const c = [(n >> 16) & 255, (n >> 8) & 255, n & 255].map((v) =>
      Math.max(0, Math.min(255, Math.round(facteur > 1 ? v + (255 - v) * (facteur - 1) : v * facteur))));
    return "rgb(" + c.join(",") + ")";
  }

  function attendre(ms, fn) { minuteurs.push(setTimeout(fn, ms)); }
  function annulerMinuteurs() { minuteurs.forEach(clearTimeout); minuteurs = []; }

  /* ---------- Le sceau de cire (dessin SVG) ---------- */
  let compteurSceau = 0;
  function sceauSVG(lettre, couleur) {
    const id = "s" + (compteurSceau++);
    const hasard = aleatoire(7);
    const pts = [];
    const n = 26;
    for (let i = 0; i < n; i++) {
      const a = (i / n) * Math.PI * 2;
      const r = 44 + (hasard() - 0.5) * 7;
      pts.push([50 + Math.cos(a) * r, 50 + Math.sin(a) * r]);
    }
    // contour arrondi et irrégulier, comme de la cire coulée
    let d = "";
    for (let i = 0; i < n; i++) {
      const p = pts[i], q = pts[(i + 1) % n];
      const m = [(p[0] + q[0]) / 2, (p[1] + q[1]) / 2];
      d += (i === 0 ? "M" + m[0].toFixed(1) + "," + m[1].toFixed(1) : "") +
           " Q" + q[0].toFixed(1) + "," + q[1].toFixed(1) + " " +
           ((q[0] + pts[(i + 2) % n][0]) / 2).toFixed(1) + "," + ((q[1] + pts[(i + 2) % n][1]) / 2).toFixed(1);
    }
    d += " Z";
    const clair = nuance(couleur, 1.35), fonce = nuance(couleur, 0.55), tresFonce = nuance(couleur, 0.35);
    return `
<svg viewBox="0 0 100 100" xmlns="http://www.w3.org/2000/svg">
  <defs>
    <radialGradient id="${id}g" cx="35%" cy="30%" r="75%">
      <stop offset="0%" stop-color="${clair}"/>
      <stop offset="55%" stop-color="${couleur}"/>
      <stop offset="100%" stop-color="${fonce}"/>
    </radialGradient>
    <radialGradient id="${id}c" cx="60%" cy="65%" r="60%">
      <stop offset="0%" stop-color="${nuance(couleur, 0.8)}"/>
      <stop offset="100%" stop-color="${fonce}"/>
    </radialGradient>
  </defs>
  <path d="${d}" fill="url(#${id}g)"/>
  <circle cx="50" cy="50" r="31" fill="url(#${id}c)"/>
  <circle cx="50" cy="50" r="31" fill="none" stroke="${tresFonce}" stroke-width="2"/>
  <circle cx="50" cy="50" r="35" fill="none" stroke="${clair}" stroke-width=".8" opacity=".5"/>
  <text x="51" y="52" text-anchor="middle" dominant-baseline="central"
        font-family="Cinzel Decorative, Cinzel, Georgia, serif" font-weight="700" font-size="38"
        fill="${clair}" opacity=".55">${lettre}</text>
  <text x="50" y="51" text-anchor="middle" dominant-baseline="central"
        font-family="Cinzel Decorative, Cinzel, Georgia, serif" font-weight="700" font-size="38"
        fill="${tresFonce}">${lettre}</text>
  <ellipse cx="34" cy="28" rx="10" ry="5" fill="#fff" opacity=".18" transform="rotate(-30 34 28)"/>
</svg>`;
  }

  /* ---------- Disponibilité d'une case ---------- */
  // Une case s'ouvre à partir de 00h00 le jour J (heure de l'appareil).
  function estDisponible(jour) {
    if (CONFIG.modeTest) return true;
    const dateCase = new Date(CONFIG.annee, CONFIG.mois - 1, jour, 0, 0, 0);
    return new Date() >= dateCase;
  }

  function estAujourdhui(jour) {
    const n = new Date();
    return n.getFullYear() === CONFIG.annee && n.getMonth() === CONFIG.mois - 1 && n.getDate() === jour;
  }

  const CADENAS = '<svg viewBox="0 0 24 24" fill="currentColor" aria-hidden="true"><path d="M12 2a5 5 0 0 0-5 5v3H6a2 2 0 0 0-2 2v8a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-8a2 2 0 0 0-2-2h-1V7a5 5 0 0 0-5-5zm-3 8V7a3 3 0 0 1 6 0v3z"/></svg>';

  /* ---------- Construction de la page ---------- */
  function construire() {
    document.documentElement.style.setProperty("--cire", CONFIG.couleurSceau);
    $("#titre").textContent = CONFIG.titre;
    $("#sous-titre").textContent = CONFIG.sousTitre;
    document.title = CONFIG.titre;

    // Ordre des cases : 1 à 24 (ou mélangé si CONFIG.melangerCases = true)
    let jours = Array.from({ length: 24 }, (_, i) => i + 1);
    if (CONFIG.melangerCases) {
      const hasard = aleatoire(CONFIG.annee);
      for (let i = jours.length - 1; i > 0; i--) {
        const j = Math.floor(hasard() * (i + 1));
        [jours[i], jours[j]] = [jours[j], jours[i]];
      }
    }

    const abrege = MOIS[CONFIG.mois - 1].slice(0, 3) + ".";
    const grille = $("#calendrier");
    grille.innerHTML = "";
    jours.forEach((jour, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "case" + (jour === 24 ? " noel" : "");
      btn.dataset.jour = jour;
      btn.style.setProperty("--delai", (index * 0.035) + "s");
      btn.innerHTML = `<span class="case-num">${jour}</span><span class="case-mois">${abrege}</span><span class="case-etat"></span>`;
      btn.addEventListener("click", () => clicCase(btn, jour));
      grille.appendChild(btn);
    });
    rafraichirCases();

    // Sceau de l'enveloppe (entier + 2 moitiés découpées en CSS)
    const svg = sceauSVG(CONFIG.initialeSceau, CONFIG.couleurSceau);
    document.querySelectorAll(".sceau-entier, .sceau-moitie").forEach((m) => (m.innerHTML = svg));
    $(".lettre-sceau").innerHTML = sceauSVG(CONFIG.initialeSceau, CONFIG.couleurSceau);
  }

  function rafraichirCases() {
    document.querySelectorAll(".case").forEach((btn) => {
      const jour = +btn.dataset.jour;
      const etat = btn.querySelector(".case-etat");
      btn.classList.remove("verrouillee", "ouverte", "aujourdhui");
      btn.querySelectorAll(".mini-sceau, .badge").forEach((e) => e.remove());

      if (estAujourdhui(jour)) {
        const b = document.createElement("span");
        b.className = "badge";
        b.textContent = "Aujourd'hui";
        btn.appendChild(b);
      }

      let libelle;
      if (ouvertes.has(jour)) {
        btn.classList.add("ouverte");
        libelle = "Relire";
        etat.textContent = libelle;
        const s = document.createElement("span");
        s.className = "mini-sceau";
        s.innerHTML = sceauSVG(CONFIG.initialeSceau, CONFIG.couleurSceau);
        btn.appendChild(s);
      } else if (!estDisponible(jour)) {
        btn.classList.add("verrouillee");
        libelle = "Scellée";
        etat.innerHTML = CADENAS + libelle;
      } else {
        if (estAujourdhui(jour)) btn.classList.add("aujourdhui");
        libelle = "À ouvrir";
        etat.textContent = libelle;
      }
      btn.setAttribute("aria-label", jour + " " + MOIS[CONFIG.mois - 1] + " : " + libelle);
    });
    const total = ouvertes.size;
    $("#compteur").textContent = "✉ " + total + " / 24 lettre" + (total > 1 ? "s" : "") + " ouverte" + (total > 1 ? "s" : "");
  }
  /* ---------- Clic sur une case ---------- */
  function clicCase(btn, jour) {
    if (!estDisponible(jour)) {
      btn.classList.remove("secoue");
      void btn.offsetWidth;
      btn.classList.add("secoue");
      afficherToast("Patience, jeune sorcier ! Cette lettre arrivera le " +
                    jour + " " + MOIS[CONFIG.mois - 1] + ".");
      return;
    }
    etincelles(btn);
    ouvrirScene(jour);
  }

  let minuteurToast;
  function afficherToast(msg) {
    const t = $("#toast");
    t.textContent = msg;
    t.classList.add("visible");
    clearTimeout(minuteurToast);
    minuteurToast = setTimeout(() => t.classList.remove("visible"), 2800);
  }

  /* ---------- La scène : enveloppe -> lettre ---------- */
  const enveloppe = $("#enveloppe");
  const scene = $("#scene");
  const parchemin = $("#parchemin");

  function ouvrirScene(jour) {
    jourCourant = jour;
    const lettre = LETTRES[jour] || { titre: "Lettre du " + jour, texte: "Cette lettre n'a pas encore été écrite…" };

    // On prépare le contenu
    $(".mini-titre").textContent = "Jour " + jour;
    $(".env-adresse").textContent = "Jour " + jour;
    $(".lettre-date").textContent = "Le " + jour + " " + MOIS[CONFIG.mois - 1] + " " + CONFIG.annee;
    $(".lettre-titre").textContent = lettre.titre || "";
    $(".lettre-texte").innerHTML = formater(lettre.texte || "");
    $(".lettre-signature").textContent = lettre.signature || "";
    $(".lettre-image").innerHTML = lettre.image ? `<img src="${lettre.image}" alt="">` : "";

    // Remise à zéro de l'enveloppe
    annulerMinuteurs();
    enveloppe.className = "enveloppe";
    parchemin.classList.remove("visible");
    $("#indice").style.opacity = "0";
    $(".zone-enveloppe").style.display = "";

    scene.classList.add("visible");
    scene.setAttribute("aria-hidden", "false");

    // 1. L'enveloppe arrive en volant
    etape = "arrivee";
    void enveloppe.offsetWidth;
    enveloppe.classList.add("arrivee");
    attendre(1300, () => {
      // 2. Elle bouge et attend le clic
      enveloppe.classList.remove("arrivee");
      enveloppe.classList.add("attente");
      $("#indice").style.opacity = "";
      etape = "attente";
      enveloppe.focus({ preventScroll: true });
    });
  }

  function ouvrirEnveloppe() {
    if (etape !== "attente") return;
    etape = "ouverture";
    $("#indice").style.opacity = "0";
    enveloppe.classList.remove("attente");
    etincelles($(".sceau"), 22);

    enveloppe.classList.add("brise");                                // 3. le sceau se brise
    attendre(450, () => enveloppe.classList.add("ouvert"));          // 4. le rabat s'ouvre
    attendre(1250, () => enveloppe.classList.add("sortie"));         // 5. la lettre sort
    attendre(2350, () => enveloppe.classList.add("disparait"));      // 6. l'enveloppe s'efface
    attendre(2600, () => {                                           // 7. la lettre se déplie
      $(".zone-enveloppe").style.display = "none";
      parchemin.classList.add("visible");
      parchemin.querySelector(".parchemin-contenu").scrollTop = 0;
      etape = "lecture";
      ouvertes.add(jourCourant);
      localStorage.setItem(CLE_STOCKAGE, JSON.stringify([...ouvertes]));
      rafraichirCases();
    });
  }

  function fermerScene() {
    if (etape === "ferme") return;
    annulerMinuteurs();
    etape = "ferme";
    scene.classList.remove("visible");
    scene.setAttribute("aria-hidden", "true");
    setTimeout(() => {
      parchemin.classList.remove("visible");
      enveloppe.className = "enveloppe";
    }, 400);
  }

  // Transforme le texte des lettres en paragraphes.
  // - ligne vide            -> nouveau paragraphe
  // - ligne qui commence par "—", "-", "•" ou "*" -> retour à la ligne (listes)
  // - autre retour à la ligne -> le texte continue (pour une coupure forcée : <br>)
  function formater(texte) {
    return texte.trim()
      .split(/\n\s*\n/)
      .map((p) => {
        const lignes = p.split("\n").map((l) => l.trim()).filter(Boolean);
        let html = lignes[0] || "";
        for (let i = 1; i < lignes.length; i++) {
          html += (/^[—–\-•*]/.test(lignes[i]) ? "<br>" : " ") + lignes[i];
        }
        return "<p>" + html + "</p>";
      })
      .join("");
  }

  /* ---------- Étincelles magiques ---------- */
  function etincelles(el, nombre = 14) {
    const r = el.getBoundingClientRect();
    const cx = r.left + r.width / 2, cy = r.top + r.height / 2;
    for (let i = 0; i < nombre; i++) {
      const s = document.createElement("span");
      s.className = "etincelle";
      const a = Math.random() * Math.PI * 2, dist = 40 + Math.random() * 90;
      s.style.left = cx + "px";
      s.style.top = cy + "px";
      s.style.setProperty("--dx", Math.cos(a) * dist + "px");
      s.style.setProperty("--dy", Math.sin(a) * dist + "px");
      document.body.appendChild(s);
      setTimeout(() => s.remove(), 1000);
    }
  }

  /* =====================================================================
     DÉCOR : paysage (château, montagnes, lac, forêt), étoiles, neige
     ===================================================================== */
  function paysage() {
    const h = aleatoire(11);
    const BAS = 645; // pied du château
    let s = `
<defs>
  <radialGradient id="gLune" cx="40%" cy="38%" r="65%">
    <stop offset="0" stop-color="#fffdf2"/><stop offset=".6" stop-color="#f3e9cf"/><stop offset="1" stop-color="#d6c8a0"/>
  </radialGradient>
  <radialGradient id="gHalo">
    <stop offset="0" stop-color="#fff4d6" stop-opacity=".5"/>
    <stop offset=".3" stop-color="#d8d0ff" stop-opacity=".14"/>
    <stop offset="1" stop-color="#d8d0ff" stop-opacity="0"/>
  </radialGradient>
  <linearGradient id="gMontLoin" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2d2b66"/><stop offset="1" stop-color="#18183f"/>
  </linearGradient>
  <linearGradient id="gMontProche" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#1a1b44"/><stop offset="1" stop-color="#0d0e27"/>
  </linearGradient>
  <linearGradient id="gLac" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#2a2a5e"/><stop offset="1" stop-color="#0b0c22"/>
  </linearGradient>
  <linearGradient id="gSol" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="#9aa2d0"/><stop offset=".4" stop-color="#4d5285"/><stop offset="1" stop-color="#1a1c3a"/>
  </linearGradient>
  <linearGradient id="gChateau" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#0a0b20"/><stop offset=".7" stop-color="#11123a"/><stop offset="1" stop-color="#1c1e52"/>
  </linearGradient>
  <filter id="fLueur" x="-300%" y="-300%" width="700%" height="700%">
    <feGaussianBlur stdDeviation="3.5" result="b"/>
    <feMerge><feMergeNode in="b"/><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge>
  </filter>
</defs>

<!-- Lune -->
<circle cx="1270" cy="170" r="320" fill="url(#gHalo)"/>
<circle cx="1270" cy="170" r="58" fill="url(#gLune)"/>
<g fill="#c9bb90" opacity=".35">
  <circle cx="1250" cy="155" r="11"/><circle cx="1290" cy="190" r="8"/>
  <circle cx="1282" cy="145" r="5"/><circle cx="1248" cy="195" r="6"/>
</g>

<!-- Montagnes lointaines -->
<path fill="url(#gMontLoin)" d="M0,640 L90,560 L170,600 L260,500 L360,590 L450,540 L560,620 L650,565 L760,612 L880,530 L980,600 L1080,560 L1200,622 L1300,540 L1420,600 L1520,528 L1600,580 L1600,760 L0,760 Z"/>
<g fill="#aab1e6" opacity=".28">
  <path d="M236,526 L260,500 L286,528 L270,520 L260,532 L250,522 Z"/>
  <path d="M858,552 L880,530 L904,556 L888,548 L878,560 L870,550 Z"/>
  <path d="M1278,562 L1300,540 L1324,566 L1308,558 L1298,570 L1290,560 Z"/>
  <path d="M1498,550 L1520,528 L1544,554 L1528,546 L1518,558 L1510,548 Z"/>
</g>

<!-- Lac et reflet de la lune -->
<rect x="0" y="690" width="1600" height="140" fill="url(#gLac)"/>
<g fill="#fff4d6">`;
    for (let y = 702, i = 0; y < 800; y += 9, i++) {
      const w = 70 - i * 5 + h() * 20;
      s += `<rect class="reflet" x="${1270 - w / 2}" y="${y}" width="${w}" height="2.5" rx="1.25"/>`;
    }
    s += `</g>

<!-- Collines proches -->
<path fill="url(#gMontProche)" d="M0,735 L70,690 L150,712 L240,660 L330,706 L400,690 L460,732 L1150,732 L1230,690 L1300,706 L1390,655 L1480,700 L1550,680 L1600,700 L1600,780 L0,780 Z"/>

<!-- Rocher du château -->
<path fill="#0c0d26" d="M310,780 L380,724 L440,690 L505,656 L550,640 L1090,640 L1140,658 L1200,694 L1262,736 L1320,780 Z"/>
<path fill="#1d1f55" opacity=".6" d="M1090,640 L1140,658 L1200,694 L1262,736 L1320,780 L1290,780 L1230,736 L1172,698 L1118,662 Z"/>

<!-- Pont -->
<g fill="url(#gChateau)">
  <rect x="300" y="626" width="210" height="9"/>`;
    for (let x = 310; x < 500; x += 38) s += `<rect x="${x}" y="634" width="9" height="${70 + (x - 300) * -0.12}"/>`;
    s += `</g>

<!-- Château -->
<g fill="url(#gChateau)">`;
    const fenetres = [];
    const fen = (x, y, w, hh, prob) => {
      const allumee = h() < prob;
      fenetres.push(`<rect ${allumee ? 'class="fenetre" fill="#ffcf6e" filter="url(#fLueur)"' : 'fill="#1e2050"'} x="${x}" y="${y}" width="${w}" height="${hh}" rx="${w / 2}"/>`);
    };
    // Bâtiments : [x, haut, largeur, type, hauteur du toit]
    const batiments = [
      [500, 592, 160, "creneaux"],
      [640, 522, 122, "pignon", 46],
      [760, 492, 150, "pignon", 56],
      [930, 542, 132, "creneaux"],
      [1048, 586, 74, "creneaux"],
    ];
    batiments.forEach(([x, haut, l, type, toit]) => {
      s += `<rect x="${x}" y="${haut}" width="${l}" height="${BAS - haut}"/>`;
      if (type === "pignon") {
        s += `<polygon points="${x - 6},${haut} ${x + l / 2},${haut - toit} ${x + l + 6},${haut}"/>`;
        for (let fx = x + 14; fx < x + l - 10; fx += 22) fen(fx, haut + 18, 8, 22, 0.75);
        for (let fx = x + 14; fx < x + l - 10; fx += 22) fen(fx, haut + 58, 8, 16, 0.45);
      } else {
        for (let cx = x; cx < x + l - 4; cx += 14) s += `<rect x="${cx}" y="${haut - 9}" width="8" height="10"/>`;
        for (let fx = x + 12; fx < x + l - 8; fx += 20) fen(fx, haut + 14, 6, 11, 0.4);
      }
    });
    // Tours : [centre, haut, largeur, hauteur du toit]
    const tours = [
      [530, 548, 30, 46], [640, 472, 40, 70], [735, 382, 34, 104],
      [830, 330, 54, 128], [905, 420, 36, 86], [980, 470, 42, 70], [1066, 520, 32, 56],
    ];
    tours.forEach(([c, haut, l, toit]) => {
      s += `<rect x="${c - l / 2}" y="${haut}" width="${l}" height="${BAS - haut}"/>`;
      s += `<polygon points="${c - l / 2 - 6},${haut + 2} ${c},${haut - toit} ${c + l / 2 + 6},${haut + 2}"/>`;
      s += `<rect x="${c - l / 2 - 4}" y="${haut - 2}" width="${l + 8}" height="6"/>`;
      // fanion
      s += `<rect x="${c - 0.8}" y="${haut - toit - 18}" width="1.6" height="18"/>`;
      s += `<polygon points="${c + 0.8},${haut - toit - 18} ${c + 15},${haut - toit - 13} ${c + 0.8},${haut - toit - 8}"/>`;
      // lumière de lune sur le côté droit
      s += `<rect x="${c + l / 2 - 4}" y="${haut}" width="4" height="${BAS - haut}" fill="#3a3f8a" opacity=".35"/>`;
      for (let fy = haut + 16; fy < BAS - 24; fy += 32) fen(c - 3, fy, 6, 13, 0.6);
    });
    s += `</g><g>${fenetres.join("")}</g>`;

    // Forêt de sapins
    const sapin = (x, base, ht, couleur, neige) => {
      let d = "", n = "";
      for (let i = 0; i < 5; i++) {
        const yh = base - ht + ht * 0.18 * i, yb = yh + ht * 0.32, demi = ht * 0.12 + ht * 0.07 * i;
        d += `M${x},${yh} L${x + demi},${yb} L${x - demi},${yb} Z `;
        const t = ht * 0.32;
        n += `M${x},${yh} L${x + demi * 0.55},${yh + t * 0.55} L${x + demi * 0.25},${yh + t * 0.45} L${x + demi * 0.05},${yh + t * 0.58} L${x - demi * 0.2},${yh + t * 0.42} L${x - demi * 0.5},${yh + t * 0.5} Z `;
      }
      return `<rect x="${x - ht * 0.025}" y="${base - ht * 0.1}" width="${ht * 0.05}" height="${ht * 0.12}" fill="${couleur}"/>` +
             `<path d="${d}" fill="${couleur}"/><path d="${n}" fill="#b9c3f0" opacity="${neige}"/>`;
    };
    // rangée du fond
    for (let x = -20; x < 380; x += 26 + h() * 22) s += sapin(x, 790 + h() * 15, 100 + h() * 80, "#0f1133", 0.10);
    for (let x = 1230; x < 1640; x += 26 + h() * 22) s += sapin(x, 790 + h() * 15, 100 + h() * 80, "#0f1133", 0.10);

    // sol enneigé
    s += `<path fill="url(#gSol)" d="M0,822 C200,792 380,818 560,808 S900,798 1080,812 S1400,794 1600,816 L1600,900 L0,900 Z"/>`;

    // rangée de devant
    for (let x = -50; x < 260; x += 40 + h() * 35) s += sapin(x, 870 + h() * 20, 200 + h() * 140, "#05060f", 0.13);
    for (let x = 1350; x < 1660; x += 40 + h() * 35) s += sapin(x, 870 + h() * 20, 200 + h() * 140, "#05060f", 0.13);

    $("#paysage").innerHTML = s;
  }

  function ciel() {
    const canvas = $("#etoiles");
    const ctx = canvas.getContext("2d");
    let etoiles = [], filante = null, prochaineFilante = performance.now() + 4000;
    function taille() {
      const dpr = Math.min(devicePixelRatio || 1, 2);
      canvas.width = innerWidth * dpr; canvas.height = innerHeight * dpr;
      ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
      const n = Math.round(innerWidth * innerHeight / 4500);
      etoiles = Array.from({ length: n }, () => {
        const brillante = Math.random() < 0.06;
        return {
          x: Math.random() * innerWidth, y: Math.pow(Math.random(), 1.4) * innerHeight * 0.75,
          r: brillante ? 1.2 + Math.random() * 0.8 : 0.3 + Math.random() * 0.9,
          a: brillante ? 0.9 : 0.25 + Math.random() * 0.6,
          v: 0.5 + Math.random() * 2, p: Math.random() * 6.3, brillante,
        };
      });
    }
    taille();
    addEventListener("resize", taille);
    (function anime(t) {
      ctx.clearRect(0, 0, innerWidth, innerHeight);
      etoiles.forEach((e) => {
        const a = e.a * (0.65 + 0.35 * Math.sin(t / 1000 * e.v + e.p));
        ctx.globalAlpha = a;
        ctx.fillStyle = "#fffaf0";
        ctx.beginPath(); ctx.arc(e.x, e.y, e.r, 0, 6.283); ctx.fill();
        if (e.brillante) { // petite croix lumineuse
          ctx.globalAlpha = a * 0.35;
          ctx.fillRect(e.x - e.r * 4, e.y - 0.4, e.r * 8, 0.8);
          ctx.fillRect(e.x - 0.4, e.y - e.r * 4, 0.8, e.r * 8);
        }
      });
      // étoile filante
      if (!filante && t > prochaineFilante) {
        filante = { x: Math.random() * innerWidth * 0.7, y: Math.random() * innerHeight * 0.3, vie: 0 };
      }
      if (filante) {
        filante.vie += 1;
        const k = filante.vie / 45, x = filante.x + k * 380, y = filante.y + k * 150;
        const g = ctx.createLinearGradient(x - 120, y - 47, x, y);
        g.addColorStop(0, "rgba(255,255,255,0)"); g.addColorStop(1, "rgba(255,250,230,.9)");
        ctx.globalAlpha = Math.sin(Math.PI * Math.min(k, 1));
        ctx.strokeStyle = g; ctx.lineWidth = 1.6;
        ctx.beginPath(); ctx.moveTo(x - 120, y - 47); ctx.lineTo(x, y); ctx.stroke();
        if (k >= 1) { filante = null; prochaineFilante = t + 7000 + Math.random() * 9000; }
      }
      ctx.globalAlpha = 1;
      requestAnimationFrame(anime);
    })(0);
  }

  function decor() {
    paysage();
    ciel();

    if (CONFIG.bougies) {
      const bougies = $("#bougies");
      const places = [[6, 22], [16, 9], [27, 30], [72, 26], [84, 10], [93, 34]];
      places.forEach(([x, y]) => {
        const b = document.createElement("div");
        b.className = "bougie";
        b.style.left = x + "%";
        b.style.top = y + "%";
        b.style.setProperty("--d", (4 + Math.random() * 4) + "s");
        b.style.animationDelay = (-Math.random() * 6) + "s";
        b.style.scale = String(0.6 + Math.random() * 0.5);
        bougies.appendChild(b);
      });
    }

    if (CONFIG.neige) {
      const canvas = $("#neige");
      const ctx = canvas.getContext("2d");
      let flocons = [];
      function taille() {
        canvas.width = innerWidth;
        canvas.height = innerHeight;
        flocons = Array.from({ length: Math.round(innerWidth / 9) }, () => {
          const z = 0.25 + Math.random() * 0.75; // profondeur : petit = loin
          return {
            x: Math.random() * canvas.width, y: Math.random() * canvas.height, z,
            r: 0.5 + z * 2.6, v: 0.25 + z * 1.1, o: Math.random() * 6.3, a: 0.25 + z * 0.6,
          };
        });
      }
      taille();
      addEventListener("resize", taille);
      (function anime() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        flocons.forEach((f) => {
          f.y += f.v; f.o += 0.008 + f.z * 0.01; f.x += Math.sin(f.o) * 0.35 * f.z + 0.15;
          if (f.y > canvas.height + 6) { f.y = -6; f.x = Math.random() * canvas.width; }
          if (f.x > canvas.width + 6) f.x = -6;
          const g = ctx.createRadialGradient(f.x, f.y, 0, f.x, f.y, f.r);
          g.addColorStop(0, `rgba(255,255,255,${f.a})`);
          g.addColorStop(1, "rgba(255,255,255,0)");
          ctx.fillStyle = g;
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, 6.283); ctx.fill();
        });
        requestAnimationFrame(anime);
      })();
    }
  }
  /* ---------- Événements ---------- */
  enveloppe.addEventListener("click", ouvrirEnveloppe);
  enveloppe.addEventListener("keydown", (e) => {
    if (e.key === "Enter" || e.key === " ") { e.preventDefault(); ouvrirEnveloppe(); }
  });
  $("#fermer").addEventListener("click", fermerScene);
  scene.addEventListener("click", (e) => { if (e.target === scene && etape === "lecture") fermerScene(); });
  document.addEventListener("keydown", (e) => { if (e.key === "Escape") fermerScene(); });
  $("#reinitialiser").addEventListener("click", () => {
    if (confirm("Refermer toutes les lettres déjà ouvertes ?")) {
      ouvertes.clear();
      localStorage.removeItem(CLE_STOCKAGE);
      rafraichirCases();
    }
  });

  construire();
  decor();
})();
