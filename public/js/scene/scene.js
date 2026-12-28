// La mise en scène 3D. Ce fichier ne décide de rien : main.js lui demande de jouer une scène
// (« va chercher ce fichier et porte-le à l'architecte »), et il l'anime.

import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { RoomEnvironment } from 'three/addons/environments/RoomEnvironment.js';
import { construireDecor } from './decor.js';
import { Robot } from './personnages.js';
import { toile, vers, versAngle, doux, POLICE, MONO, rectangleArrondi } from './outils3d.js';

const CHAMP = 32; // angle vertical de la caméra : un long « objectif » donne un air de maquette
const UN = new THREE.Vector3(1, 1, 1);

export function creerScene(conteneur, { agents, orchestrateur, ralenti, surClic, surCameraLibre, surPapier }) {
  const calme = matchMedia('(prefers-reduced-motion: reduce)').matches;
  const rendu = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'high-performance' }); // lève une erreur sans WebGL
  rendu.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  rendu.shadowMap.enabled = true;
  rendu.shadowMap.type = THREE.PCFShadowMap;
  rendu.toneMapping = THREE.NeutralToneMapping;
  conteneur.append(rendu.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color('#e9dfcc');
  const pmrem = new THREE.PMREMGenerator(rendu);
  scene.environment = pmrem.fromScene(new RoomEnvironment(), 0.04).texture;
  scene.environmentIntensity = 0.42;
  scene.add(new THREE.HemisphereLight('#fff8ec', '#c9ab84', 1.05));
  const soleil = new THREE.DirectionalLight('#fff1d6', 2.3);
  soleil.position.set(7, 15, 11);
  soleil.castShadow = true;
  soleil.shadow.mapSize.set(2048, 2048);
  Object.assign(soleil.shadow.camera, { left: -15, right: 15, top: 13, bottom: -13, near: 1, far: 40 });
  soleil.shadow.bias = -0.0004;
  soleil.shadow.normalBias = 0.03;
  soleil.shadow.radius = 4;
  scene.add(soleil);

  const camera = new THREE.PerspectiveCamera(CHAMP, 1, 0.5, 90);
  const decor = construireDecor(scene, agents);

  // ——— Les personnages ———

  const robots = {};
  for (const [id, station] of Object.entries(decor.stations)) {
    const robot = new Robot(id, agents[id].couleur);
    robot.racine.position.set(station.siege[0], 0, station.siege[1]);
    robot.assis = true;
    robot.pose = 'bureau';
    station.groupe.add(robot.racine);
    robots[id] = robot;
  }
  const chef = new Robot('orchestrateur', orchestrateur.couleur);
  chef.assis = true;
  chef.pose = 'bureau';
  chef.racine.position.set(decor.centre.siege[0], 0, decor.centre.siege[1]);
  scene.add(chef.racine);
  robots.orchestrateur = chef;

  // ——— Petites animations avec une durée ———

  const rythme = () => 0.6 + 0.4 * ralenti(); // la lecture ralentie ralentit aussi les gestes, mais moins
  const enCours = new Set();
  function animer(duree, fn) {
    if (calme) { fn(1); return Promise.resolve(); }
    return new Promise((resoudre) => enCours.add({ duree: duree * rythme(), ecoule: 0, fn, resoudre }));
  }
  const attendre = (duree) => animer(duree, () => {});

  // ——— Les papiers ———

  const geometriePapier = new THREE.PlaneGeometry(0.6, 0.8);
  function creerPapier(titre, couleur, lettre = false) {
    const { texture } = lettre ? textureLettre() : texturePapier(titre, couleur);
    const matiere = new THREE.MeshStandardMaterial({ map: texture, roughness: 0.85, emissive: '#ffffff', emissiveMap: texture, emissiveIntensity: 0.22 });
    const papier = new THREE.Group();
    const recto = new THREE.Mesh(geometriePapier, matiere);
    const verso = new THREE.Mesh(geometriePapier, matiere); // imprimé des deux côtés : le nom reste lisible de partout
    recto.position.z = 0.004;
    verso.position.z = -0.004;
    verso.rotation.y = Math.PI;
    if (lettre) papier.userData.echelle = new THREE.Vector3(1.05, 0.55, 1);
    for (const f of [recto, verso]) { f.castShadow = true; if (lettre) f.scale.copy(papier.userData.echelle); papier.add(f); }
    papier.userData.titre = titre;
    return papier;
  }
  function jeter(papier) {
    papier.removeFromParent();
    papier.children.forEach((f) => { f.material.map.dispose(); f.material.dispose(); });
  }

  // Fait voler un papier jusqu'à un point d'ancrage (une main, un bureau, la fente de la boîte).
  const [p0, p1, q0, q1, e0, e1] = [new THREE.Vector3(), new THREE.Vector3(), new THREE.Quaternion(), new THREE.Quaternion(), new THREE.Vector3(), new THREE.Vector3()];
  async function voler(papier, ancre, { duree = 0.55, arc = 0.35, position = [0, 0, 0], tourne = 0, echelle = 1 } = {}) {
    scene.attach(papier);
    const depart = papier.position.clone();
    const quat = papier.quaternion.clone();
    const taille = papier.scale.clone();
    const but = new THREE.Object3D();
    but.position.set(...position);
    but.rotation.z = tourne;
    but.scale.setScalar(echelle);
    ancre.add(but);
    await animer(duree, (k) => {
      const d = doux(k);
      but.updateWorldMatrix(true, false);
      but.matrixWorld.decompose(p1, q1, e1);
      papier.position.lerpVectors(depart, p1, d);
      papier.position.y += Math.sin(Math.PI * k) * arc;
      papier.quaternion.slerpQuaternions(quat, q1, d);
      papier.scale.lerpVectors(taille, e1, d);
    });
    but.removeFromParent();
    ancre.add(papier);
    papier.position.set(...position);
    papier.rotation.set(0, 0, tourne);
    papier.scale.setScalar(echelle);
  }

  const enMain = (papier, i, n) => voler(papier, chef.main, { position: [(i - (n - 1) / 2) * 0.2, (i - (n - 1) / 2) * 0.05, i * 0.014], tourne: -(i - (n - 1) / 2) * 0.22 });

  // ——— L'orchestrateur se déplace ———

  let marche = null; // { points, longueurs, total, fait, resoudre }
  let ordre = 0;     // un nouvel ordre annule le précédent (par exemple « retourne t'asseoir »)
  let derriere = false;

  function marcherVers(x, z) {
    arreterLaMarche();
    leverLeChef();
    const depart = [chef.racine.position.x, chef.racine.position.z];
    if (calme) { chef.racine.position.set(x, 0, z); return Promise.resolve(); }
    const points = decor.plan.chemin(depart, [x, z]);
    const longueurs = points.slice(1).map((p, i) => Math.hypot(p[0] - points[i][0], p[1] - points[i][1]));
    return new Promise((resoudre) => { marche = { points, longueurs, total: longueurs.reduce((a, b) => a + b, 0), fait: 0, resoudre }; });
  }
  function arreterLaMarche() { const m = marche; marche = null; m?.resoudre(); }

  function leverLeChef() {
    if (!chef.assis) return;
    chef.assis = false;
    decor.centre.occupe = false;
    chef.pose = 'repos';
  }

  let capVoulu = null;
  async function seTournerVers(x, z) {
    capVoulu = Math.atan2(x - chef.racine.position.x, z - chef.racine.position.z);
    await attendre(0.28);
  }

  async function retournerAuBureau() {
    const moi = ++ordre;
    await marcherVers(...decor.centre.siege);
    if (moi !== ordre) return;
    capVoulu = 0;
    await attendre(0.3);
    if (moi !== ordre) return;
    chef.assis = true;
    chef.pose = 'bureau';
    decor.centre.occupe = true;
  }

  function avancer(dt) {
    let vise = 0;
    if (marche) {
      const reste = marche.total - marche.fait;
      vise = Math.min(4.6 / rythme(), 0.5 + reste * 3.2);
    }
    chef.vitesse = vers(chef.vitesse, vise, 9, dt);
    if (!marche) {
      if (capVoulu !== null) chef.racine.rotation.y = versAngle(chef.racine.rotation.y, capVoulu, 9, dt);
      return;
    }
    marche.fait = Math.min(marche.total, marche.fait + chef.vitesse * dt);
    let d = marche.fait;
    let i = 0;
    while (i < marche.longueurs.length - 1 && d > marche.longueurs[i]) { d -= marche.longueurs[i]; i++; }
    const [a, b] = [marche.points[i], marche.points[i + 1]];
    const k = marche.longueurs[i] ? Math.min(1, d / marche.longueurs[i]) : 1;
    chef.racine.position.set(a[0] + (b[0] - a[0]) * k, 0, a[1] + (b[1] - a[1]) * k);
    if (marche.longueurs[i] > 0.01) capVoulu = Math.atan2(b[0] - a[0], b[1] - a[1]);
    chef.racine.rotation.y = versAngle(chef.racine.rotation.y, capVoulu, 11, dt);
    if (marche.total - marche.fait < 0.015) { chef.racine.position.set(...[marche.points.at(-1)[0], 0, marche.points.at(-1)[1]]); arreterLaMarche(); }
  }

  // ——— Les scènes que main.js peut demander ———

  const surBureau = {}; // agent → { arrivee: [papiers], depart: [papiers] }
  for (const id of Object.keys(decor.stations)) surBureau[id] = { arrivee: [], depart: [] };
  const vider = (id, cote) => { surBureau[id][cote].forEach(jeter); surBureau[id][cote] = []; };
  let lettre = null;

  const api = {
    // La demande du client, sous forme de lettre, tombe dans la boîte.
    async poster() {
      cadrer('boite');
      if (lettre) jeter(lettre);
      lettre = creerPapier('demande', '#1e3a8a', true);
      const { x, z } = decor.boite;
      lettre.position.set(x + 2.2, 4.6, z + 2.6);
      lettre.rotation.set(-0.5, 0.5, 0.4);
      scene.add(lettre);
      await voler(lettre, decor.boite.fente, { duree: 1.15, arc: 0.5, echelle: 0.62 });
      await animer(0.25, (k) => { lettre.position.z = -k * 0.5; });
      lettre.visible = false;
      decor.boite.pleine = true;
      decor.boite.secousse = 1;
      await attendre(0.5);
    },

    // L'orchestrateur va chercher la lettre et la porte à l'agent de sécurité.
    async porterLaDemande(vers1) {
      const moi = ++ordre;
      const b = decor.boite;
      cadrer('suivi');
      await marcherVers(...b.visite);
      if (moi !== ordre) return;
      await seTournerVers(b.x, b.z);
      chef.pose = 'tendre';
      await attendre(0.3);
      lettre ??= creerPapier('demande', '#1e3a8a', true);
      b.porte.add(lettre);
      lettre.position.set(0, 0, 0); lettre.rotation.set(0, Math.PI, 0); lettre.scale.setScalar(0.5);
      lettre.visible = true;
      b.pleine = false;
      chef.pose = 'porter';
      surPapier?.(true);
      await enMain(lettre, 0, 1);
      await livrer([lettre], [vers1], moi);
      lettre = null;
    },

    // Il prend les fichiers chez un agent et les porte à un ou plusieurs autres.
    async transferer(de, destinataires, titres) {
      const moi = ++ordre;
      const station = decor.stations[de];
      cadrer('suivi');
      await marcherVers(...station.visite);
      if (moi !== ordre) return;
      await seTournerVers(station.x, station.z);
      robots[de].regard = 0;
      robots[de].pose = 'repos';
      chef.pose = 'tendre';
      await attendre(0.3);
      const papiers = titres.map((titre, i) => {
        const p = creerPapier(titre, agents[de].couleur);
        station.depart.add(p);
        p.position.set(-i * 0.12, 0, i * 0.01);
        p.scale.setScalar(0.62);
        return p;
      });
      vider(de, 'depart');
      chef.pose = 'porter';
      surPapier?.(true);
      await Promise.all(papiers.map((p, i) => enMain(p, i, papiers.length)));
      robots[de].pose = 'bureau';
      await livrer(papiers, destinataires, moi);
    },

    // Un agent a fini un fichier : le papier apparaît sur son bureau, prêt à partir.
    deposer(id, titre) {
      if (!decor.stations[id]) return;
      const existants = surBureau[id].depart;
      if (existants.some((p) => p.userData.titre === titre)) return;
      const p = creerPapier(titre, agents[id].couleur);
      decor.stations[id].depart.add(p);
      p.position.set(-existants.length * 0.12, 0, existants.length * 0.012);
      existants.push(p);
      animer(0.45, (k) => p.scale.setScalar(Math.max(0.001, 0.62 * (1 + Math.sin(k * Math.PI) * 0.35) * Math.min(1, k * 2))));
    },

    etat(id, valeur) {
      const s = decor.stations[id];
      if (!s) return;
      const avant = s.etat;
      s.etat = valeur;
      const r = robots[id];
      r.triste = ['ko', 'erreur'].includes(valeur) && id === 'developpeur';
      if (valeur === 'travail') {
        r.pose = 'taper';
        cadrer(['testeur', 'code-reviewer'].includes(id) ? 'controle' : id);
      } else if (['fini', 'ok'].includes(valeur) && avant === 'travail') {
        r.pose = 'fete';
        setTimeout(() => { if (r.pose === 'fete' && s.etat === valeur) r.pose = 'bureau'; }, 1900);
      } else r.pose = r.triste ? 'depite' : 'bureau';
    },

    // Verdicts : le développeur apprend la nouvelle.
    verdict(ok) {
      const r = robots.developpeur;
      r.triste = !ok;
      r.pose = ok ? 'fete' : 'depite';
      cadrer('developpeur');
    },

    test: (i, ok) => decor.stations.testeur.marquer(i, ok),
    effacerTests: () => decor.stations.testeur.effacer(),
    decoller() { decor.stations.devops.decoller(); },

    // Bilan : tout le monde fait la fête.
    feter() {
      ordre++;
      arreterLaMarche();
      cadrer('ensemble');
      retournerAuBureau().then(() => { for (const r of Object.values(robots)) { r.triste = false; r.pose = 'fete'; } });
      lancerConfettis();
      setTimeout(() => { for (const r of Object.values(robots)) if (r.pose === 'fete') r.pose = r === chef && !r.assis ? 'repos' : 'bureau'; }, 9000);
    },

    reinitialiser() {
      ordre++;
      for (const id of Object.keys(surBureau)) { vider(id, 'arrivee'); vider(id, 'depart'); robots[id].triste = false; robots[id].pose = 'bureau'; decor.stations[id].etat = 'attente'; }
      [...chef.main.children].forEach(jeter);
      decor.stations.testeur.effacer();
      decor.stations.devops.reposer();
      if (!chef.assis) retournerAuBureau();
    },

    retournerAuBureau,
    cadrer: (plan) => cadrer(plan),
    reprendreLaCamera() { libre = false; surCameraLibre?.(false); },
    // La partie de l'écran que les panneaux ne couvrent pas (en pixels sur chaque bord).
    reglerCadre(c) { Object.assign(cadre, c); },
    etiqueter(id, element) { etiquettes.push({ id, element }); },
    // Pour les tests : où en est la scène ?
    lire: () => ({ plan: planCamera, assis: chef.assis, papiers: chef.main.children.map((p) => p.userData.titre), position: chef.racine.position.toArray(), triangles: rendu.info.render.triangles, appels: rendu.info.render.calls, ips }),
  };

  async function livrer(papiers, destinataires, moi) {
    const parPersonne = Math.ceil(papiers.length / destinataires.length);
    for (const id of destinataires) {
      const station = decor.stations[id];
      const pourLui = papiers.splice(0, parPersonne);
      await marcherVers(...station.visite);
      if (moi !== ordre) { pourLui.forEach(jeter); papiers.forEach(jeter); return; }
      await seTournerVers(station.x, station.z);
      robots[id].pose = 'repos';
      chef.pose = 'tendre';
      await attendre(0.35);
      // Les anciens papiers cèdent la place (sauf les deux rapports d'une même correction).
      const deja = surBureau[id].arrivee;
      if (deja.length + pourLui.length > 2) vider(id, 'arrivee');
      const n = surBureau[id].arrivee.length;
      await Promise.all(pourLui.map((p, i) => voler(p, station.arrivee, { position: [(n + i) * 0.24 - 0.05, 0, (n + i) * 0.012], tourne: (n + i) * -0.12, echelle: 0.62 })));
      surBureau[id].arrivee.push(...pourLui);
      await attendre(0.3);
      chef.pose = papiers.length ? 'porter' : 'repos';
    }
    surPapier?.(false);
  }

  // ——— Confettis ———

  const NB = 260;
  const confettis = new THREE.InstancedMesh(new THREE.PlaneGeometry(0.11, 0.16), new THREE.MeshBasicMaterial({ side: THREE.DoubleSide }), NB);
  confettis.visible = false;
  confettis.frustumCulled = false;
  const grains = Array.from({ length: NB }, () => ({ p: new THREE.Vector3(), v: new THREE.Vector3(), r: new THREE.Euler(), w: 0 }));
  const palette = Object.values(agents).map((a) => new THREE.Color(a.couleur));
  for (let i = 0; i < NB; i++) confettis.setColorAt(i, palette[i % palette.length]);
  scene.add(confettis);
  function lancerConfettis() {
    if (calme) return;
    confettis.visible = true;
    grains.forEach((g) => {
      g.p.set((Math.random() - 0.5) * 2, 1.8, (Math.random() - 0.5) * 2);
      g.v.set((Math.random() - 0.5) * 9, 6 + Math.random() * 6, (Math.random() - 0.5) * 8);
      g.w = 2 + Math.random() * 8;
    });
  }
  const matrice = new THREE.Matrix4();
  function animerConfettis(dt) {
    if (!confettis.visible) return;
    let actifs = 0;
    grains.forEach((g, i) => {
      if (g.p.y > 0.03) {
        actifs++;
        g.v.y = Math.max(-1.6, g.v.y - 9 * dt);
        g.v.x *= 1 - dt; g.v.z *= 1 - dt;
        g.p.addScaledVector(g.v, dt);
        g.r.x += g.w * dt; g.r.y += g.w * 0.7 * dt;
      } else { g.p.y = 0.03; g.r.x = Math.PI / 2; }
      confettis.setMatrixAt(i, matrice.compose(g.p, q0.setFromEuler(g.r), UN));
    });
    confettis.instanceMatrix.needsUpdate = true;
    if (!actifs && confettis.userData.fin === undefined) confettis.userData.fin = 6;
    if (confettis.userData.fin !== undefined && (confettis.userData.fin -= dt) <= 0) { confettis.visible = false; delete confettis.userData.fin; }
  }

  // ——— La caméra ———

  // Un plan : ce qu'on regarde, la largeur et la hauteur à montrer (en mètres), l'angle de vue.
  let planCamera = 'ensemble';
  let libre = false;
  let glisse = false;
  const cadre = { gauche: 0, droite: 0, haut: 0, bas: 0 };
  const controles = new OrbitControls(camera, rendu.domElement);
  controles.enableDamping = true;
  controles.maxPolarAngle = 1.38; // ni sous le sol, ni derrière les murs
  controles.minAzimuthAngle = -1.15;
  controles.maxAzimuthAngle = 1.15;
  controles.minDistance = 4;
  controles.maxDistance = 46;
  controles.addEventListener('start', () => { glisse = true; });
  controles.addEventListener('end', () => { glisse = false; });
  controles.addEventListener('change', () => { if (glisse && !libre) { libre = true; surCameraLibre?.(true); } });

  function cadrer(plan) { planCamera = plan; }

  function decrirePlan() {
    if (planCamera === 'boite') return { x: decor.boite.x + 0.3, y: 1.15, z: decor.boite.z - 0.4, l: 6, h: 3.6, azimut: 0.25, hauteur: 0.34 };
    if (planCamera === 'suivi') {
      const { x, z } = chef.racine.position;
      return { x: x * 0.93, y: 1.0, z: z * 0.93 - 0.2, l: 7.6, h: 5.4, azimut: x * 0.022, hauteur: 0.5 };
    }
    if (planCamera === 'controle') {
      const { testeur: a, 'code-reviewer': b } = decor.stations;
      return { x: (a.x + b.x) / 2 - 0.1, y: 1.15, z: (a.z + b.z) / 2 + 0.2, l: 8.4, h: 4.6, azimut: -0.42, hauteur: 0.36 };
    }
    const s = decor.stations[planCamera];
    if (s) return { x: s.x + Math.sin(s.ry) * -0.35, y: 1.28, z: s.z - Math.cos(s.ry) * 0.35, l: 4.7, h: 3.7, azimut: s.ry * (Math.abs(s.x) > 8.6 ? 1.15 : 0.62) + 0.08, hauteur: planCamera === 'developpeur' ? 0.42 : 0.27 }; // plus haut pour le développeur : la caméra passe au-dessus du bureau central
    if (planCamera === 'bilan') return { x: 0, y: 1.0, z: -2.4, l: 7.4, h: 8, azimut: 0, hauteur: 0.42 };
    return { x: 0, y: 0.7, z: -0.9, l: 23.4, h: 12.2, azimut: 0, hauteur: 0.62 };
  }

  const vise = new THREE.Vector3(0, 0.7, -0.9);
  const vue = { l: 30, h: 16, azimut: 0.35, hauteur: 0.8, dx: 0, dy: 0 };
  let cadrageImmediat = true;
  function placerLaCamera(dt, t) {
    const L = conteneur.clientWidth || 1;
    const H = conteneur.clientHeight || 1;
    const lUtile = Math.max(200, L - cadre.gauche - cadre.droite);
    const hUtile = Math.max(160, H - cadre.haut - cadre.bas);
    // On décale l'image pour centrer l'action dans la partie visible, à côté des panneaux.
    const dx = (cadre.droite - cadre.gauche) / 2;
    const dy = (cadre.bas - cadre.haut) / 2;
    const f = cadrageImmediat || calme ? 1e4 : 2.6 / rythme() + 0.7;
    vue.dx = vers(vue.dx, dx, f, dt);
    vue.dy = vers(vue.dy, dy, f, dt);
    camera.aspect = L / H;
    camera.setViewOffset(L, H, vue.dx, vue.dy, L, H); // met aussi à jour la projection
    if (libre) { controles.update(); return; }

    const p = decrirePlan();
    vise.set(vers(vise.x, p.x, f, dt), vers(vise.y, p.y, f, dt), vers(vise.z, p.z, f, dt));
    const demi = Math.tan(THREE.MathUtils.degToRad(CHAMP / 2));
    const distance = Math.max(p.l / 2 / (demi * (lUtile / H)), p.h / 2 / (demi * (hUtile / H)));
    vue.distance = vue.distance === undefined ? distance : vers(vue.distance, distance, f, dt);
    vue.azimut = vers(vue.azimut, p.azimut + (calme ? 0 : Math.sin(t * 0.22) * 0.045), f, dt);
    vue.hauteur = vers(vue.hauteur, p.hauteur, f, dt);
    const plat = Math.cos(vue.hauteur) * vue.distance;
    camera.position.set(vise.x + Math.sin(vue.azimut) * plat, vise.y + Math.sin(vue.hauteur) * vue.distance, vise.z + Math.cos(vue.azimut) * plat);
    camera.lookAt(vise);
    controles.target.copy(vise);
    cadrageImmediat = false;
  }

  // Le papier passe dans la main qui est de notre côté, tourné vers nous.
  const regard = new THREE.Vector3();
  function montrerLePapier() {
    regard.copy(camera.position);
    chef.corps.worldToLocal(regard);
    const angle = Math.atan2(regard.x, regard.z);
    if (Math.abs(Math.sin(angle)) > 0.3) chef.cote = Math.sign(regard.x); // marge : pas d'hésitation quand il est de face
    // Imprimé recto verso : un demi-tour ne change rien, on prend donc la rotation la plus courte.
    chef.orientation = angle + Math.PI * Math.round((chef.main.rotation.y - angle) / Math.PI);
  }

  // ——— Les étiquettes HTML au-dessus des têtes ———

  const etiquettes = [];
  const point = new THREE.Vector3();
  function placerLesEtiquettes() {
    const L = conteneur.clientWidth;
    const H = conteneur.clientHeight;
    for (const { id, element } of etiquettes) {
      if (id === 'boite') decor.boite.groupe.getWorldPosition(point).setY(1.95);
      else robots[id].racine.getWorldPosition(point).setY(robots[id].saut + 2.0);
      point.project(camera);
      const x = (point.x * 0.5 + 0.5) * L;
      const y = (-point.y * 0.5 + 0.5) * H;
      const visible = point.z < 1 && x > cadre.gauche - 30 && x < L - cadre.droite + 10 && y > cadre.haut - 20 && y < H + 20;
      element.style.visibility = visible ? 'visible' : 'hidden';
      if (visible) element.style.transform = `translate(-50%, -100%) translate(${x.toFixed(1)}px, ${y.toFixed(1)}px)`;
    }
  }

  // ——— Clic sur un agent ———

  const rayon = new THREE.Raycaster();
  const souris = new THREE.Vector2();
  function agentSous(e) {
    const r = rendu.domElement.getBoundingClientRect();
    souris.set(((e.clientX - r.left) / r.width) * 2 - 1, -((e.clientY - r.top) / r.height) * 2 + 1);
    rayon.setFromCamera(souris, camera);
    for (const touche of rayon.intersectObjects(scene.children, true)) {
      for (let o = touche.object; o; o = o.parent) if (o.userData.agent) return o.userData.agent;
      if (touche.object.isMesh) return null;
    }
    return null;
  }
  let appui = null;
  let dernierSurvol = 0;
  rendu.domElement.addEventListener('pointerdown', (e) => { appui = [e.clientX, e.clientY]; });
  rendu.domElement.addEventListener('pointerup', (e) => {
    if (!appui || Math.hypot(e.clientX - appui[0], e.clientY - appui[1]) > 6) return;
    const id = agentSous(e);
    if (id) surClic?.(id);
  });
  rendu.domElement.addEventListener('pointermove', (e) => {
    if (e.buttons || performance.now() - dernierSurvol < 90) return;
    dernierSurvol = performance.now();
    rendu.domElement.style.cursor = agentSous(e) ? 'pointer' : 'grab';
  });

  // ——— La boucle ———

  function redimensionner() {
    const L = conteneur.clientWidth;
    const H = conteneur.clientHeight;
    if (L && H) rendu.setSize(L, H);
  }
  new ResizeObserver(redimensionner).observe(conteneur);
  redimensionner();

  let temps = 0;
  function jouer(dt) {
    temps += dt;
    avancer(dt);
    for (const a of enCours) {
      a.ecoule += dt;
      a.fn(Math.min(1, a.ecoule / a.duree));
      if (a.ecoule >= a.duree) { enCours.delete(a); a.resoudre(); }
    }
    // Chacun suit l'orchestrateur du regard quand il passe tout près.
    for (const [id, s] of Object.entries(decor.stations)) {
      const dx = chef.racine.position.x - s.x;
      const dz = chef.racine.position.z - s.z;
      const proche = Math.hypot(dx, dz) < 3 && robots[id].pose !== 'taper';
      const angle = Math.atan2(dx, dz) - s.ry;
      robots[id].regard = proche ? Math.max(-0.9, Math.min(0.9, Math.atan2(Math.sin(angle), Math.cos(angle)))) : 0;
    }
    for (const r of Object.values(robots)) r.animer(dt, temps);
    decor.animer(dt, temps);
    animerConfettis(dt);
  }

  // Sur une machine modeste, on allège l'image plutôt que de saccader.
  let ips = 60;
  let palier = 0;
  let lenteurs = 0;
  function surveiller(dt) {
    ips += (1 / Math.max(dt, 0.001) - ips) * 0.03;
    lenteurs = ips < 26 ? lenteurs + dt : 0;
    if (lenteurs < 2.5 || palier > 1) return;
    lenteurs = 0;
    ips = 45;
    palier++;
    if (palier === 1) { rendu.setPixelRatio(1); redimensionner(); } else { soleil.castShadow = false; }
  }

  let dernier = performance.now();
  function image() {
    requestAnimationFrame(image);
    const maintenant = performance.now();
    const ecoule = (maintenant - dernier) / 1000;
    dernier = maintenant;
    const dt = Math.min(0.05, ecoule);
    if (ecoule < 0.5) surveiller(ecoule);
    jouer(dt);
    placerLaCamera(dt, temps);
    montrerLePapier();
    placerLesEtiquettes();
    rendu.render(scene, camera);
  }
  requestAnimationFrame(image);
  // Onglet en arrière-plan : le navigateur suspend les images, mais l'histoire doit continuer.
  setInterval(() => {
    const ecoule = (performance.now() - dernier) / 1000;
    if (ecoule < 0.4) return;
    dernier = performance.now();
    for (let reste = Math.min(1.5, ecoule); reste > 0; reste -= 0.05) jouer(0.05);
  }, 300);

  return api;
}

