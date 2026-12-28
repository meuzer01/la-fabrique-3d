// Les déplacements dans l'open space : l'orchestrateur contourne les bureaux au lieu de les traverser.
// Le sol est découpé en petites cases ; un algorithme A* cherche le plus court chemin entre les cases libres.

const PAS = 0.3;

export class Plan {
  constructor(xMin, xMax, zMin, zMax) {
    Object.assign(this, { xMin, zMin });
    this.colonnes = Math.ceil((xMax - xMin) / PAS);
    this.lignes = Math.ceil((zMax - zMin) / PAS);
    this.occupe = new Uint8Array(this.colonnes * this.lignes);
  }

  // Bloque un rectangle tourné de `ry`, élargi de `marge` (la largeur du personnage).
  bloquer(x, z, l, p, ry = 0, marge = 0.42) {
    const cos = Math.cos(ry);
    const sin = Math.sin(ry);
    for (let j = 0; j < this.lignes; j++) {
      for (let i = 0; i < this.colonnes; i++) {
        const dx = this.xMin + (i + 0.5) * PAS - x;
        const dz = this.zMin + (j + 0.5) * PAS - z;
        if (Math.abs(dx * cos - dz * sin) < l / 2 + marge && Math.abs(dx * sin + dz * cos) < p / 2 + marge) this.occupe[j * this.colonnes + i] = 1;
      }
    }
  }

  case(x, z) {
    const i = Math.min(this.colonnes - 1, Math.max(0, Math.floor((x - this.xMin) / PAS)));
    const j = Math.min(this.lignes - 1, Math.max(0, Math.floor((z - this.zMin) / PAS)));
    return j * this.colonnes + i;
  }
  point(c) { return [this.xMin + ((c % this.colonnes) + 0.5) * PAS, this.zMin + (Math.floor(c / this.colonnes) + 0.5) * PAS]; }

  libreLaPlusProche(c) {
    if (!this.occupe[c]) return c;
    let meilleure = c;
    let distance = Infinity;
    const [x, z] = this.point(c);
    for (let k = 0; k < this.occupe.length; k++) {
      if (this.occupe[k]) continue;
      const [a, b] = this.point(k);
      const d = (a - x) ** 2 + (b - z) ** 2;
      if (d < distance) { distance = d; meilleure = k; }
    }
    return meilleure;
  }

  voieLibre([x0, z0], [x1, z1]) {
    const n = Math.ceil(Math.hypot(x1 - x0, z1 - z0) / (PAS / 2));
    for (let k = 1; k < n; k++) if (this.occupe[this.case(x0 + ((x1 - x0) * k) / n, z0 + ((z1 - z0) * k) / n)]) return false;
    return true;
  }

  // Renvoie une liste de points [x, z], du départ à l'arrivée compris.
  chemin(depart, arrivee) {
    if (this.voieLibre(depart, arrivee)) return [depart, arrivee];
    const debut = this.libreLaPlusProche(this.case(...depart));
    const fin = this.libreLaPlusProche(this.case(...arrivee));
    const [fx, fz] = this.point(fin);
    const cout = new Float32Array(this.occupe.length).fill(Infinity);
    const venuDe = new Int32Array(this.occupe.length).fill(-1);
    const ouverts = new Map([[debut, 0]]);
    cout[debut] = 0;
    while (ouverts.size) {
      let courant = -1;
      let mini = Infinity;
      for (const [c, f] of ouverts) if (f < mini) { mini = f; courant = c; }
      if (courant === fin) break;
      ouverts.delete(courant);
      const i = courant % this.colonnes;
      const j = Math.floor(courant / this.colonnes);
      for (let dj = -1; dj <= 1; dj++) {
        for (let di = -1; di <= 1; di++) {
          if ((!di && !dj) || i + di < 0 || j + dj < 0 || i + di >= this.colonnes || j + dj >= this.lignes) continue;
          const voisin = (j + dj) * this.colonnes + i + di;
          if (this.occupe[voisin]) continue;
          const g = cout[courant] + Math.hypot(di, dj) * PAS;
          if (g >= cout[voisin]) continue;
          cout[voisin] = g;
          venuDe[voisin] = courant;
          const [x, z] = this.point(voisin);
          ouverts.set(voisin, g + Math.hypot(fx - x, fz - z));
        }
      }
    }
    const brut = [];
    for (let c = fin; c !== -1; c = venuDe[c]) brut.unshift(this.point(c));
    brut[0] = depart;
    brut.push(arrivee);
    // On retire les détours inutiles : seuls restent les points nécessaires pour contourner un obstacle.
    const simple = [brut[0]];
    for (let i = 0; i < brut.length - 1;) {
      let k = brut.length - 1;
      while (k > i + 1 && !this.voieLibre(brut[i], brut[k])) k--;
      simple.push(brut[k]);
      i = k;
    }
    return arrondir(arrondir(simple));
  }
}

// Arrondit les virages (algorithme de Chaikin).
function arrondir(points) {
  if (points.length < 3) return points;
  const r = [points[0]];
  for (let i = 0; i < points.length - 1; i++) {
    const [a, b] = [points[i], points[i + 1]];
    if (i > 0) r.push([a[0] * 0.75 + b[0] * 0.25, a[1] * 0.75 + b[1] * 0.25]);
    if (i < points.length - 2) r.push([a[0] * 0.25 + b[0] * 0.75, a[1] * 0.25 + b[1] * 0.75]);
  }
  r.push(points.at(-1));
  return r;
}
