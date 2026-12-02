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
  function estDisponible(jour) {
    if (CONFIG.modeTest) return true;
    const dateCase = new Date(CONFIG.annee, CONFIG.mois - 1, jour, 0, 0, 0);
    return new Date() >= dateCase;
  }

  /* ---------- Construction de la page ---------- */
  function construire() {
    document.documentElement.style.setProperty("--cire", CONFIG.couleurSceau);
    $("#titre").textContent = CONFIG.titre;
    $("#sous-titre").textContent = CONFIG.sousTitre;
    document.title = CONFIG.titre;

    // Ordre des cases
    let jours = Array.from({ length: 24 }, (_, i) => i + 1);
    if (CONFIG.melangerCases) {
      const hasard = aleatoire(CONFIG.annee);
      for (let i = jours.length - 1; i > 0; i--) {
        const j = Math.floor(hasard() * (i + 1));
        [jours[i], jours[j]] = [jours[j], jours[i]];
      }
    }

    const grille = $("#calendrier");
    grille.innerHTML = "";
    jours.forEach((jour, index) => {
      const btn = document.createElement("button");
      btn.type = "button";
      btn.className = "case maison-" + (jour % 4) + (jour === 24 ? " grande" : "");
      btn.dataset.jour = jour;
      btn.style.setProperty("--delai", (index * 0.04) + "s");
      btn.innerHTML = `<span class="case-num">${jour}</span><span class="case-etat"></span>`;
      btn.addEventListener("click", () => clicCase(btn, jour));
      grille.appendChild(btn);
    });
    rafraichirCases();

    // Sceau de l'enveloppe (2 moitiés identiques, découpées en CSS)
    const svg = sceauSVG(CONFIG.initialeSceau, CONFIG.couleurSceau);
    document.querySelectorAll(".sceau-entier, .sceau-moitie").forEach((m) => (m.innerHTML = svg));
    $(".lettre-sceau").innerHTML = sceauSVG(CONFIG.initialeSceau, CONFIG.couleurSceau);
  }

  function rafraichirCases() {
    document.querySelectorAll(".case").forEach((btn) => {
      const jour = +btn.dataset.jour;
      const etat = btn.querySelector(".case-etat");
      btn.classList.remove("verrouillee", "ouverte");
      const ancien = btn.querySelector(".mini-sceau");
      if (ancien) ancien.remove();

      if (ouvertes.has(jour)) {
        btn.classList.add("ouverte");
        etat.textContent = "Relire la lettre";
        const s = document.createElement("span");
        s.className = "mini-sceau";
        s.innerHTML = sceauSVG(CONFIG.initialeSceau, CONFIG.couleurSceau);
        btn.appendChild(s);
      } else if (!estDisponible(jour)) {
        btn.classList.add("verrouillee");
        etat.textContent = "🔒 Scellée";
      } else {
        etat.textContent = "✉ Une lettre vous attend";
      }
      btn.setAttribute("aria-label", "Jour " + jour + " : " + etat.textContent);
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

  /* ---------- Décor : étoiles, bougies, neige ---------- */
  function decor() {
    const etoiles = $("#etoiles");
    for (let i = 0; i < 120; i++) {
      const e = document.createElement("span");
      e.className = "etoile";
      e.style.left = Math.random() * 100 + "%";
      e.style.top = Math.random() * 100 + "%";
      e.style.setProperty("--d", (2 + Math.random() * 4) + "s");
      e.style.animationDelay = (-Math.random() * 5) + "s";
      etoiles.appendChild(e);
    }

    if (CONFIG.bougies) {
      const bougies = $("#bougies");
      for (let i = 0; i < 10; i++) {
        const b = document.createElement("div");
        b.className = "bougie";
        b.style.left = (3 + Math.random() * 94) + "%";
        b.style.top = (5 + Math.random() * 80) + "%";
        b.style.setProperty("--d", (4 + Math.random() * 4) + "s");
        b.style.animationDelay = (-Math.random() * 6) + "s";
        b.style.transform = "scale(" + (0.6 + Math.random() * 0.6) + ")";
        bougies.appendChild(b);
      }
    }

    if (CONFIG.neige) {
      const canvas = $("#neige");
      const ctx = canvas.getContext("2d");
      let flocons = [];
      function taille() {
        canvas.width = innerWidth;
        canvas.height = innerHeight;
        flocons = Array.from({ length: Math.round(innerWidth / 12) }, () => ({
          x: Math.random() * canvas.width, y: Math.random() * canvas.height,
          r: 0.8 + Math.random() * 2.4, v: 0.3 + Math.random() * 1, o: Math.random() * Math.PI * 2,
        }));
      }
      taille();
      addEventListener("resize", taille);
      (function anime() {
        ctx.clearRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = "rgba(255,255,255,.8)";
        flocons.forEach((f) => {
          f.y += f.v; f.o += 0.01; f.x += Math.sin(f.o) * 0.4;
          if (f.y > canvas.height + 5) { f.y = -5; f.x = Math.random() * canvas.width; }
          ctx.beginPath(); ctx.arc(f.x, f.y, f.r, 0, Math.PI * 2); ctx.fill();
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
