// Les personnages : de petits robots articulés, chacun avec la tenue de son métier.

import * as THREE from 'three';
import { modele, vers, toile, panneau, POLICE } from './outils3d.js';

const TENUES = {
  orchestrateur: { haut: '#1f2937', bas: '#111827' },
  securite: { haut: '#134e4a', bas: '#1e293b' },
  'product-manager': { haut: '#ede9fe', bas: '#4c1d95' },
  architecte: { haut: '#dbeafe', bas: '#1e3a8a' },
  developpeur: { haut: '#334155', bas: '#1e293b' },
  testeur: { haut: '#f8fafc', bas: '#14532d' },
  'code-reviewer': { haut: '#7f1d1d', bas: '#3f1d1d' },
  devops: { haut: '#f59e0b', bas: '#334155' },
};

// Ce que chacun porte : `tete` et `buste` ajoutent des formes à la maquette correspondante.
const ACCESSOIRES = {
  orchestrateur: {
    buste(m) {
      m.boite(0.24, 0.44, 0.03, '#ffffff', { y: 0.02, z: 0.215 });
      m.decoupe([[-0.15, 0.08], [0, 0.02], [0.15, 0.08], [0.15, -0.08], [0, -0.02], [-0.15, -0.08]], 0.05, '#dc2626', { y: 0.22, z: 0.22, matiere: 'satin' });
      m.sphere(0.018, '#1f2937', { y: 0.06, z: 0.235 }).sphere(0.018, '#1f2937', { y: -0.06, z: 0.235 });
    },
  },
  securite: {
    tete(m) {
      m.cylindre(0.4, 0.42, 0.13, '#0f3d3a', { y: 0.36 }).cylindre(0.47, 0.4, 0.1, '#134e4a', { y: 0.46 });
      m.boite(0.56, 0.035, 0.26, '#0b2422', { y: 0.3, z: 0.42, rx: 0.12, matiere: 'satin' });
      m.decoupe([[0, 0.08], [0.07, 0.05], [0.06, -0.03], [0, -0.08], [-0.06, -0.03], [-0.07, 0.05]], 0.02, '#fbbf24', { y: 0.42, z: 0.42, matiere: 'metal' });
    },
    buste(m) {
      m.decoupe([[0, 0.09], [0.08, 0.06], [0.07, -0.03], [0, -0.09], [-0.07, -0.03], [-0.08, 0.06]], 0.02, '#fbbf24', { x: -0.16, y: 0.1, z: 0.21, matiere: 'metal' });
      m.boite(0.62, 0.07, 0.44, '#0b1220', { y: -0.24 }).boite(0.1, 0.09, 0.03, '#d4d4d8', { y: -0.24, z: 0.22, matiere: 'metal' });
    },
  },
  'product-manager': {
    tete(m) {
      m.boite(0.2, 0.2, 0.012, '#fde047', { x: 0.2, y: 0.25, z: 0.315, rz: -0.12 });
      m.cylindre(0.022, 0.022, 0.34, '#f97316', { x: 0.42, y: 0.12, z: 0.05, rx: 1.35 });
    },
    buste(m) { m.decoupe([[-0.05, 0.22], [0.05, 0.22], [0.04, 0.15], [0.07, -0.12], [0, -0.2], [-0.07, -0.12], [-0.04, 0.15]], 0.03, '#7c3aed', { z: 0.21, matiere: 'satin' }); },
  },
  architecte: {
    tete(m) {
      m.dome(0.46, '#facc15', { y: 0.2, e: [1, 0.72, 0.9], matiere: 'satin' });
      m.cylindre(0.53, 0.53, 0.045, '#eab308', { y: 0.21, e: [1, 1, 0.95], matiere: 'satin' });
      m.boite(0.09, 0.05, 0.78, '#fef08a', { y: 0.51, matiere: 'satin' });
    },
    buste(m) {
      m.boite(0.13, 0.5, 0.03, '#f97316', { x: -0.19, y: 0, z: 0.212 }).boite(0.13, 0.5, 0.03, '#f97316', { x: 0.19, y: 0, z: 0.212 });
      m.boite(0.63, 0.06, 0.45, '#fef9c3', { y: -0.08 });
    },
  },
  developpeur: {
    tete(m) {
      m.tore(0.43, 0.035, '#111827', { arc: Math.PI, y: 0.08, matiere: 'satin' });
      for (const s of [-1, 1]) m.cylindre(0.15, 0.15, 0.1, '#111827', { x: s * 0.44, y: 0.02, rz: Math.PI / 2, matiere: 'satin' }).cylindre(0.1, 0.1, 0.11, '#ea580c', { x: s * 0.45, y: 0.02, rz: Math.PI / 2 });
      m.tube([[-0.44, -0.03, 0.08], [-0.42, -0.16, 0.28], [-0.24, -0.22, 0.4]], 0.014, '#111827').sphere(0.035, '#111827', { x: -0.22, y: -0.22, z: 0.41 });
    },
    buste(m) {
      m.tore(0.21, 0.07, '#475569', { y: 0.29, z: -0.05, rx: Math.PI / 2 - 0.25 });
      m.boite(0.34, 0.16, 0.04, '#293548', { y: -0.13, z: 0.21, r: 0.05 });
      m.cylindre(0.008, 0.008, 0.2, '#f8fafc', { x: -0.06, y: 0.14, z: 0.225 }).cylindre(0.008, 0.008, 0.2, '#f8fafc', { x: 0.06, y: 0.14, z: 0.225 });
    },
  },
  testeur: {
    tete(m) {
      for (const s of [-1, 1]) m.tore(0.12, 0.035, '#111827', { x: s * 0.15, y: 0.33, z: 0.25, rx: -0.75, matiere: 'satin' }).cylindre(0.11, 0.11, 0.02, '#86efac', { x: s * 0.15, y: 0.33, z: 0.25, rx: Math.PI / 2 - 0.75, matiere: 'satin' });
      m.boite(0.82, 0.05, 0.64, '#111827', { y: 0.27 });
    },
    buste(m) {
      m.decoupe([[-0.13, 0.28], [0.13, 0.28], [0, -0.05]], 0.02, '#16a34a', { z: 0.205 });
      m.boite(0.68, 0.24, 0.5, '#f1f5f9', { y: -0.34 });
      m.boite(0.13, 0.13, 0.02, '#e2e8f0', { x: 0.18, y: 0.02, z: 0.215 }).cylindre(0.012, 0.012, 0.13, '#16a34a', { x: 0.18, y: 0.08, z: 0.235 });
    },
  },
  'code-reviewer': {
    tete(m) {
      for (const s of [-1, 1]) m.tore(0.125, 0.022, '#1c0a0a', { x: s * 0.155, y: 0.03, z: 0.35, matiere: 'satin' });
      m.boite(0.08, 0.022, 0.03, '#1c0a0a', { y: 0.04, z: 0.35 });
      m.boite(0.24, 0.05, 0.05, '#fca5a5', { x: -0.16, y: 0.21, z: 0.32, rz: -0.12 }).boite(0.24, 0.05, 0.05, '#fca5a5', { x: 0.16, y: 0.21, z: 0.32, rz: 0.12 });
    },
    buste(m) {
      m.decoupe([[-0.14, 0.28], [0.14, 0.28], [0, 0]], 0.02, '#fff7ed', { z: 0.205 });
      m.decoupe([[-0.04, 0.2], [0.04, 0.2], [0.05, -0.02], [0, -0.1], [-0.05, -0.02]], 0.03, '#1c0a0a', { z: 0.215 });
    },
  },
  devops: {
    tete(m) {
      m.dome(0.44, '#1e293b', { y: 0.2, e: [1, 0.62, 0.86] }).boite(0.56, 0.04, 0.3, '#f59e0b', { y: 0.275, z: 0.45, rx: 0.1, r: 0.018 });
      m.sphere(0.04, '#f59e0b', { y: 0.475 });
    },
    buste(m) {
      m.boite(0.13, 0.5, 0.03, '#fef3c7', { x: -0.16, z: 0.212 }).boite(0.13, 0.5, 0.03, '#fef3c7', { x: 0.16, z: 0.212 });
      m.boite(0.65, 0.09, 0.46, '#78350f', { y: -0.24 }).boite(0.13, 0.18, 0.08, '#92400e', { x: 0.27, y: -0.28, z: 0.2 }).cylindre(0.02, 0.02, 0.24, '#cbd5e1', { x: 0.27, y: -0.15, z: 0.2, matiere: 'metal' });
    },
  },
};

