// Le décor : l'open space, le bureau central de l'orchestrateur, la boîte aux lettres,
// et l'univers de chaque agent (voir univers.js).

import * as THREE from 'three';
import { modele, toile, panneau, hasard, vers, POLICE } from './outils3d.js';
import { Plan } from './chemins.js';
import { UNIVERS, plante, chaise } from './univers.js';

// Un fer à cheval ouvert vers la caméra : on suit la chaîne de production dans le sens des aiguilles d'une montre.
const PLACES = {
  securite: [-8.3, 3.1],
  'product-manager': [-8.9, -2.1],
  architecte: [-5.1, -5.9],
  developpeur: [0, -6.4],
  testeur: [5.1, -5.9],
  'code-reviewer': [8.9, -2.1],
  devops: [8.3, 3.1],
};
const SALLE = { x: 12.2, arriere: -9.3, avant: 8.4 };
const BOITE = { x: -4.1, z: 5.7, ry: 0.3 };

export function construireDecor(scene, agents) {
  const animations = [];
  const plan = new Plan(-SALLE.x + 0.4, SALLE.x - 0.4, SALLE.arriere + 0.4, SALLE.avant - 0.3);
  scene.add(piece(agents));

  const stations = {};
  for (const [id, [x, z]] of Object.entries(PLACES)) {
    const ry = Math.atan2(-x, 9 - z); // chacun est tourné vers le centre, et un peu vers le spectateur
    const groupe = new THREE.Group();
    groupe.position.set(x, 0, z);
    groupe.rotation.y = ry;
    groupe.userData.agent = id;
    scene.add(groupe);
    const monde = (lx, lz) => [x + lx * Math.cos(ry) + lz * Math.sin(ry), z - lx * Math.sin(ry) + lz * Math.cos(ry)];
    const ancre = (lx, ly, lz, tourne = 0) => {
      const a = new THREE.Object3D();
      a.position.set(lx, ly, lz);
      a.rotation.set(-0.95, tourne, 0, 'YXZ');
      groupe.add(a);
      return a;
    };
    const station = {
      id, groupe, ry, x, z,
      etat: 'attente',
      siege: [0, -0.82],
      visite: monde(0, 1.2),
      arrivee: ancre(-0.52, 1.0, 0.16, 0.25), // les papiers reçus
      depart: ancre(0.55, 1.0, 0.16, -0.25),  // les papiers à emporter
    };
    station.animer = UNIVERS[id](station, agents[id]) || (() => {});
    stations[id] = station;
    plan.bloquer(x, z, 2.5, 1.05, ry);
    plan.bloquer(...monde(0, -1.05), 4.3, 2.2, ry);
  }

  const centre = bureauCentral();
  scene.add(centre.groupe);
  plan.bloquer(0, 0, 2.7, 1.1);

  const boite = boiteAuxLettres();
  scene.add(boite.groupe);
  plan.bloquer(BOITE.x, BOITE.z, 0.95, 0.75, BOITE.ry);
  plan.bloquer(6.2, 6.5, 3.4, 1.9); // le coin détente

  animations.push(centre.animer, boite.animer);
  return {
    stations, centre, boite, plan,
    animer(dt, t) {
      for (const s of Object.values(stations)) s.animer(dt, t, s.etat);
      for (const a of animations) a(dt, t);
    },
  };
}

// ——— La salle ———

