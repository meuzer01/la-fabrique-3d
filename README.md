# La Fabrique 3D

**Une équipe d'agents IA construit un site web sous vos yeux, dans un open space en 3D.**

▶ **Voir la démo : https://factory2.fmeuzeret.mmi-troyes.fr** (sans mot de passe)

![L'open space : l'orchestrateur au centre, chaque agent dans son univers](docs/open-space.png)

La Fabrique 3D est une application **pédagogique**, créée pour des étudiants de BUT MMI (développement web).
Elle montre comment un **orchestrateur** fait travailler des **agents spécialisés** qui ne communiquent que par des **fichiers**.

C'est la variante 3D de [La Fabrique](https://github.com/meuzer01/la-fabrique-agents-ia) (version 2D, figée à l'étiquette `v1.0`).

## Ce que l'on voit

1. 📮 La demande du client est tapée, puis tombe dans la **boîte aux lettres**.
2. 🚶 L'**orchestrateur** se lève, prend la lettre et la porte à l'**agent de sécurité**, qui l'accepte ou la refuse.
3. 📄 Il porte ensuite chaque fichier `.md` d'un agent au suivant : c'est le **papier** qu'il tient à la main.
4. 💻 Quand un agent travaille, un panneau montre ce qu'il écrit : spécifications, plans, code, tests, revue.
5. 🔁 Le développeur est **débutant** : le Test Engineer et le Code Reviewer trouvent ses erreurs, et il les corrige.
6. 🚀 Quand tout est au vert, le DevOps publie le site (et sa fusée décolle).

| L'orchestrateur porte les fichiers | Les tests et la revue, en parallèle |
|---|---|
| ![L'orchestrateur apporte specs.md et architecture.md au développeur](docs/orchestrateur-papier.png) | ![Le Test Engineer et le Code Reviewer contrôlent la version 1](docs/controle-qualite.png) |

| Agent | Son univers |
|---|---|
| Orchestrateur | le bureau central, son pupitre avec `CLAUDE.md` et son métronome |
| Sécurité | un poste de garde : caméras, coffre-fort, barrière qui se lève si la demande est acceptée |
| Product manager | un mur de post-it qui se remplit |
| Architecte | une table à dessin, des plans, une maquette |
| Développeur | un néon, des écrans, un canard en plastique et une pizza froide |
| Test Engineer | un laboratoire, un bocal à bugs, un tableau où chaque test laisse sa marque |
| Code Reviewer | une bibliothèque, une loupe et un crayon rouge géants |
| DevOps | des baies de serveurs et une fusée |

## Une démo enregistrée

Cette version **rejoue toujours le même scénario** (un minuteur Pomodoro), écrit à la main pour garantir la suite des erreurs et des corrections.
**Aucune IA n'est appelée**, aucune clé d'API n'est nécessaire, et rien n'est publié pendant la lecture.
Les tests, eux, sont **réellement exécutés** dans le navigateur, sur les vraies versions du minuteur.

Pour faire travailler de vrais agents IA, utilisez [la version 2D](https://github.com/meuzer01/la-fabrique-agents-ia), qui explique comment mettre sa propre clé.

## Commandes

- **Pas à pas** : l'orchestrateur attend votre clic avant chaque étape (pratique pour expliquer).
- **Vitesse** : du rythme rapide au très lent ×4, modifiable pendant la lecture. En lent ×2, la démo dure environ 4 minutes.
- **Clic sur un agent** : son rôle, ses outils et son fichier `.md`.
- **Souris** : glisser pour tourner autour de la scène, molette pour zoomer. « Suivre l'action » rend la main à la caméra automatique.
- **Flèche au bord du panneau** : masque le détail pour ne regarder que la 3D.

## Technologies

- HTML, CSS et **JavaScript** natifs (modules ES), sans étape de compilation ;
- [**Three.js**](https://threejs.org) r188 pour la 3D, **hébergé avec le site** (`public/vendor/three/`, licence MIT) : aucun CDN, aucun appel extérieur ;
- aucun modèle 3D à télécharger : robots, bureaux et objets sont **construits en code** avec des formes simples ;
- aucun PHP, aucune base de données : le site est **100 % statique**.

Si le navigateur ne peut pas afficher la 3D (WebGL), la démo se déroule quand même avec les panneaux.
Si le système demande de réduire les animations, l'orchestrateur se déplace instantanément.
Sur une machine modeste, la qualité de l'image baisse automatiquement.

## Lancer le site sur son ordinateur

```bash
cd public
python3 -m http.server 8000
```

Puis ouvrir http://localhost:8000. (Ouvrir `index.html` directement ne suffit pas : les modules JavaScript ont besoin d'un serveur.)

Pour un vrai serveur, copier `public/` et s'inspirer de [`apache-exemple.conf`](apache-exemple.conf).

## Organisation du code

| Fichier | Rôle |
|---|---|
| `public/js/orchestrateur.js` | **décide** : suit les étapes, lit les verdicts, relance les corrections (identique à la version 2D) |
| `public/js/main.js` | **affiche** : les panneaux, et les ordres donnés à la scène 3D |
| `public/js/scene/scene.js` | la mise en scène : caméra, déplacements, papiers, étiquettes |
| `public/js/scene/personnages.js` | les robots articulés et leurs tenues |
| `public/js/scene/univers.js` | le bureau et les objets de chaque agent |
| `public/js/scene/decor.js` | la salle, le bureau central, la boîte aux lettres |
| `public/js/scene/chemins.js` | la recherche de chemin (A*) : l'orchestrateur contourne les bureaux |
| `public/js/scene/outils3d.js` | les outils de modélisation |
| `public/projet/` | `CLAUDE.md` et les fichiers des agents, tels qu'on les lit dans la démo |
| `scenario-etudiant/` | les textes du scénario ; après modification : `node outils/construire-scenario.mjs` |

Le moteur ne connaît pas la 3D : il demande « transfère `specs.md` à l'architecte », et la scène l'anime.
C'est ce découpage qui a permis de passer de la 2D à la 3D sans toucher à `orchestrateur.js`.