function texturePapier(titre, couleur) {
  return toile(300, 400, (c, l, h) => {
    c.fillStyle = '#fffef9'; c.fillRect(0, 0, l, h);
    c.fillStyle = couleur; c.fillRect(0, 0, l, 96);
    c.fillStyle = '#fff'; c.textAlign = 'center'; c.textBaseline = 'middle';
    let taille = 46;
    do { c.font = `800 ${taille}px ${MONO}`; taille -= 2; } while (c.measureText(titre).width > l - 24 && taille > 16);
    c.fillText(titre, l / 2, 50);
    c.fillStyle = '#c3c8d2';
    [0.82, 0.62, 0.74, 0.5, 0.78, 0.66, 0.4].forEach((k, i) => { rectangleArrondi(c, 28, 128 + i * 36, (l - 56) * k, 12, 6); c.fill(); });
    c.strokeStyle = 'rgba(31,36,48,.28)'; c.lineWidth = 4; c.strokeRect(2, 2, l - 4, h - 4);
  });
}

function textureLettre() {
  return toile(420, 292, (c, l, h) => {
    c.fillStyle = '#fffdf5'; c.fillRect(0, 0, l, h);
    for (let i = 0; i < 22; i++) { c.fillStyle = i % 2 ? '#dc2626' : '#1d4ed8'; c.fillRect(i * 20, 0, 14, 13); c.fillRect(i * 20, h - 13, 14, 13); }
    c.fillStyle = '#1f2430'; c.font = `800 44px ${POLICE}`; c.fillText('Demande', 34, 128); c.fillText('du client', 34, 180);
    c.fillStyle = '#facc15'; c.fillRect(306, 40, 78, 92); c.strokeStyle = '#b45309'; c.lineWidth = 4; c.strokeRect(306, 40, 78, 92);
    c.fillStyle = '#b45309'; c.font = `900 46px ${POLICE}`; c.fillText('✉', 324, 102);
  });
}