function piece(agents) {
  const g = new THREE.Group();
  const { x: X, arriere: A, avant: V } = SALLE;
  const L = X * 2;
  const P = V - A;
  const cz = (V + A) / 2;

  const parquet = toile(1024, 1024, (c, l, h) => {
    const r = hasard(7);
    const rangees = 12;
    c.fillStyle = '#c9a678'; c.fillRect(0, 0, l, h); // la couleur des joints
    for (let i = 0; i < rangees; i++) {
      let x = -r() * 300;
      while (x < l) {
        const lg = 210 + r() * 190;
        c.fillStyle = `hsl(${33 + r() * 5} ${40 + r() * 8}% ${74 + r() * 6}%)`;
        c.fillRect(x, (i * h) / rangees, lg - 2, h / rangees - 2);
        c.strokeStyle = 'rgba(120,80,30,.07)';
        for (let k = 0; k < 4; k++) { const y = ((i + r()) * h) / rangees; c.beginPath(); c.moveTo(x, y); c.lineTo(x + lg, y + r() * 4 - 2); c.stroke(); }
        x += lg;
      }
    }
  });
  parquet.texture.wrapS = parquet.texture.wrapT = THREE.RepeatWrapping;
  parquet.texture.repeat.set(4, 3);
  const sol = new THREE.Mesh(new THREE.PlaneGeometry(L, P), new THREE.MeshStandardMaterial({ map: parquet.texture, roughness: 0.62 }));
  sol.rotation.x = -Math.PI / 2;
  sol.position.z = cz;
  sol.receiveShadow = true;
  g.add(sol);

  g.add(modele((m) => {
    m.boite(L + 0.5, 0.5, P + 0.5, '#d9cdb6', { y: -0.27, z: cz, r: 0.12 });
    // Les murs, avec leurs plinthes. L'avant reste ouvert, comme une maison de poupée.
    m.boite(L + 0.5, 3.5, 0.25, '#f6efe2', { y: 1.72, z: A - 0.125, r: 0.05 });
    for (const s of [-1, 1]) {
      m.boite(0.25, 3.5, 11.4, '#efe6d5', { x: s * (X + 0.125), y: 1.72, z: A + 5.6, r: 0.05 });
      m.boite(0.04, 0.16, 11.2, '#ffffff', { x: s * (X - 0.02), y: 0.08, z: A + 5.6 });
    }
    m.boite(L, 0.16, 0.04, '#ffffff', { y: 0.08, z: A + 0.02 });
    // Encadrements des fenêtres
    for (const x of [-8.6, -2.95, 2.95, 8.6]) {
      m.boite(3.5, 1.95, 0.1, '#ffffff', { x, y: 2.1, z: A + 0.03 });
      m.boite(3.7, 0.07, 0.3, '#ffffff', { x, y: 1.1, z: A + 0.13 });
    }
  }));

  const vue = toile(1024, 512, (c, l, h) => {
    const ciel = c.createLinearGradient(0, 0, 0, h);
    ciel.addColorStop(0, '#8ecbf5'); ciel.addColorStop(0.75, '#dff1fb');
    c.fillStyle = ciel; c.fillRect(0, 0, l, h);
    const r = hasard(21);
    c.fillStyle = 'rgba(255,255,255,.9)';
    for (let i = 0; i < 5; i++) { const x = r() * l; const y = 50 + r() * 130; for (let k = 0; k < 6; k++) { c.beginPath(); c.arc(x + k * 26 - 60, y + Math.sin(k * 2) * 9, 20 + r() * 14, 0, 7); c.fill(); } }
    for (let i = 0; i < 24; i++) { const hh = 60 + r() * 150; c.fillStyle = `hsl(212 28% ${68 + r() * 14}%)`; c.fillRect(i * 44 - 10, h - 70 - hh, 40, hh + 70); }
    c.fillStyle = '#8fc48a'; c.beginPath(); c.moveTo(0, h);
    for (let x = 0; x <= l; x += 16) c.lineTo(x, h - 62 - Math.sin(x * 0.012) * 22 - Math.sin(x * 0.05) * 6);
    c.lineTo(l, h); c.fill();
  }).texture;
  [-8.6, -2.95, 2.95, 8.6].forEach((x, i) => {
    const t = vue.clone();
    t.repeat.set(0.46, 0.9); t.offset.set(0.02 + i * 0.17, 0.05);
    const vitre = panneau(3.3, 1.75, t, { lumineux: true });
    vitre.position.set(x, 2.1, A + 0.09);
    g.add(vitre);
  });
  g.add(modele((m) => { for (const x of [-8.6, -2.95, 2.95, 8.6]) m.boite(0.06, 1.75, 0.05, '#ffffff', { x, y: 2.1, z: A + 0.11 }).boite(3.3, 0.05, 0.05, '#ffffff', { x, y: 2.1, z: A + 0.11 }); }));

  // Au sol, une ligne de couleur relie le bureau central à chaque agent : tout passe par l'orchestrateur.
  for (const [id, [x, z]] of Object.entries(PLACES)) {
    const d = Math.hypot(x, z);
    const debut = 2.75;
    const fin = d - 2.5;
    const ligne = new THREE.Mesh(new THREE.PlaneGeometry(0.09, fin - debut), new THREE.MeshStandardMaterial({ color: agents[id].couleur, roughness: 0.7, transparent: true, opacity: 0.5 }));
    ligne.rotation.set(-Math.PI / 2, 0, 0);
    const pivot = new THREE.Group();
    ligne.position.set(0, 0.006, (debut + fin) / 2);
    pivot.add(ligne);
    pivot.rotation.y = Math.atan2(x, z);
    ligne.receiveShadow = true;
    g.add(pivot);
  }

  // Le coin détente et la verdure
  g.add(modele((m) => {
    m.cylindre(1.9, 1.9, 0.02, '#cfdccb', { x: 6.2, y: 0.012, z: 6.4, cotes: 48 });
    m.dans({ x: 6.2, z: 7.1, ry: Math.PI }, () => {
      m.boite(2.3, 0.34, 0.85, '#5b8a72', { y: 0.3, r: 0.12 }).boite(2.3, 0.6, 0.26, '#4f7b65', { y: 0.55, z: -0.38, r: 0.12 });
      for (const s of [-1, 1]) m.boite(0.26, 0.5, 0.9, '#4f7b65', { x: s * 1.1, y: 0.42, r: 0.11 }).boite(0.5, 0.36, 0.16, s < 0 ? '#f3c677' : '#f6e7cf', { x: s * 0.62, y: 0.62, z: -0.16, rx: -0.3, r: 0.07 });
    });
    m.cylindre(0.48, 0.48, 0.05, '#c79a63', { x: 6.2, y: 0.4, z: 5.85, cotes: 36 }).cylindre(0.05, 0.05, 0.38, '#7c5a34', { x: 6.2, y: 0.2, z: 5.85 }).cylindre(0.26, 0.28, 0.03, '#7c5a34', { x: 6.2, y: 0.03, z: 5.85 });
    m.cylindre(0.06, 0.05, 0.1, '#ffffff', { x: 6.05, y: 0.47, z: 5.8 }).boite(0.3, 0.03, 0.22, '#7c3aed', { x: 6.35, y: 0.44, z: 5.9, ry: 0.4 });
    plante(m, { x: -11.3, z: -8.4, e: 1.5 });
    plante(m, { x: 11.3, z: -8.4, e: 1.5 });
    plante(m, { x: -2.7, z: -8.5, e: 1.1 });
    plante(m, { x: 2.7, z: -8.5, e: 1.1 });
    plante(m, { x: 8.7, z: 7.3, e: 1.15 });
    plante(m, { x: -8.4, z: 7.2, e: 1.15 });
  }));
  return g;
}