const POSES = {
  // [épaule, coude, ouverture] pour chaque bras ; les angles négatifs vont vers l'avant.
  repos: { g: [-0.05, -0.15, 0.12], d: [-0.05, -0.15, 0.12], tete: 0 },
  bureau: { g: [-0.75, -0.75, 0.02], d: [-0.75, -0.75, 0.02], tete: 0.12 },
  taper: { g: [-0.8, -0.72, 0], d: [-0.8, -0.72, 0], tete: 0.2 },
  porter: { g: [-0.05, -0.2, 0.12], d: [-0.95, -1.0, 0.42], tete: 0 },
  tendre: { g: [-0.05, -0.2, 0.12], d: [-1.45, -0.12, 0.05], tete: 0.15 },
  fete: { g: [-2.9, -0.2, 0.35], d: [-2.9, -0.2, 0.35], tete: -0.18 },
  depite: { g: [-1.25, -2.05, -0.12], d: [-1.25, -2.05, -0.12], tete: 0.42 },
};

export class Robot {
  constructor(id, couleur) {
    this.id = id;
    this.pose = 'repos';
    this.assis = false;
    this.vitesse = 0;       // vitesse de marche actuelle, qui anime les jambes
    this.phase = Math.random() * 10;
    this.regard = 0;        // rotation de la tête, vers un visiteur par exemple
    this.triste = false;
    this.saut = 0;
    this.racine = new THREE.Group();
    this.corps = new THREE.Group();
    this.racine.add(this.corps);

    const tenue = TENUES[id];
    const acc = ACCESSOIRES[id] || {};
    const buste = modele((m) => { m.boite(0.6, 0.6, 0.42, tenue.haut, { r: 0.14 }); acc.buste?.(m); });
    buste.position.y = 0.83;
    this.corps.add(buste);

    this.tete = new THREE.Group();
    this.tete.position.y = 1.18;
    const crane = modele((m) => {
      m.cylindre(0.1, 0.12, 0.12, '#94a3b8', { y: 0, matiere: 'metal' });
      m.dans({ y: 0.34 }, () => {
        m.boite(0.86, 0.64, 0.62, couleur, { r: 0.17, matiere: 'satin' });
        m.boite(0.68, 0.38, 0.05, '#fffdf8', { y: 0.02, z: 0.3, r: 0.12, matiere: 'satin' });
        for (const s of [-1, 1]) m.cylindre(0.09, 0.09, 0.07, '#94a3b8', { x: s * 0.44, rz: Math.PI / 2, matiere: 'metal' });
        acc.tete?.(m);
      });
      if (!['architecte', 'securite', 'devops'].includes(id)) m.cylindre(0.018, 0.018, 0.2, '#64748b', { y: 0.74, matiere: 'metal' });
    });
    this.tete.add(crane);
    const noir = new THREE.MeshStandardMaterial({ color: '#1f2430', roughness: 0.25 });
    this.yeux = [-1, 1].map((s) => {
      const oeil = new THREE.Mesh(new THREE.SphereGeometry(id === 'code-reviewer' ? 0.05 : 0.064, 14, 12), noir);
      oeil.position.set(s * 0.155, 0.37, 0.325);
      oeil.scale.z = 0.5;
      this.tete.add(oeil);
      return oeil;
    });
    this.bouche = new THREE.Mesh(new THREE.TorusGeometry(0.085, 0.017, 8, 16, Math.PI), noir);
    this.bouche.position.set(0, 0.29, 0.328);
    this.bouche.rotation.z = Math.PI;
    this.tete.add(this.bouche);
    this.antenne = new THREE.Mesh(new THREE.SphereGeometry(0.06, 14, 12), new THREE.MeshStandardMaterial({ color: couleur, emissive: couleur, emissiveIntensity: 0.4, roughness: 0.4 }));
    this.antenne.position.y = 0.87;
    if (!['architecte', 'securite', 'devops'].includes(id)) this.tete.add(this.antenne);
    this.corps.add(this.tete);

    this.bras = {};
    for (const [cote, s] of [['g', 1], ['d', -1]]) {
      const epaule = new THREE.Group();
      epaule.position.set(s * 0.36, 1.05, 0);
      epaule.add(modele((m) => m.capsule(0.085, 0.17, tenue.haut, { y: -0.12 })));
      const coude = new THREE.Group();
      coude.position.y = -0.26;
      coude.add(modele((m) => m.capsule(0.072, 0.15, tenue.haut, { y: -0.1 }).sphere(0.095, couleur, { y: -0.25, matiere: 'satin' })));
      epaule.add(coude);
      this.corps.add(epaule);
      this.bras[cote] = { epaule, coude, s };
    }
    this.jambes = [-1, 1].map((s) => {
      const hanche = new THREE.Group();
      hanche.position.set(s * 0.15, 0.52, 0);
      hanche.add(modele((m) => m.capsule(0.1, 0.24, tenue.bas, { y: -0.2 }).boite(0.22, 0.13, 0.34, couleur, { y: -0.45, z: 0.05, r: 0.06, matiere: 'satin' })));
      this.corps.add(hanche);
      return hanche;
    });

    // Le papier qu'il porte. Il le tient du côté du spectateur (`cote` : -1 main droite, 1 main gauche)
    // et le tourne vers lui (`orientation`), pour que le nom du fichier reste lisible pendant tout le trajet.
    this.cote = -1;
    this.orientation = 0;
    this.main = new THREE.Group();
    this.main.position.set(-0.74, 1.3, 0.34);
    this.corps.add(this.main);

    if (id === 'developpeur') {
      const { texture } = toile(128, 128, (c, l, h) => {
        c.fillStyle = '#fff'; c.beginPath(); c.arc(64, 64, 62, 0, 7); c.fill();
        c.lineWidth = 10; c.strokeStyle = '#dc2626'; c.beginPath(); c.arc(64, 64, 56, 0, 7); c.stroke();
        c.fillStyle = '#dc2626'; c.font = `900 78px ${POLICE}`; c.textAlign = 'center'; c.textBaseline = 'middle'; c.fillText('A', l / 2, h / 2 + 5);
      });
      const badge = panneau(0.2, 0.2, texture, { transparent: true });
      badge.position.set(0.17, 0.95, 0.222);
      this.corps.add(badge);
    }
    this.racine.traverse((o) => { if (o.isMesh) { o.castShadow ||= !o.material.transparent; o.userData.agent = id; } });
  }

