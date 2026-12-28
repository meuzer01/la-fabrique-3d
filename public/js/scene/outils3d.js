// Petite boîte à outils de modélisation : des formes simples, colorées, fusionnées pour rester légères.

import * as THREE from 'three';
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js';
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js';

const MATIERES = {
  mat: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.82, metalness: 0 }),
  satin: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.38, metalness: 0.02 }),
  metal: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.32, metalness: 0.75 }),
  verre: () => new THREE.MeshStandardMaterial({ vertexColors: true, roughness: 0.08, metalness: 0, transparent: true, opacity: 0.32, depthWrite: false }),
  lumiere: () => new THREE.MeshBasicMaterial({ vertexColors: true, toneMapped: false }),
};
const cache = {};
const matiere = (nom) => (cache[nom] ??= MATIERES[nom]());

// Une maquette accumule des formes, puis les fusionne : un seul objet par matière, quel que soit leur nombre.
export class Maquette {
  constructor() {
    this.lots = new Map();
    this.repere = new THREE.Matrix4();
  }

  // Tout ce qui est ajouté dans `fn` est placé dans ce repère local.
  dans({ x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, e = 1 }, fn) {
    const avant = this.repere.clone();
    this.repere.multiply(transformation(x, y, z, rx, ry, rz, e));
    fn(this);
    this.repere.copy(avant);
    return this;
  }

  ajouter(geometrie, couleur, { x = 0, y = 0, z = 0, rx = 0, ry = 0, rz = 0, e = 1, matiere: nom = 'mat' } = {}) {
    let g = geometrie.index ? geometrie.toNonIndexed() : geometrie;
    for (const attribut of Object.keys(g.attributes)) if (!['position', 'normal'].includes(attribut)) g.deleteAttribute(attribut);
    g.applyMatrix4(this.repere.clone().multiply(transformation(x, y, z, rx, ry, rz, e)));
    const c = new THREE.Color(couleur);
    const n = g.attributes.position.count;
    const couleurs = new Float32Array(n * 3);
    for (let i = 0; i < n; i++) couleurs.set([c.r, c.g, c.b], i * 3);
    g.setAttribute('color', new THREE.BufferAttribute(couleurs, 3));
    if (!this.lots.has(nom)) this.lots.set(nom, []);
    this.lots.get(nom).push(g);
    return this;
  }

  boite(l, h, p, couleur, o = {}) {
    // Seuls les objets assez gros ont des arêtes arrondies : sur les petits, on ne verrait pas la différence.
    const mini = Math.min(l, h, p);
    const r = Math.min(o.r ?? 0.03, mini / 2.02);
    const arrondi = r > 0.004 && mini >= (o.r === undefined ? 0.06 : 0.03);
    return this.ajouter(arrondi ? new RoundedBoxGeometry(l, h, p, r > 0.08 ? 3 : 1, r) : new THREE.BoxGeometry(l, h, p), couleur, o);
  }
  cylindre(haut, bas, h, couleur, o = {}) { return this.ajouter(new THREE.CylinderGeometry(haut, bas, h, o.cotes ?? 24), couleur, o); }
  sphere(r, couleur, o = {}) { const n = o.cotes ?? (r < 0.07 ? 12 : 22); return this.ajouter(new THREE.SphereGeometry(r, n, Math.round(n * 0.7)), couleur, o); }
  dome(r, couleur, o = {}) { return this.ajouter(new THREE.SphereGeometry(r, 24, 12, 0, Math.PI * 2, 0, Math.PI / 2), couleur, o); }
  capsule(r, h, couleur, o = {}) { return this.ajouter(new THREE.CapsuleGeometry(r, h, 6, 14), couleur, o); }
  tore(r, epaisseur, couleur, o = {}) { return this.ajouter(new THREE.TorusGeometry(r, epaisseur, 10, 32, o.arc ?? Math.PI * 2), couleur, o); }
  tour(profil, couleur, o = {}) { return this.ajouter(new THREE.LatheGeometry(profil.map(([a, b]) => new THREE.Vector2(a, b)), 24), couleur, o); }
  tube(points, r, couleur, o = {}) {
    const courbe = new THREE.CatmullRomCurve3(points.map((p) => new THREE.Vector3(...p)));
    return this.ajouter(new THREE.TubeGeometry(courbe, 28, r, 7), couleur, o);
  }
  // Une silhouette plate, donnée par ses points, avec une épaisseur.
  decoupe(points, epaisseur, couleur, o = {}) {
    const forme = new THREE.Shape(points.map(([a, b]) => new THREE.Vector2(a, b)));
    return this.ajouter(new THREE.ExtrudeGeometry(forme, { depth: epaisseur, bevelEnabled: false }), couleur, o);
  }