// ——— Le bureau de l'orchestrateur ———

function bureauCentral() {
  const groupe = new THREE.Group();
  groupe.userData.agent = 'orchestrateur';
  const tapis = toile(1024, 1024, (c, l) => {
    c.clearRect(0, 0, l, l);
    c.translate(l / 2, l / 2);
    c.fillStyle = '#b45309'; c.beginPath(); c.arc(0, 0, 508, 0, 7); c.fill();
    c.fillStyle = '#fdf3e0'; c.beginPath(); c.arc(0, 0, 484, 0, 7); c.fill();
    // Une portée de musique circulaire : le chef d'orchestre est chez lui.
    c.strokeStyle = '#d9b98a'; c.lineWidth = 4;
    for (let i = 0; i < 5; i++) { c.beginPath(); c.arc(0, 0, 352 + i * 24, 0, 7); c.stroke(); }
    c.fillStyle = '#8a4b12';
    for (let i = 0; i < 16; i++) {
      c.save(); c.rotate((i / 16) * Math.PI * 2);
      const y = -(352 + ((i * 7) % 5) * 24);
      c.beginPath(); c.ellipse(0, y, 15, 11, -0.4, 0, 7); c.fill();
      c.fillRect(11, y - 62, 5, 62);
      if (i % 3 === 0) c.fillRect(11, y - 62, 26, 9);
      c.restore();
    }
  });
  const rond = new THREE.Mesh(new THREE.CircleGeometry(2.6, 64), new THREE.MeshStandardMaterial({ map: tapis.texture, transparent: true, roughness: 0.95 }));
  rond.rotation.x = -Math.PI / 2;
  rond.position.y = 0.012;
  rond.receiveShadow = true;
  groupe.add(rond);

  groupe.add(modele((m) => {
    m.boite(2.5, 0.09, 1.05, '#8a5a2b', { y: 0.72, r: 0.04, matiere: 'satin' });
    m.boite(2.36, 0.62, 0.06, '#a8713a', { y: 0.38, z: 0.42 });
    for (const s of [-1, 1]) m.boite(0.07, 0.68, 0.9, '#7a4d22', { x: s * 1.15, y: 0.35 });
    for (let i = -2; i <= 2; i++) m.boite(0.36, 0.44, 0.02, '#b9824a', { x: i * 0.44, y: 0.38, z: 0.455 });
    // Le pupitre et CLAUDE.md, ouvert dessus
    m.boite(0.3, 0.05, 0.3, '#1f2937', { x: -0.72, y: 0.79 }).cylindre(0.025, 0.025, 0.22, '#1f2937', { x: -0.72, y: 0.9 });
    // La lampe, le téléphone et la sonnette
    m.cylindre(0.12, 0.14, 0.03, '#b45309', { x: 0.98, y: 0.78, matiere: 'metal' }).cylindre(0.014, 0.014, 0.4, '#b45309', { x: 0.98, y: 0.98, matiere: 'metal' });
    m.dome(0.17, '#f59e0b', { x: 0.98, y: 1.14, matiere: 'satin' });
    m.dome(0.075, '#fbbf24', { x: 0.62, y: 0.77, z: 0.3, matiere: 'metal' }).cylindre(0.09, 0.09, 0.015, '#1f2937', { x: 0.62, y: 0.775, z: 0.3 });
    m.boite(0.3, 0.02, 0.4, '#ffffff', { x: 0.15, y: 0.775, z: 0.16, ry: 0.15 }).boite(0.3, 0.02, 0.4, '#fdf6e3', { x: 0.12, y: 0.79, z: 0.14, ry: -0.05 });
    m.cylindre(0.012, 0.007, 0.42, '#ffffff', { x: 0.2, y: 0.81, z: 0.36, rz: Math.PI / 2, ry: 0.3 }).sphere(0.028, '#7a4d22', { x: 0.4, y: 0.815, z: 0.3 });
  }));
  const livre = toile(512, 340, (c, l, h) => {
    c.fillStyle = '#fffdf8'; c.fillRect(0, 0, l, h);
    c.fillStyle = '#b45309'; c.fillRect(0, 0, l, 78);
    c.fillStyle = '#fff'; c.font = `800 50px ${POLICE}`; c.textAlign = 'center'; c.fillText('CLAUDE.md', l / 2, 56);
    c.textAlign = 'left'; c.font = `600 27px ${POLICE}`; c.fillStyle = '#374151';
    ['1. Contrôler', '2. Spécifier', '3. Concevoir', '4. Coder'].forEach((x, i) => c.fillText(x, 26, 126 + i * 50));
    ['5. Tester ∥ Relire', '6. Corriger', '7. Publier', '8. Bilan'].forEach((x, i) => c.fillText(x, 262, 126 + i * 50));
  });
  for (const s of [1, -1]) { // lisible des deux côtés : par lui, et par nous
    const page = panneau(0.62, 0.41, livre.texture);
    page.position.set(-0.72, 1.14, s * 0.012 + 0.02);
    page.rotation.set(-0.35 * s, s > 0 ? 0 : Math.PI, 0);
    groupe.add(page);
  }

  // Le métronome bat la mesure
  const metronome = new THREE.Group();
  metronome.position.set(-0.22, 0.77, 0.28);
  metronome.add(modele((m) => m.cylindre(0.05, 0.12, 0.3, '#7a3f12', { y: 0.15, cotes: 4, ry: Math.PI / 4, matiere: 'satin' })));
  const aiguille = modele((m) => m.cylindre(0.006, 0.006, 0.27, '#e5e7eb', { y: 0.13, matiere: 'metal' }).boite(0.04, 0.035, 0.015, '#fbbf24', { y: 0.2, matiere: 'metal' }));
  aiguille.position.set(0, 0.05, 0.105);
  metronome.add(aiguille);
  groupe.add(metronome);

  const siege = modele((m) => chaise(m, '#78350f'));
  siege.position.set(0, 0, -0.95);
  groupe.add(siege);

  const centre = { groupe, siege: [0, -0.95], occupe: true };
  centre.animer = (dt, t) => {
    aiguille.rotation.z = Math.sin(t * 3.4) * 0.45;
    siege.position.z = vers(siege.position.z, centre.occupe ? -0.95 : -0.72, 6, dt); // le fauteuil se range quand il se lève
  };
  return centre;
}

