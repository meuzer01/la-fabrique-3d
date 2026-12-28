// L'univers de chaque agent : son bureau, ses objets, ses écrans.
// Repère local : l'agent est assis derrière son bureau (z négatif) et regarde vers z positif.
// Chaque fonction construit l'univers et renvoie sa petite animation : (dt, t, etat) => {…}

import * as THREE from 'three';
import { modele, toile, panneau, hasard, vers, POLICE, MONO, rectangleArrondi } from './outils3d.js';

const FOND = -1.95; // la cloison derrière l'agent

// ——— Mobilier commun ———

export function chaise(m, couleur) {
  m.boite(0.58, 0.1, 0.54, couleur, { y: 0.4, r: 0.045 }).boite(0.56, 0.62, 0.1, couleur, { y: 0.78, z: -0.29, rx: -0.08, r: 0.045 });
  m.cylindre(0.035, 0.035, 0.26, '#6b7280', { y: 0.23, matiere: 'metal' });
  for (let i = 0; i < 5; i++) {
    const a = (i / 5) * Math.PI * 2;
    m.boite(0.045, 0.035, 0.28, '#4b5563', { x: Math.sin(a) * 0.14, y: 0.09, z: Math.cos(a) * 0.14, ry: a }).sphere(0.036, '#1f2937', { x: Math.sin(a) * 0.27, y: 0.04, z: Math.cos(a) * 0.27 });
  }
}

export function plante(m, { x, z, e = 1, pot = '#c2693f' }) {
  const r = hasard(Math.round(Math.abs(x * 91 + z * 37)) + 3);
  m.dans({ x, z, e }, () => {
    m.tour([[0, 0], [0.15, 0], [0.21, 0.3], [0.23, 0.32], [0.2, 0.32], [0.18, 0.28], [0, 0.28]], pot);
    for (let i = 0; i < 13; i++) {
      const a = (i / 13) * Math.PI * 2 + r();
      const penche = 0.28 + r() * 0.6;
      const h = 0.42 + r() * 0.36;
      m.dans({ y: 0.28, ry: a }, () => m.dans({ rx: penche }, () => m.sphere(1, i % 3 ? '#4d8b57' : '#6aa56b', { y: h * 0.62, e: [0.075, h * 0.6, 0.02], cotes: 8 })));
    }
  });
}

function bureau(m, plateau, pied, { l = 2.3, p = 0.95 } = {}) {
  m.boite(l, 0.07, p, plateau, { y: 0.74, r: 0.03, matiere: 'satin' });
  for (const s of [-1, 1]) {
    m.boite(0.06, 0.7, 0.07, pied, { x: s * (l / 2 - 0.12), y: 0.36, z: p / 2 - 0.12 }).boite(0.06, 0.7, 0.07, pied, { x: s * (l / 2 - 0.12), y: 0.36, z: -p / 2 + 0.12 });
    m.boite(0.05, 0.05, p - 0.2, pied, { x: s * (l / 2 - 0.12), y: 0.06 });
  }
  m.boite(l - 0.3, 0.3, 0.03, pied, { y: 0.52, z: p / 2 - 0.1 });
}

function cloison(m, couleur, bord = '#ffffff') {
  m.boite(3.7, 2.5, 0.09, bord, { y: 1.27, z: FOND - 0.02, r: 0.04 }).boite(3.54, 2.34, 0.05, couleur, { y: 1.27, z: FOND + 0.03, r: 0.02 });
  for (const s of [-1, 1]) m.boite(0.12, 0.05, 0.5, bord, { x: s * 1.6, y: 0.03, z: FOND });
}

function tapis(couleur) {
  const g = modele((m) => m.boite(3.9, 0.02, 3.3, couleur, { y: 0.01, z: -0.35, r: 0.009 }).boite(3.7, 0.024, 3.1, '#fffaf0', { y: 0.01, z: -0.35, r: 0.009 }).boite(3.6, 0.028, 3.0, couleur, { y: 0.01, z: -0.35, r: 0.009 }), { ombre: false });
  return g;
}

// Un ordinateur portable ouvert ; son écran éclaire quand l'agent travaille.
function portable(station, { x = 0, z = -0.1, couleur = '#9ca3af', logo = '#ffffff' } = {}) {
  const g = new THREE.Group();
  g.position.set(x, 0.78, z);
  g.add(modele((m) => {
    m.boite(0.52, 0.022, 0.34, couleur, { y: 0.011, r: 0.01, matiere: 'satin' }).boite(0.46, 0.006, 0.17, '#374151', { y: 0.024, z: -0.03 });
    m.dans({ y: 0.02, z: 0.165, rx: 0.42 }, () => m.boite(0.52, 0.34, 0.018, couleur, { y: 0.17, r: 0.008, matiere: 'satin' }).cylindre(0.035, 0.035, 0.004, logo, { y: 0.18, z: 0.011, rx: Math.PI / 2, matiere: 'lumiere' }));
  }));
  const ecran = new THREE.Mesh(new THREE.PlaneGeometry(0.47, 0.29), new THREE.MeshBasicMaterial({ color: '#bfe3ff' }));
  const pivot = new THREE.Group();
  pivot.position.set(0, 0.02, 0.165);
  pivot.rotation.x = 0.42;
  ecran.position.set(0, 0.17, -0.0105);
  ecran.rotation.y = Math.PI;
  pivot.add(ecran);
  g.add(pivot);
  station.groupe.add(g);
}

function mug(m, x, z, couleur) {
  m.cylindre(0.05, 0.045, 0.11, couleur, { x, y: 0.83, z, matiere: 'satin' }).tore(0.034, 0.01, couleur, { x: x + 0.055, y: 0.83, z, matiere: 'satin' }).cylindre(0.043, 0.043, 0.004, '#4a2c17', { x, y: 0.886, z });
}

function pot(m, x, z, couleurs, fond = '#1f2937') {
  m.cylindre(0.055, 0.05, 0.12, fond, { x, y: 0.835, z, matiere: 'satin' });
  couleurs.forEach((c, i) => m.cylindre(0.009, 0.009, 0.2, c, { x: x + Math.sin(i * 2) * 0.022, y: 0.92, z: z + Math.cos(i * 2) * 0.022, rx: Math.cos(i * 2) * 0.18, rz: -Math.sin(i * 2) * 0.18 }));
}

// Un cadre ou un écran accroché à la cloison.
function mural(station, l, h, texture, { x = 0, y = 1.45, z = FOND + 0.085, lumineux = false, cadre = '#1f2937' } = {}) {
  station.groupe.add(modele((m) => m.boite(l + 0.09, h + 0.09, 0.04, cadre, { x, y, z: z - 0.015, r: 0.015 })));
  const p = panneau(l, h, texture, { lumineux });
  p.position.set(x, y, z + 0.008);
  station.groupe.add(p);
}