  animer(dt, t) {
    const p = POSES[this.pose];
    const marche = Math.min(1, this.vitesse / 2);
    this.phase += dt * (2 + this.vitesse * 2.6);
    const balance = Math.sin(this.phase) * 0.62 * marche;
    const travail = this.pose === 'taper' ? 1 : 0;

    for (const cote of ['g', 'd']) {
      const { epaule, coude, s } = this.bras[cote];
      const porteur = this.cote < 0 ? 'd' : 'g';
      const libre = !(cote === porteur && ['porter', 'tendre'].includes(this.pose));
      const [a, b, c] = ['porter', 'tendre'].includes(this.pose) ? p[cote === porteur ? 'd' : 'g'] : p[cote];
      const frappe = travail * Math.sin(t * 15 + (cote === 'g' ? 0 : 2.1)) * 0.11;
      const fete = this.pose === 'fete' ? Math.sin(t * 9 + s) * 0.25 : 0;
      epaule.rotation.x = vers(epaule.rotation.x, a + (libre ? balance * s * 0.9 : 0) + fete, 11, dt);
      epaule.rotation.z = vers(epaule.rotation.z, s * c, 11, dt);
      coude.rotation.x = vers(coude.rotation.x, b + frappe - marche * (libre ? 0.35 : 0), 14, dt);
    }
    this.jambes.forEach((j, i) => { j.rotation.x = vers(j.rotation.x, this.assis ? -1.5 : (i ? 1 : -1) * balance, 14, dt); });

    this.saut = this.pose === 'fete' ? Math.abs(Math.sin(t * 6 + this.racine.position.x)) * (this.assis ? 0.09 : 0.24) : vers(this.saut, 0, 10, dt);
    this.corps.position.y = this.saut + Math.abs(Math.sin(this.phase)) * 0.055 * marche + Math.sin(t * 1.9 + this.racine.position.x) * 0.008 * (1 - marche);
    this.corps.rotation.x = vers(this.corps.rotation.x, marche * 0.07, 8, dt);
    this.main.position.x = vers(this.main.position.x, this.cote * 0.74, 9, dt);
    this.main.rotation.y = vers(this.main.rotation.y, this.orientation, 9, dt);
    this.tete.rotation.x = vers(this.tete.rotation.x, p.tete + travail * Math.sin(t * 2.3) * 0.05, 8, dt);
    this.tete.rotation.y = vers(this.tete.rotation.y, this.regard + (this.pose === 'bureau' ? Math.sin(t * 0.5 + this.racine.position.z) * 0.22 : travail * Math.sin(t * 1.3) * 0.16), 6, dt);
    this.tete.rotation.z = vers(this.tete.rotation.z, this.triste ? 0.14 : 0, 6, dt);

    const clin = (t * 0.27 + this.racine.position.x * 0.13) % 1 < 0.025 ? 0.1 : 1;
    this.yeux.forEach((o) => { o.scale.y = vers(o.scale.y, clin, 40, dt); });
    this.bouche.rotation.z = this.triste ? 0 : Math.PI;
    this.bouche.position.y = this.triste ? 0.23 : 0.29;
    this.antenne.material.emissiveIntensity = travail ? 0.7 + Math.sin(t * 9) * 0.6 : 0.3;
  }
}