// ——— La boîte aux lettres des clients ———

function boiteAuxLettres() {
  const groupe = new THREE.Group();
  groupe.position.set(BOITE.x, 0, BOITE.z);
  groupe.rotation.y = BOITE.ry;
  groupe.userData.agent = 'boite';
  groupe.add(modele((m) => {
    m.boite(2.1, 0.03, 1.7, '#6b7280', { y: 0.015, r: 0.01 }).boite(1.96, 0.035, 1.56, '#4b5563', { y: 0.018, r: 0.01 });
    m.cylindre(0.07, 0.07, 0.78, '#374151', { y: 0.4, matiere: 'metal' }).cylindre(0.26, 0.3, 0.06, '#374151', { y: 0.05, matiere: 'metal' });
    // La caisse jaune au toit arrondi
    m.boite(0.86, 0.62, 0.56, '#facc15', { y: 1.08, r: 0.05, matiere: 'satin' });
    m.cylindre(0.28, 0.28, 0.84, '#facc15', { y: 1.38, rz: Math.PI / 2, cotes: 36, matiere: 'satin' });
    m.boite(0.6, 0.075, 0.05, '#1f2937', { y: 1.36, z: 0.27 }).boite(0.7, 0.035, 0.12, '#eab308', { y: 1.425, z: 0.3, rx: 0.35, matiere: 'satin' });
    // Côté atelier, la porte que l'orchestrateur ouvre
    m.boite(0.62, 0.42, 0.03, '#fde047', { y: 1.05, z: -0.285, matiere: 'satin' }).sphere(0.03, '#374151', { x: 0.24, y: 1.05, z: -0.31, matiere: 'metal' });
  }));
  const texte = toile(512, 200, (c, l) => {
    c.fillStyle = '#1e3a8a'; c.textAlign = 'center';
    c.font = `900 66px ${POLICE}`; c.fillText('✉ DEMANDES', l / 2, 80, l - 20);
    c.font = `700 40px ${POLICE}`; c.fillText('des clients', l / 2, 142);
  });
  const face = panneau(0.76, 0.297, texte.texture, { transparent: true });
  face.position.set(0, 1.06, 0.286);
  groupe.add(face);

  const drapeau = new THREE.Group();
  drapeau.position.set(0.45, 1.12, 0);
  drapeau.add(modele((m) => m.boite(0.03, 0.42, 0.045, '#b91c1c', { y: 0.2 }).boite(0.03, 0.15, 0.26, '#dc2626', { y: 0.36, z: 0.1 })));
  drapeau.rotation.x = Math.PI / 2;
  groupe.add(drapeau);

  const fente = new THREE.Object3D();
  fente.position.set(0, 1.36, 0.1);
  fente.rotation.x = -Math.PI / 2;
  groupe.add(fente);
  const porte = new THREE.Object3D(); // là où l'orchestrateur prend la lettre
  porte.position.set(0, 1.1, -0.3);
  groupe.add(porte);

  const { x, z, ry } = BOITE;
  const boite = {
    groupe, fente, porte, x, z, ry,
    pleine: false,
    visite: [x - 1.0 * Math.sin(ry), z - 1.0 * Math.cos(ry)],
    secousse: 0,
  };
  boite.animer = (dt, t) => {
    drapeau.rotation.x = vers(drapeau.rotation.x, boite.pleine ? 0 : Math.PI / 2, 9, dt);
    boite.secousse = Math.max(0, boite.secousse - dt * 1.6);
    groupe.rotation.z = Math.sin(t * 38) * 0.05 * boite.secousse;
  };
  return boite;
}