// N'appelle `fn` que quelques fois par seconde : redessiner une toile à chaque image serait du gaspillage.
function cadence(parSeconde, fn) {
  let attente = Math.random() / parSeconde;
  return (dt, ...args) => { attente -= dt; if (attente <= 0) { attente = 1 / parSeconde; fn(...args); } };
}

// ——— Les sept univers ———

export const UNIVERS = {
  // Le poste de garde : écrans de surveillance, coffre-fort, gyrophare et barrière.
  securite(s, agent) {
    s.groupe.add(tapis('#9fc7c2'));
    s.groupe.add(modele((m) => {
      cloison(m, '#23514d');
      bureau(m, '#e7efee', '#2b3b45');
      m.dans({ z: -0.86 }, () => chaise(m, '#134e4a'));
      // Le coffre-fort
      m.dans({ x: -1.55, z: -1.25, ry: 0.35 }, () => {
        m.boite(0.8, 0.95, 0.7, '#64748b', { y: 0.5, r: 0.05, matiere: 'metal' }).boite(0.64, 0.78, 0.05, '#94a3b8', { y: 0.5, z: 0.35, matiere: 'metal' });
        m.tore(0.13, 0.022, '#e2e8f0', { y: 0.5, z: 0.41, matiere: 'metal' });
        for (let i = 0; i < 3; i++) m.boite(0.24, 0.025, 0.025, '#e2e8f0', { y: 0.5, z: 0.41, rz: (i * Math.PI) / 3, matiere: 'metal' });
        // Un bouclier posé dessus
        m.decoupe([[0, 0.36], [0.28, 0.26], [0.25, -0.08], [0, -0.34], [-0.25, -0.08], [-0.28, 0.26]], 0.06, '#0f766e', { y: 1.33, z: -0.02, matiere: 'satin' });
        m.decoupe([[0, 0.27], [0.21, 0.19], [0.18, -0.06], [0, -0.25], [-0.18, -0.06], [-0.21, 0.19]], 0.02, '#ffffff', { y: 1.33, z: 0.045, matiere: 'satin' });
        m.boite(0.07, 0.17, 0.02, '#16a34a', { x: -0.055, y: 1.3, z: 0.075, rz: 0.75 }).boite(0.07, 0.3, 0.02, '#16a34a', { x: 0.05, y: 1.34, z: 0.075, rz: -0.65 });
      });
      // Tampon, encreur, trousseau de clés
      m.boite(0.24, 0.03, 0.17, '#7f1d1d', { x: -0.05, y: 0.79, z: 0.26 }).cylindre(0.045, 0.06, 0.07, '#374151', { x: 0.17, y: 0.81, z: 0.27 }).sphere(0.05, '#b45309', { x: 0.17, y: 0.9, z: 0.27, matiere: 'satin' });
      m.tore(0.05, 0.008, '#fbbf24', { x: -0.95, y: 0.785, z: 0.24, rx: Math.PI / 2, matiere: 'metal' }).boite(0.025, 0.01, 0.13, '#fbbf24', { x: -0.95, y: 0.785, z: 0.35, matiere: 'metal' });
      mug(m, 0.98, 0.2, '#0f766e');
      // Le pied de la barrière et du gyrophare
      m.boite(0.24, 0.95, 0.24, '#facc15', { x: 1.62, y: 0.48, z: -0.2 }).boite(0.26, 0.1, 0.26, '#1f2937', { x: 1.62, y: 0.3, z: -0.2 });
      m.cylindre(0.1, 0.12, 0.06, '#1f2937', { x: 1.62, y: 0.98, z: -0.2 });
    }));
    portable(s, { couleur: '#334155', logo: '#5eead4' });
    const cameras = toile(768, 384, (c, l, h, t = 0, etat = 'attente') => {
      c.fillStyle = '#0b1220'; c.fillRect(0, 0, l, h);
      const lieux = ['ENTRÉE', 'SERVEURS', 'BOÎTE AUX LETTRES', 'ATELIER'];
      for (let i = 0; i < 4; i++) {
        const x = 8 + (i % 2) * 380; const y = 8 + Math.floor(i / 2) * 188;
        c.fillStyle = ['#17433f', '#1a3a4a', '#28411f', '#3a3420'][i]; c.fillRect(x, y, 372, 180);
        c.fillStyle = 'rgba(255,255,255,.1)'; c.beginPath(); c.moveTo(x, y + 180); c.lineTo(x + 120, y + 90); c.lineTo(x + 252, y + 90); c.lineTo(x + 372, y + 180); c.fill();
        const px = x + 60 + ((t * (18 + i * 7) + i * 80) % 250);
        c.fillStyle = 'rgba(200,255,240,.85)'; c.beginPath(); c.arc(px, y + 100, 13, 0, 7); c.fill(); c.fillRect(px - 12, y + 116, 24, 34);
        c.fillStyle = '#d1fae5'; c.font = `700 19px ${MONO}`; c.fillText(lieux[i], x + 12, y + 28);
        c.fillStyle = Math.floor(t * 2) % 2 ? '#ef4444' : '#7f1d1d'; c.beginPath(); c.arc(x + 350, y + 22, 8, 0, 7); c.fill();
      }
      if (etat === 'ok' || etat === 'ko') {
        c.fillStyle = etat === 'ok' ? 'rgba(21,128,61,.92)' : 'rgba(185,28,28,.92)'; rectangleArrondi(c, 144, 122, 480, 140, 26); c.fill();
        c.fillStyle = '#fff'; c.font = `900 74px ${POLICE}`; c.textAlign = 'center'; c.fillText(etat === 'ok' ? 'ACCEPTÉ' : 'REFUSÉ', l / 2, 218);
      }
    });
    mural(s, 2.3, 1.15, cameras.texture, { lumineux: true, x: 0.32, y: 1.62 });
    const lampe = new THREE.Mesh(new THREE.CapsuleGeometry(0.075, 0.07, 6, 14), new THREE.MeshStandardMaterial({ color: '#f97316', emissive: '#f97316', roughness: 0.3 }));
    lampe.position.set(1.62, 1.08, -0.2);
    s.groupe.add(lampe);
    const barriere = modele((m) => { for (let i = 0; i < 6; i++) m.boite(0.06, 0.12, 0.26, i % 2 ? '#ffffff' : '#dc2626', { z: 0.2 + i * 0.26, r: 0.01 }); });
    barriere.position.set(1.62, 0.8, -0.1);
    s.groupe.add(barriere);
    const redessiner = cadence(6, (t) => cameras.redessiner(t, s.etat));
    return (dt, t, etat) => {
      redessiner(dt, t);
      barriere.rotation.x = vers(barriere.rotation.x, etat === 'ok' ? -1.25 : 0, 4, dt);
      const teinte = etat === 'ok' ? '#22c55e' : etat === 'ko' ? '#ef4444' : '#f97316';
      lampe.material.color.set(teinte); lampe.material.emissive.set(teinte);
      lampe.material.emissiveIntensity = etat === 'travail' ? 1 + Math.sin(t * 10) : 0.5;
    };
  },

  // Le mur de post-it : comprendre le besoin, le découper, le prioriser.
  'product-manager'(s) {
    s.groupe.add(tapis('#c9b8ef'));
    s.groupe.add(modele((m) => {
      cloison(m, '#efe9fb', '#d9ccf5');
      bureau(m, '#ffffff', '#c9b18c');
      m.dans({ z: -0.86 }, () => chaise(m, '#7c3aed'));
      // Le paperboard
      m.dans({ x: 1.6, z: -0.95, ry: -0.35 }, () => {
        for (const p of [-1, 1]) m.boite(0.04, 1.5, 0.04, '#b08a5a', { x: p * 0.33, y: 0.74, rz: p * 0.06 });
        m.boite(0.04, 1.4, 0.04, '#b08a5a', { y: 0.7, z: -0.25, rx: 0.32 }).boite(0.86, 1.05, 0.035, '#ffffff', { y: 1.18, z: 0.03 }).boite(0.86, 0.06, 0.06, '#7c3aed', { y: 1.7, z: 0.03 });
      });
      // Le pouf
      m.sphere(0.42, '#a78bfa', { x: -1.55, y: 0.27, z: -1.0, e: [1, 0.72, 1] }).sphere(0.25, '#a78bfa', { x: -1.62, y: 0.5, z: -1.12, e: [1.1, 0.8, 0.9] });
      // Blocs de post-it, carnet, feutres
      [['#fde047', -0.2, 0.28], ['#f9a8d4', 0.02, 0.32], ['#86efac', -0.08, 0.18]].forEach(([c, x, z], i) => m.boite(0.15, 0.06, 0.15, c, { x, y: 0.8, z, ry: i * 0.5, r: 0.004 }));
      m.boite(0.28, 0.03, 0.38, '#7c3aed', { x: 0.98, y: 0.79, z: 0.05, ry: -0.2 }).boite(0.05, 0.034, 0.385, '#4c1d95', { x: 0.86, y: 0.79, z: 0.026, ry: -0.2 });
      pot(m, -0.98, 0.12, ['#ef4444', '#3b82f6', '#22c55e', '#f59e0b'], '#6d28d9');
      mug(m, 0.95, 0.34, '#f9a8d4');
    }));
    portable(s, { couleur: '#e5e7eb', logo: '#a78bfa' });
    const story = toile(420, 520, (c, l, h) => {
      c.fillStyle = '#fff'; c.fillRect(0, 0, l, h);
      c.fillStyle = '#4c1d95'; c.font = `800 42px ${POLICE}`; c.fillText('User story', 34, 74);
      c.fillStyle = '#374151'; c.font = `500 33px ${POLICE}`;
      ['En tant que…', 'je veux…', 'afin de…'].forEach((x, i) => { c.fillText(x, 34, 150 + i * 92); c.fillStyle = '#c4b5fd'; c.fillRect(34, 172 + i * 92, 300 - i * 45, 9); c.fillStyle = '#374151'; });
      c.strokeStyle = '#ef4444'; c.lineWidth = 6; c.beginPath(); c.arc(330, 450, 34, 0, 7); c.stroke(); c.fillStyle = '#ef4444'; c.font = `900 40px ${POLICE}`; c.fillText('!', 324, 464);
    });
    const feuille = panneau(0.78, 0.96, story.texture);
    feuille.position.set(1.6, 1.17, -0.95).add(new THREE.Vector3(-0.0175, 0, 0.047));
    feuille.rotation.y = -0.35;
    s.groupe.add(feuille);
    let cartes = 0;
    const kanban = toile(900, 480, (c, l, h) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, l, h);
      const r = hasard(5);
      ['Besoin', 'Fonctions F1…', 'Critères CA1…'].forEach((x, i) => {
        c.fillStyle = '#6d28d9'; c.font = `800 34px ${POLICE}`; c.fillText(x, 30 + i * 300, 50);
        c.fillStyle = '#ddd6fe'; c.fillRect(30 + i * 300, 64, 240, 5); if (i) c.fillRect(i * 300, 20, 3, h - 40);
      });
      const teintes = ['#fde047', '#f9a8d4', '#86efac', '#7dd3fc', '#fdba74'];
      for (let k = 0; k < 3 + cartes; k++) {
        const col = k < 3 ? 0 : 1 + (k % 2); const n = k < 3 ? k : Math.floor((k - 3) / 2);
        if (n > 5) break;
        c.save(); c.translate(70 + col * 300 + (n % 2) * 122, 146 + Math.floor(n / 2) * 124); c.rotate((r() - 0.5) * 0.16);
        c.fillStyle = teintes[(k * 2 + col) % 5]; c.shadowColor = 'rgba(0,0,0,.22)'; c.shadowBlur = 8; c.shadowOffsetY = 4; c.fillRect(-52, -52, 104, 104);
        c.shadowColor = 'transparent'; c.fillStyle = 'rgba(0,0,0,.5)'; for (let j = 0; j < 3; j++) c.fillRect(-38, -26 + j * 22, 42 + r() * 34, 7);
        c.restore();
      }
    });
    mural(s, 2.75, 1.47, kanban.texture, { cadre: '#c4b5fd', y: 1.55, x: -0.2 });
    const ajouter = cadence(1.1, (etat) => {
      const but = etat === 'travail' ? Math.min(12, cartes + 1) : etat === 'attente' ? 0 : 12;
      if (but !== cartes) { cartes = but; kanban.redessiner(); }
    });
    return (dt, t, etat) => ajouter(dt, etat);
  },

  // La salle des plans : table à dessin, maquette, rouleaux, casque de chantier.
  architecte(s) {
    s.groupe.add(tapis('#b6cdf5'));
    s.groupe.add(modele((m) => {
      cloison(m, '#dbe7fb', '#a9c3ee');
      bureau(m, '#d6ab74', '#6b4a28');
      m.dans({ z: -0.86 }, () => chaise(m, '#1d4ed8'));
      // La table à dessin inclinée, avec sa lampe articulée
      m.dans({ x: -1.6, z: -0.95, ry: 0.5 }, () => {
        for (const p of [-1, 1]) m.boite(0.05, 0.8, 0.05, '#8b5e34', { x: p * 0.42, y: 0.4, z: -0.12, rx: -0.12 }).boite(0.05, 0.05, 0.5, '#8b5e34', { x: p * 0.42, y: 0.03 });
        m.dans({ y: 0.88, rx: 0.75 }, () => m.boite(1.1, 0.05, 0.78, '#e8c795', { r: 0.015 }).boite(0.96, 0.012, 0.64, '#2563eb', { y: 0.032, r: 0.004 }).boite(0.9, 0.016, 0.012, '#ffffff', { y: 0.034, z: 0.12 }).boite(0.012, 0.016, 0.5, '#ffffff', { x: -0.2, y: 0.034 }).boite(0.4, 0.016, 0.012, '#ffffff', { x: 0.18, y: 0.034, z: -0.12 }).boite(1.08, 0.03, 0.05, '#f8fafc', { y: 0.05, z: 0.26 }));
        m.tube([[0.45, 1.1, -0.3], [0.62, 1.5, -0.2], [0.3, 1.72, 0.05]], 0.016, '#1f2937').cylindre(0.05, 0.13, 0.15, '#f59e0b', { x: 0.27, y: 1.68, z: 0.09, rx: 0.5, matiere: 'satin' });
      });
      // La maquette d'un petit immeuble sur son socle
      m.dans({ x: 1.6, z: -0.85, ry: -0.4 }, () => {
        m.boite(0.8, 0.75, 0.66, '#ffffff', { y: 0.38, r: 0.02 }).boite(0.72, 0.03, 0.58, '#9cc98f', { y: 0.77, r: 0.01 });
        m.boite(0.3, 0.5, 0.24, '#f8fafc', { x: -0.12, y: 1.03, z: -0.06, r: 0.01 }).boite(0.24, 0.28, 0.2, '#e2e8f0', { x: 0.17, y: 0.92, z: 0.02, r: 0.01 }).boite(0.32, 0.03, 0.26, '#2563eb', { x: -0.12, y: 1.29, z: -0.06 });
        for (let i = 0; i < 4; i++) for (let j = 0; j < 2; j++) m.boite(0.07, 0.06, 0.01, '#60a5fa', { x: -0.19 + j * 0.13, y: 0.88 + i * 0.105, z: 0.063, r: 0 });
        for (const [x, z] of [[0.28, 0.2], [0.05, 0.21], [-0.28, 0.2]]) m.cylindre(0.012, 0.012, 0.07, '#7c5a34', { x, y: 0.81, z }).sphere(0.05, '#4d8b57', { x, y: 0.88, z });
      });
      // Les rouleaux de plans dans leur panier
      m.cylindre(0.17, 0.14, 0.42, '#b98b52', { x: 0.98, y: 0.21, z: -1.5 });
      for (let i = 0; i < 6; i++) m.cylindre(0.036, 0.036, 0.72, i % 2 ? '#ffffff' : '#bfdbfe', { x: 0.98 + Math.sin(i) * 0.08, y: 0.55, z: -1.5 + Math.cos(i) * 0.08, rx: Math.cos(i) * 0.18, rz: -Math.sin(i) * 0.18 });
      // Sur le bureau : équerre, plan roulé, casque
      m.decoupe([[0, 0], [0.36, 0], [0, 0.36]], 0.012, '#93c5fd', { x: -0.16, y: 0.79, z: 0.38, rx: -Math.PI / 2, matiere: 'satin' });
      m.cylindre(0.04, 0.04, 0.6, '#ffffff', { x: 0.2, y: 0.82, z: 0.36, rz: Math.PI / 2, ry: 0.2 });
      m.dome(0.15, '#facc15', { x: 0.98, y: 0.79, z: 0.2, matiere: 'satin' }).cylindre(0.185, 0.185, 0.02, '#eab308', { x: 0.98, y: 0.785, z: 0.2, matiere: 'satin' });
      pot(m, -1.0, 0.12, ['#2563eb', '#1f2937', '#dc2626'], '#1e3a8a');
    }));
    portable(s, { couleur: '#cbd5e1', logo: '#60a5fa' });
    let trait = 1;
    const plan = toile(900, 480, (c, l, h) => {
      c.fillStyle = '#1d4ed8'; c.fillRect(0, 0, l, h);
      c.strokeStyle = 'rgba(255,255,255,.13)'; c.lineWidth = 1;
      for (let x = 0; x < l; x += 30) { c.beginPath(); c.moveTo(x, 0); c.lineTo(x, h); c.stroke(); }
      for (let y = 0; y < h; y += 30) { c.beginPath(); c.moveTo(0, y); c.lineTo(l, y); c.stroke(); }
      const boites = [['index.html', 340, 40], ['style.css', 70, 200], ['script.js', 610, 200], ['état', 480, 360], ['fonctions', 730, 360]];
      const liens = [[0, 1], [0, 2], [2, 3], [2, 4]];
      const n = Math.ceil(trait * boites.length);
      c.strokeStyle = '#fff'; c.lineWidth = 4; c.fillStyle = '#fff'; c.font = `700 30px ${MONO}`; c.textAlign = 'center';
      liens.forEach(([a, b]) => { if (b < n) { c.beginPath(); c.moveTo(boites[a][1] + 95, boites[a][2] + 74); c.lineTo(boites[b][1] + (b > 2 ? 65 : 95), boites[b][2]); c.stroke(); } });
      boites.slice(0, n).forEach(([nom, x, y], i) => { const w = i > 2 ? 150 : 210; c.strokeRect(x, y, w, 74); c.font = `700 ${i > 2 ? 25 : 30}px ${MONO}`; c.fillText(nom, x + w / 2, y + 47); });
    });
    mural(s, 2.75, 1.47, plan.texture, { cadre: '#1e3a8a', y: 1.55 });
    const dessiner = cadence(1.3, (etat) => {
      const but = etat === 'travail' ? (trait >= 1 ? 0.2 : trait + 0.2) : 1;
      if (Math.abs(but - trait) > 0.01) { trait = but; plan.redessiner(); }
    });
    return (dt, t, etat) => dessiner(dt, etat);
  },

  // L'antre du développeur débutant : néon, code, canard en plastique et pizza froide.
  developpeur(s) {
    s.groupe.add(tapis('#f3c3a2'));
    s.groupe.add(modele((m) => {
      cloison(m, '#252a3d', '#3b4260');
      bureau(m, '#2f3548', '#161a28', { l: 2.5 });
      // Le fauteuil « gamer »
      m.dans({ z: -0.88 }, () => { chaise(m, '#1f2430'); m.boite(0.5, 0.52, 0.1, '#ea580c', { y: 1.2, z: -0.34, rx: -0.08, r: 0.05 }).boite(0.1, 0.6, 0.115, '#ea580c', { y: 0.78, z: -0.29, rx: -0.08, r: 0.02 }); });
      // Deux moniteurs, de part et d'autre
      for (const p of [-1, 1]) m.dans({ x: p * 0.92, z: -0.16, ry: p * 0.42 }, () => {
        m.boite(0.24, 0.02, 0.18, '#111827', { y: 0.785 }).boite(0.05, 0.22, 0.04, '#111827', { y: 0.88 }).boite(0.7, 0.42, 0.035, '#111827', { y: 1.15, r: 0.015 });
        m.boite(0.62, 0.012, 0.01, '#fb923c', { y: 0.955, z: 0.022, matiere: 'lumiere' }).cylindre(0.05, 0.05, 0.008, p < 0 ? '#38bdf8' : '#fb923c', { y: 1.16, z: 0.02, rx: Math.PI / 2, matiere: 'lumiere' });
      });
      // Le canard en plastique, à qui il explique ses bugs
      m.dans({ x: -0.18, y: 0.775, z: 0.3, ry: 0.5, e: 1.25 }, () => {
        m.sphere(0.075, '#fde047', { y: 0.06, e: [1.25, 0.85, 1], matiere: 'satin' }).sphere(0.052, '#fde047', { x: 0.045, y: 0.145, matiere: 'satin' }).cylindre(0.002, 0.022, 0.05, '#f97316', { x: 0.105, y: 0.14, rz: -Math.PI / 2, e: [0.6, 1, 1] });
        for (const p of [-1, 1]) m.sphere(0.008, '#111827', { x: 0.08, y: 0.165, z: p * 0.028 });
      });
      // Canettes, cafés, carton de pizza
      [[0.18, 0.34, '#22c55e'], [0.3, 0.28, '#38bdf8']].forEach(([x, z, c]) => m.cylindre(0.036, 0.036, 0.13, c, { x, y: 0.84, z, matiere: 'metal' }).cylindre(0.03, 0.036, 0.012, '#e5e7eb', { x, y: 0.911, z, matiere: 'metal' }));
      m.cylindre(0.036, 0.036, 0.13, '#ef4444', { x: 1.45, y: 0.04, z: 0.1, rx: Math.PI / 2, rz: 0.5, matiere: 'metal' });
      mug(m, -1.12, 0.28, '#f8fafc'); mug(m, -1.02, 0.36, '#ea580c');
      m.dans({ x: 1.6, z: -0.85, ry: -0.4 }, () => {
        m.boite(0.72, 0.5, 0.5, '#44403c', { y: 0.27, r: 0.03 });
        m.boite(0.56, 0.06, 0.5, '#d6b483', { y: 0.555, r: 0.01 }).boite(0.56, 0.5, 0.03, '#e3c79c', { y: 0.8, z: -0.29, rx: -0.25 });
        m.cylindre(0.2, 0.2, 0.02, '#f2c14e', { y: 0.595 }); [[0.08, 0.05], [-0.09, 0.02], [0, -0.1], [-0.02, 0.11]].forEach(([x, z]) => m.cylindre(0.032, 0.032, 0.012, '#c2410c', { x, y: 0.608, z }));
      });
      // Le sac à dos d'étudiant
      m.dans({ x: -1.6, z: -0.9, ry: 0.4 }, () => m.boite(0.5, 0.66, 0.32, '#0ea5e9', { y: 0.34, r: 0.13 }).boite(0.36, 0.28, 0.14, '#0284c7', { y: 0.22, z: 0.18, r: 0.06 }).tore(0.07, 0.018, '#0c4a6e', { y: 0.7 }));
      // La bande de LED
      m.boite(3.4, 0.03, 0.03, '#fb923c', { y: 0.16, z: FOND + 0.09, matiere: 'lumiere' }).boite(2.2, 0.015, 0.015, '#fb923c', { y: 0.7, z: 0.46, matiere: 'lumiere' });
    }));
    portable(s, { couleur: '#1f2937', logo: '#fb923c' });
    const r = hasard(11);
    const code = Array.from({ length: 34 }, () => ({ retrait: Math.floor(r() * 4), mots: Array.from({ length: 1 + Math.floor(r() * 4) }, () => ({ l: 30 + r() * 95, c: ['#f6a5d4', '#a5e3a0', '#93c5fd', '#f9c97c', '#e6e8ef'][Math.floor(r() * 5)] })) }));
    let avance = 11;
    const ecran = toile(900, 480, (c, l, h, t = 0, etat = 'attente') => {
      c.fillStyle = '#1e2230'; c.fillRect(0, 0, l, h);
      c.fillStyle = '#151824'; c.fillRect(0, 0, l, 50);
      ['index.html', 'style.css', 'script.js'].forEach((x, i) => { if (i === 2) { c.fillStyle = '#1e2230'; c.fillRect(16 + i * 190, 8, 180, 42); } c.fillStyle = i === 2 ? '#fff' : '#8b94ab'; c.font = `600 25px ${MONO}`; c.fillText(x, 30 + i * 190, 37); });
      const fin = Math.floor(avance); const debut = Math.max(0, fin - 10);
      for (let i = debut; i <= fin; i++) {
        const y = 86 + (i - debut) * 36; const ligne = code[i % code.length];
        c.fillStyle = '#596079'; c.font = `500 22px ${MONO}`; c.fillText(String(i + 1).padStart(2), 20, y);
        let x = 74 + ligne.retrait * 40;
        ligne.mots.forEach((mot, k) => { const part = i === fin ? Math.max(0, Math.min(1, (avance % 1) * ligne.mots.length - k)) : 1; c.fillStyle = mot.c; rectangleArrondi(c, x, y - 16, Math.max(0.1, mot.l * 1.4 * part), 16, 5); c.fill(); x += (mot.l * 1.4 + 16) * part; });
        if (i === fin && Math.floor(t * 3) % 2) { c.fillStyle = '#fff'; c.fillRect(x, y - 19, 5, 24); }
      }
      if (etat === 'ko') { c.strokeStyle = '#ef4444'; c.lineWidth = 16; c.strokeRect(8, 8, l - 16, h - 16); }
    });
    mural(s, 2.3, 1.23, ecran.texture, { lumineux: true, cadre: '#0b0d14', y: 1.64, x: 0.52 });
    const neon = toile(256, 256, (c, l) => { c.clearRect(0, 0, l, l); c.font = `800 104px ${MONO}`; c.textAlign = 'center'; c.shadowColor = '#fb923c'; c.shadowBlur = 34; c.fillStyle = '#ffd9b8'; for (let i = 0; i < 3; i++) c.fillText('</>', l / 2, 156); });
    const enseigne = panneau(0.9, 0.9, neon.texture, { lumineux: true, transparent: true });
    enseigne.position.set(-1.2, 1.82, FOND + 0.08);
    s.groupe.add(enseigne);
    const affiche = toile(320, 400, (c, l, h) => { c.fillStyle = '#fef3c7'; c.fillRect(0, 0, l, h); c.fillStyle = '#7c2d12'; c.textAlign = 'center'; c.font = `900 42px ${POLICE}`; ['Ça marche', 'sur ma', 'machine !'].forEach((x, i) => c.fillText(x, l / 2, 120 + i * 54, l - 30)); c.font = '80px serif'; c.fillText('🤷', l / 2, 340); });
    mural(s, 0.52, 0.65, affiche.texture, { x: -1.2, y: 0.98, cadre: '#7c2d12' });
    const redessiner = cadence(12, (t, etat) => ecran.redessiner(t, etat));
    return (dt, t, etat) => {
      if (etat === 'travail') avance += dt * 1.1;
      enseigne.material.opacity = 0.88 + Math.sin(t * 7) * 0.05 + (Math.sin(t * 1.3) > 0.985 ? -0.5 : 0);
      redessiner(dt, t, etat);
    };
  },

  // Le laboratoire : paillasse, éprouvettes, microscope, bocal à bugs et bras qui appuie sans relâche.
  testeur(s) {
    s.groupe.add(tapis('#b5ddbf'));
    s.groupe.add(modele((m) => {
      cloison(m, '#e8f5ec', '#b9dcc5');
      bureau(m, '#ffffff', '#94a3b8');
      m.dans({ z: -0.86 }, () => chaise(m, '#16a34a'));
      // La paillasse, à gauche
      m.dans({ x: -1.6, z: -0.95, ry: 0.4 }, () => {
        m.boite(0.95, 0.84, 0.62, '#f8fafc', { y: 0.42, r: 0.02 }).boite(1.0, 0.05, 0.68, '#475569', { y: 0.86, matiere: 'satin' });
        [['#22c55e', -0.3], ['#38bdf8', -0.05]].forEach(([c, x]) => { m.cylindre(0.03, 0.1, 0.18, c, { x, y: 0.97, z: 0.05, matiere: 'satin' }).cylindre(0.033, 0.118, 0.22, '#e0f2fe', { x, y: 0.99, z: 0.05, matiere: 'verre' }).cylindre(0.028, 0.028, 0.1, '#e0f2fe', { x, y: 1.14, z: 0.05, matiere: 'verre' }); });
        // Le microscope
        m.boite(0.2, 0.03, 0.26, '#1f2937', { x: 0.27, y: 0.9 }).boite(0.05, 0.34, 0.06, '#1f2937', { x: 0.27, y: 1.06, z: -0.1 }).boite(0.05, 0.05, 0.18, '#1f2937', { x: 0.27, y: 1.22, z: -0.03 }).cylindre(0.033, 0.026, 0.24, '#e5e7eb', { x: 0.27, y: 1.16, z: 0.06, matiere: 'metal' }).cylindre(0.028, 0.028, 0.1, '#111827', { x: 0.27, y: 1.33, z: 0.04, rx: -0.3 });
      });
      // Le bocal à bugs
      m.dans({ x: 0.98, y: 0.78, z: 0.12 }, () => {
        [[-0.04, 0.05, 0.02], [0.05, 0.04, -0.03], [0.01, 0.13, 0.03], [-0.02, 0.2, -0.02]].forEach(([x, y, z], i) => {
          m.sphere(0.034, i % 2 ? '#dc2626' : '#7c2d12', { x, y, z, e: [1.2, 0.8, 1], matiere: 'satin' }).sphere(0.017, '#111827', { x: x + 0.036, y, z });
        });
        m.cylindre(0.12, 0.12, 0.28, '#e0f2fe', { y: 0.14, matiere: 'verre' }).cylindre(0.125, 0.125, 0.035, '#16a34a', { y: 0.295 });
      });
      m.boite(0.28, 0.02, 0.38, '#b98b52', { x: 0.05, y: 0.785, z: 0.27, ry: 0.15 }).boite(0.24, 0.012, 0.32, '#ffffff', { x: 0.05, y: 0.8, z: 0.275, ry: 0.15 }).boite(0.1, 0.03, 0.03, '#94a3b8', { x: 0.03, y: 0.81, z: 0.12, ry: 0.15, matiere: 'metal' });
      pot(m, -1.0, 0.2, ['#16a34a', '#dc2626'], '#14532d');
      // Le socle du bouton rouge, à droite
      m.dans({ x: 1.6, z: -0.85, ry: -0.35 }, () => m.boite(0.8, 0.7, 0.62, '#cbd5e1', { y: 0.35, r: 0.03 }).boite(0.8, 0.09, 0.63, '#facc15', { y: 0.6 }).cylindre(0.17, 0.19, 0.06, '#475569', { y: 0.73, z: 0.12 }).cylindre(0.09, 0.11, 0.12, '#334155', { y: 0.76, z: -0.2 }));
    }));
    portable(s, { couleur: '#e5e7eb', logo: '#4ade80' });
    const bouton = modele((m) => m.dome(0.13, '#dc2626', { matiere: 'satin' }));
    const bras = new THREE.Group();
    bras.add(modele((m) => m.boite(0.07, 0.5, 0.07, '#f8fafc', { y: 0.23, r: 0.02, matiere: 'satin' }).sphere(0.06, '#16a34a', { y: 0.48 })));
    const avantBras = new THREE.Group();
    avantBras.position.y = 0.48;
    avantBras.add(modele((m) => m.boite(0.06, 0.06, 0.4, '#f8fafc', { z: 0.2, r: 0.02, matiere: 'satin' }).capsule(0.03, 0.1, '#16a34a', { y: -0.06, z: 0.38 })));
    bras.add(avantBras);
    const socle = new THREE.Group();
    socle.position.set(1.6, 0, -0.85); socle.rotation.y = -0.35;
    bouton.position.set(0, 0.75, 0.12); bras.position.set(0, 0.8, -0.22);
    socle.add(bouton, bras);
    s.groupe.add(socle);
    // Le tableau des critères : chaque test y laisse sa marque.
    s.resultats = [];
    const tableau = toile(900, 480, (c, l, h) => {
      c.fillStyle = '#ffffff'; c.fillRect(0, 0, l, h);
      c.fillStyle = '#14532d'; c.font = `800 38px ${POLICE}`; c.fillText("Critères d'acceptation", 34, 56);
      for (let i = 0; i < 8; i++) {
        const x = 34 + Math.floor(i / 4) * 430; const y = 92 + (i % 4) * 94; const v = s.resultats[i];
        c.fillStyle = v === undefined ? '#f1f5f9' : v ? '#dcfce7' : '#fee2e2'; rectangleArrondi(c, x, y, 402, 78, 14); c.fill();
        c.fillStyle = v === undefined ? '#94a3b8' : v ? '#15803d' : '#b91c1c'; c.font = `900 48px ${POLICE}`; c.fillText(v === undefined ? '☐' : v ? '✔' : '✘', x + 18, y + 57);
        c.font = `800 34px ${MONO}`; c.fillText(`CA${i + 1}`, x + 84, y + 51); c.globalAlpha = 0.3; c.fillRect(x + 176, y + 33, 180 - (i % 3) * 34, 12); c.globalAlpha = 1;
      }
    });
    s.marquer = (i, ok) => { s.resultats[i] = ok; tableau.redessiner(); };
    s.effacer = () => { s.resultats = []; tableau.redessiner(); };
    mural(s, 2.75, 1.47, tableau.texture, { cadre: '#86c79b', y: 1.55 });
    return (dt, t, etat) => {
      const appui = etat === 'travail' ? Math.max(0, Math.sin(t * 5.5)) : 0;
      avantBras.rotation.x = vers(avantBras.rotation.x, 0.12 + appui * 0.42, 22, dt);
      bouton.scale.y = vers(bouton.scale.y, appui > 0.75 ? 0.45 : 1, 26, dt);
    };
  },

  // La bibliothèque : des livres, une lampe de lecture, une loupe et un crayon rouge géants.
  'code-reviewer'(s) {
    s.groupe.add(tapis('#e8b4b4'));
    const r = hasard(33);
    s.groupe.add(modele((m) => {
      cloison(m, '#6b2a2a', '#4a1d1d');
      bureau(m, '#7a4326', '#4a2614');
      m.dans({ z: -0.86 }, () => { chaise(m, '#5b1a1a'); m.boite(0.12, 0.3, 0.5, '#5b1a1a', { x: -0.33, y: 0.58, r: 0.05 }).boite(0.12, 0.3, 0.5, '#5b1a1a', { x: 0.33, y: 0.58, r: 0.05 }); });
      // Les étagères couvrent le mur du fond
      m.boite(3.3, 2.0, 0.05, '#4a2614', { y: 1.12, z: FOND + 0.1 });
      for (const x of [-1.65, -0.55, 0.55, 1.65]) m.boite(0.06, 2.05, 0.32, '#8a5230', { x, y: 1.12, z: FOND + 0.25 });
      for (let e = 0; e < 5; e++) m.boite(3.36, 0.05, 0.32, '#8a5230', { y: 0.14 + e * 0.49, z: FOND + 0.25 });
      const teintes = ['#b91c1c', '#1d4ed8', '#15803d', '#b45309', '#7c3aed', '#0f766e', '#f1e3c4', '#374151', '#be185d'];
      for (let e = 0; e < 4; e++) for (let k = 0; k < 3; k++) {
        let x = -1.6 + k * 1.1;
        const limite = x + 0.99;
        while (x < limite) {
          const l = 0.045 + r() * 0.05; const h = 0.27 + r() * 0.13;
          if (r() < 0.07) { x += 0.09; continue; }
          m.boite(l, h, 0.2, teintes[Math.floor(r() * teintes.length)], { x: x + l / 2, y: 0.165 + e * 0.49 + h / 2, z: FOND + 0.28, r: 0.008 });
          x += l + 0.006;
        }
      }
      // La lampe verte de bibliothèque
      m.boite(0.24, 0.03, 0.15, '#b8860b', { x: -0.98, y: 0.79, z: -0.1, matiere: 'metal' }).cylindre(0.013, 0.013, 0.32, '#b8860b', { x: -0.98, y: 0.95, z: -0.1, matiere: 'metal' });
      m.cylindre(0.1, 0.1, 0.36, '#15803d', { x: -0.98, y: 1.12, z: -0.06, rz: Math.PI / 2, e: [1, 1, 1.1], matiere: 'satin' }).boite(0.3, 0.012, 0.13, '#fef9c3', { x: -0.98, y: 1.015, z: -0.06, matiere: 'lumiere' });
      // Des piles de code imprimé, annoté en rouge
      for (let i = 0; i < 9; i++) m.boite(0.3, 0.014, 0.4, i % 2 ? '#ffffff' : '#f1ece0', { x: 0.98, y: 0.785 + i * 0.015, z: 0.1, ry: (r() - 0.5) * 0.2, r: 0.003 });
      m.boite(0.3, 0.008, 0.4, '#ffffff', { x: 0.05, y: 0.78, z: 0.25, ry: 0.1, r: 0.002 });
      for (let i = 0; i < 4; i++) m.boite(0.2 - i * 0.02, 0.006, 0.014, i === 1 ? '#dc2626' : '#9ca3af', { x: 0.03, y: 0.787, z: 0.14 + i * 0.06, ry: 0.1, r: 0 });
      // Le crayon rouge géant
      m.dans({ x: 1.62, z: -0.95, rz: -0.13, rx: -0.12 }, () => {
        m.cylindre(0.1, 0.1, 1.35, '#dc2626', { y: 0.98, cotes: 6, matiere: 'satin' }).cylindre(0.1, 0.02, 0.24, '#f3d5a7', { y: 0.185, cotes: 6 }).cylindre(0.024, 0.002, 0.07, '#7f1d1d', { y: 0.035 });
        m.cylindre(0.105, 0.105, 0.1, '#d4d4d8', { y: 1.7, matiere: 'metal' }).cylindre(0.1, 0.1, 0.13, '#f9a8d4', { y: 1.81 });
      });
      // La pile de gros livres et la loupe
      [['#1d4ed8', 0.6], ['#b45309', 0.54], ['#15803d', 0.5]].forEach(([c, l], i) => m.boite(l, 0.13, 0.42, c, { x: -1.6, y: 0.08 + i * 0.135, z: -0.8, ry: i * 0.25 - 0.1, r: 0.02 }).boite(l - 0.04, 0.09, 0.425, '#fffbeb', { x: -1.58, y: 0.08 + i * 0.135, z: -0.8, ry: i * 0.25 - 0.1, r: 0.01 }));
      m.dans({ x: -1.6, y: 0.5, z: -0.8, rz: 0.35 }, () => m.cylindre(0.035, 0.045, 0.42, '#3f1d1d', { y: 0.18 }).tore(0.25, 0.032, '#b8860b', { y: 0.63, matiere: 'metal' }).cylindre(0.24, 0.24, 0.02, '#dbeafe', { y: 0.63, rx: Math.PI / 2, matiere: 'verre' }));
      pot(m, 0.62, -0.25, ['#dc2626', '#dc2626', '#dc2626', '#dc2626'], '#3f1d1d');
    }));
    portable(s, { couleur: '#57534e', logo: '#f87171' });
    return null;
  },

  // La salle des serveurs : baies clignotantes, écran de contrôle et fusée prête à décoller.
  devops(s) {
    s.groupe.add(tapis('#b9c2cf'));
    s.groupe.add(modele((m) => {
      cloison(m, '#334155', '#64748b');
      bureau(m, '#94a3b8', '#1e293b');
      m.dans({ z: -0.86 }, () => chaise(m, '#475569'));
      // Deux baies de serveurs
      for (const x of [-1.62, -0.98]) m.boite(0.58, 1.95, 0.5, '#0f172a', { x, y: 0.99, z: -1.55, r: 0.02, matiere: 'satin' });
      m.tube([[-1.3, 1.95, -1.6], [-0.9, 2.25, -1.7], [-0.2, 2.15, -1.8]], 0.022, '#f59e0b').tube([[-1.55, 1.95, -1.6], [-1.0, 2.36, -1.7], [-0.1, 2.28, -1.8]], 0.022, '#38bdf8');
      // Le pas de tir
      m.cylindre(0.5, 0.56, 0.1, '#475569', { x: 1.55, y: 0.05, z: -0.85, cotes: 32 }).cylindre(0.38, 0.38, 0.03, '#facc15', { x: 1.55, y: 0.11, z: -0.85, cotes: 32 }).cylindre(0.3, 0.3, 0.035, '#334155', { x: 1.55, y: 0.112, z: -0.85, cotes: 32 });
      m.boite(0.07, 1.25, 0.07, '#dc2626', { x: 1.95, y: 0.7, z: -1.0 }).boite(0.28, 0.05, 0.05, '#dc2626', { x: 1.84, y: 1.1, z: -0.97 });
      // Sur le bureau : le globe, la boîte à outils, le café
      m.sphere(0.14, '#38bdf8', { x: 0.98, y: 1.0, z: 0.1, matiere: 'satin' }).tore(0.165, 0.01, '#fbbf24', { x: 0.98, y: 1.0, z: 0.1, rz: 0.4, matiere: 'metal' }).cylindre(0.02, 0.08, 0.08, '#fbbf24', { x: 0.98, y: 0.81, z: 0.1, matiere: 'metal' });
      [[0.03, 0.07, 0.11], [-0.07, 0.04, 0.1], [0.06, -0.05, 0.1]].forEach(([x, y, z], i) => m.sphere(0.06, '#22c55e', { x: 0.98 + x, y: 1.0 + y, z: 0.1 + z * 0.75, e: [1, 0.7, 0.4 + i * 0.05] }));
      m.boite(0.38, 0.16, 0.2, '#dc2626', { x: -0.05, y: 0.86, z: 0.3, r: 0.02, matiere: 'satin' }).boite(0.2, 0.025, 0.03, '#1f2937', { x: -0.05, y: 0.98, z: 0.3 });
      mug(m, -1.0, 0.25, '#f59e0b');
    }));
    portable(s, { couleur: '#475569', logo: '#fbbf24' });

    const r = hasard(3);
    const vitesses = Array.from({ length: 60 }, () => 0.6 + r() * 4);
    const baie = toile(256, 860, (c, l, h, t = 0, etat = 'attente') => {
      c.fillStyle = '#0f172a'; c.fillRect(0, 0, l, h);
      for (let i = 0; i < 14; i++) {
        const y = 12 + i * 60;
        c.fillStyle = '#1e293b'; rectangleArrondi(c, 12, y, l - 24, 50, 7); c.fill();
        c.fillStyle = '#334155'; for (let k = 0; k < 6; k++) c.fillRect(28 + k * 15, y + 12, 7, 26);
        for (let k = 0; k < 4; k++) { const v = vitesses[i * 4 + k] * (etat === 'travail' ? 3 : 1); c.fillStyle = Math.sin(t * v + i * k) > 0 ? ['#4ade80', '#4ade80', '#38bdf8', '#fbbf24'][k] : '#14532d'; c.beginPath(); c.arc(142 + k * 26, y + 25, 7, 0, 7); c.fill(); }
      }
    });
    for (const x of [-1.62, -0.98]) { const f = panneau(0.52, 1.84, baie.texture, { lumineux: true }); f.position.set(x, 0.99, -1.297); s.groupe.add(f); }
    const mesures = Array.from({ length: 40 }, () => 0.3 + r() * 0.3);
    const controle = toile(700, 420, (c, l, h, etat = 'attente') => {
      c.fillStyle = '#0b1220'; c.fillRect(0, 0, l, h);
      const enLigne = etat === 'fini';
      c.fillStyle = enLigne ? '#4ade80' : '#94a3b8'; c.font = `800 38px ${POLICE}`; c.fillText(enLigne ? '● SITE EN LIGNE' : etat === 'travail' ? '● PUBLICATION…' : '○ EN ATTENTE', 30, 62);
      c.strokeStyle = enLigne ? '#4ade80' : '#38bdf8'; c.lineWidth = 6; c.beginPath();
      mesures.forEach((v, i) => c[i ? 'lineTo' : 'moveTo'](20 + (i * (l - 40)) / 39, h - 40 - v * 240)); c.stroke();
      c.strokeStyle = 'rgba(255,255,255,.12)'; c.lineWidth = 2; for (let i = 0; i < 4; i++) { c.beginPath(); c.moveTo(20, 130 + i * 75); c.lineTo(l - 20, 130 + i * 75); c.stroke(); }
    });
    mural(s, 1.75, 1.05, controle.texture, { lumineux: true, x: 0.72, y: 1.68, cadre: '#0b1220' });

    const fusee = new THREE.Group();
    fusee.position.set(1.55, 0.13, -0.85);
    fusee.add(modele((m) => {
      m.tour([[0, 0.12], [0.13, 0.12], [0.18, 0.4], [0.17, 0.75], [0.1, 1.02], [0, 1.2]], '#f8fafc', { matiere: 'satin' }).tour([[0.125, 0.955], [0.1, 1.022], [0, 1.202]], '#dc2626', { matiere: 'satin', e: [1.04, 1, 1.04] });
      m.cylindre(0.07, 0.11, 0.1, '#475569', { y: 0.08, matiere: 'metal' }).tore(0.062, 0.016, '#64748b', { y: 0.72, z: 0.17, matiere: 'metal' }).sphere(0.056, '#38bdf8', { y: 0.72, z: 0.155, matiere: 'satin' });
      for (let i = 0; i < 3; i++) m.dans({ ry: (i * Math.PI * 2) / 3 + Math.PI }, () => m.decoupe([[0.12, 0.42], [0.31, 0.12], [0.31, 0], [0.13, 0.14]], 0.03, '#dc2626', { z: -0.015, matiere: 'satin' }));
    }));
    const flamme = new THREE.Mesh(new THREE.ConeGeometry(0.1, 0.55, 16), new THREE.MeshBasicMaterial({ color: '#fbbf24', transparent: true, opacity: 0.9 }));
    flamme.rotation.x = Math.PI; flamme.position.y = -0.2; flamme.visible = false;
    fusee.add(flamme);
    s.groupe.add(fusee);
    let vol = -1;
    s.decoller = () => { vol = 0; };
    s.reposer = () => { vol = -1; fusee.position.y = 0.13; fusee.visible = true; flamme.visible = false; };
    const leds = cadence(7, (t, etat) => baie.redessiner(t, etat));
    const courbe = cadence(5, (etat) => { mesures.shift(); mesures.push(etat === 'attente' ? 0.12 + Math.random() * 0.06 : 0.35 + Math.random() * 0.45); controle.redessiner(etat); });
    return (dt, t, etat) => {
      leds(dt, t, etat); courbe(dt, etat);
      if (vol < 0) return;
      vol += dt;
      flamme.visible = true;
      flamme.scale.set(1 + Math.sin(t * 50) * 0.15, 1 + Math.sin(t * 37) * 0.25, 1);
      fusee.position.x = 1.55 + (vol < 0.9 ? Math.sin(t * 70) * 0.012 : 0);
      if (vol > 0.9) fusee.position.y = 0.13 + (vol - 0.9) ** 2 * 1.5;
      if (fusee.position.y > 16) fusee.visible = false;
    };
  },
};