  finir({ ombre = true } = {}) {
    const groupe = new THREE.Group();
    for (const [nom, geometries] of this.lots) {
      const maille = new THREE.Mesh(mergeGeometries(geometries), matiere(nom));
      maille.castShadow = ombre && !['lumiere', 'verre'].includes(nom);
      maille.receiveShadow = nom !== 'lumiere';
      groupe.add(maille);
    }
    return groupe;
  }
}

function transformation(x, y, z, rx, ry, rz, e) {
  const echelle = Array.isArray(e) ? new THREE.Vector3(...e) : new THREE.Vector3(e, e, e);
  return new THREE.Matrix4().compose(new THREE.Vector3(x, y, z), new THREE.Quaternion().setFromEuler(new THREE.Euler(rx, ry, rz)), echelle);
}

// Raccourci : une petite maquette déjà fusionnée.
export function modele(fn, options) {
  const m = new Maquette();
  fn(m);
  return m.finir(options);
}

// Une image dessinée avec l'API canvas, utilisable comme texture ; `redessiner` la met à jour.
export function toile(largeur, hauteur, dessin) {
  const canvas = document.createElement('canvas');
  canvas.width = largeur;
  canvas.height = hauteur;
  const c = canvas.getContext('2d');
  const texture = new THREE.CanvasTexture(canvas);
  texture.colorSpace = THREE.SRGBColorSpace;
  texture.anisotropy = 8;
  const redessiner = (...args) => { c.save(); dessin(c, largeur, hauteur, ...args); c.restore(); texture.needsUpdate = true; };
  redessiner();
  return { texture, redessiner };
}

// Un panneau plat qui affiche une toile. `lumineux` : un écran, qui ne dépend pas de l'éclairage.
export function panneau(l, h, texture, { lumineux = false, transparent = false } = {}) {
  const Materiau = lumineux ? THREE.MeshBasicMaterial : THREE.MeshStandardMaterial;
  const maille = new THREE.Mesh(new THREE.PlaneGeometry(l, h), new Materiau({
    map: texture, transparent, ...(lumineux ? { toneMapped: false } : { roughness: 0.75 }),
  }));
  maille.receiveShadow = !lumineux;
  return maille;
}

export const POLICE = 'system-ui, -apple-system, "Segoe UI", Roboto, sans-serif';
export const MONO = 'ui-monospace, "SF Mono", Menlo, Consolas, monospace';

export function rectangleArrondi(c, x, y, l, h, r) {
  c.beginPath();
  c.roundRect(x, y, l, h, r);
}

// Hasard reproductible : le décor est identique à chaque visite.
export function hasard(graine) {
  let s = graine;
  return () => { s = (s * 16807) % 2147483647; return (s - 1) / 2147483646; };
}

// Amortissement indépendant du nombre d'images par seconde.
export const vers = (a, b, force, dt) => a + (b - a) * (1 - Math.exp(-force * dt));
export function versAngle(a, b, force, dt) {
  const ecart = Math.atan2(Math.sin(b - a), Math.cos(b - a));
  return a + ecart * (1 - Math.exp(-force * dt));
}
export const doux = (k) => (k < 0.5 ? 4 * k * k * k : 1 - (-2 * k + 2) ** 3 / 2);
