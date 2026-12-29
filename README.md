# La Fabrique 3D

**Une équipe d'agents IA construit un site web sous vos yeux, dans un open space en 3D.**

▶ **Voir la démo : https://factory2.fmeuzeret.mmi-troyes.fr/etudiant/** (sans mot de passe)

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

## Deux modes

| | **Mode étudiant** (`/etudiant/`) | **Mode normal** (`/`) |
|---|---|---|
| Accès | libre | mot de passe |
| Demande | toujours la même : un minuteur Pomodoro, tapé par la démo | celle que l'on tape |
| Agents | un scénario enregistré, écrit à la main pour garantir la suite des erreurs et des corrections | de **vrais appels à une IA**, en direct |
| Publication | aucune : le site final existe déjà | le DevOps **publie réellement** le site |
| Clé d'API | inutile | **obligatoire**, sur le serveur |

Dans les deux modes, les tests sont **réellement exécutés** dans le navigateur, sur les vraies versions du site.
Le mode normal enregistre chaque démo : on peut ensuite la rejouer sans appeler l'IA.

## Commandes

- **Continuer** : à la fin de chaque étape, la fenêtre reste ouverte 5 secondes, puis se ferme. Le bouton la ferme tout de suite ; passer la souris sur la fenêtre arrête le compte à rebours, pour lire tranquillement.
- **Pas à pas** : l'orchestrateur attend votre clic avant chaque étape (pratique pour expliquer).
- **Vitesse** : du rythme rapide au très lent ×4, modifiable pendant la lecture. En lent ×2, la lecture étudiant dure environ 5 minutes.
- **Clic sur un agent** : son rôle, ses outils et son fichier `.md`.
- **Souris** : glisser pour tourner autour de la scène, molette pour zoomer. « Suivre l'action » rend la main à la caméra automatique.
- **Flèche au bord du panneau** : masque le détail pour ne regarder que la 3D.

## Technologies

- HTML, CSS et **JavaScript** natifs (modules ES), sans étape de compilation ;
- [**Three.js**](https://threejs.org) r188 pour la 3D, **hébergé avec le site** (`public/vendor/three/`, licence MIT) : aucun CDN, aucun appel extérieur ;
- aucun modèle 3D à télécharger : robots, bureaux et objets sont **construits en code** avec des formes simples ;
- **PHP 8.2+** (extension `curl`), pour le mode normal seulement : appels à l'IA en streaming, mot de passe, publication. Aucune base de données ;
- une IA **compatible OpenAI** (`/v1/chat/completions`), ici Qwen 3.8 sur le serveur de l'université de Reims.

Si le navigateur ne peut pas afficher la 3D (WebGL), la démo se déroule quand même avec les panneaux.
Si le système demande de réduire les animations, l'orchestrateur se déplace instantanément.
Sur une machine modeste, la qualité de l'image baisse automatiquement.

## ⚠️ Avant d'installer le mode normal

> [!WARNING]
> **Le DevOps publie réellement les sites générés.** Chaque démo écrit de vrais fichiers sur le serveur :
> `public/versiontest/` (une version par correction), `public/sites/` (la version finale) et `donnees/demos/`.
> Comptez environ 100 à 200 Ko par démo. **Rien n'est supprimé automatiquement** : surveillez la place prise.

> [!CAUTION]
> **L'accès est sécurisé de façon sommaire, par de simples mots de passe partagés.** Il suffit pour une démo en classe,
> pas pour protéger des données sensibles. Ni les mots de passe ni la clé d'API ne sont dans ce dépôt.
> Les sites générés sont eux aussi réservés à ceux qui ont le mot de passe. Seul le mode étudiant est libre d'accès.

> [!NOTE]
> **Un outil pédagogique, pas un générateur de sites.** Les pages produites sont des exercices, avec des erreurs glissées
> volontairement au départ et aucune garantie de qualité ou de sécurité.

## Installer

### Le mode étudiant seul (aucune clé)

```bash
cd public
php -S 127.0.0.1:8000
```

Puis ouvrir http://127.0.0.1:8000/etudiant/. N'importe quel serveur de fichiers convient aussi (`python3 -m http.server 8000`).
Ouvrir `index.html` directement ne suffit pas : les modules JavaScript ont besoin d'un serveur.

### Le mode normal, avec sa propre clé d'API

1. Copier le projet sur un serveur **Apache 2.4** avec **PHP-FPM 8.2+**, puis créer la configuration :

   ```bash
   cp config.exemple.php config.php
   ```

2. Dans `config.php`, adapter `api_url` et `model` à votre service d'IA.
3. Écrire la clé dans le fichier `romeogate.key`, à côté de `config.php` (`read -s` évite de la laisser dans l'historique) :

   ```bash
   read -rs CLE && printf '%s' "$CLE" > romeogate.key && unset CLE
   ```

4. Choisir un ou plusieurs mots de passe, et coller leur **hachage** dans `config.php`, liste `comptes` :

   ```bash
   php -r 'echo password_hash("votre-mot-de-passe", PASSWORD_DEFAULT), "\n";'
   ```

   `demos_max` limite le nombre de démos lancées avec ce mot de passe, toutes personnes confondues (`null` = sans limite).
   Une demande refusée par l'agent de sécurité et les rejeux ne comptent pas. Une fois la limite atteinte, le mot de passe ne fonctionne plus ;
   pour remettre son compteur à zéro, supprimer `donnees/comptes/<id>.json`.

   Dans `indice`, noter les 2 premiers caractères du mot de passe : c'est ce qu'affichera l'historique des visites.

5. Créer deux secrets différents avec la commande ci-dessous : `secret_comptes`, dans `config.php` seulement, et `jeton_acces`, à mettre à l'identique
   dans `config.php` et dans `/etc/apache2/fabrique3d-jeton.conf` (une seule ligne : `Define FABRIQUE3D_JETON <le jeton>`) :

   ```bash
   openssl rand -hex 32
   ```

6. Protéger les secrets, et laisser le serveur web écrire là où les démos sont publiées :

   ```bash
   chgrp www-data config.php romeogate.key && chmod 640 config.php romeogate.key
   ```

   ```bash
   mkdir -p donnees public/versiontest public/sites && chgrp www-data donnees public/versiontest public/sites && chmod 2775 donnees public/versiontest public/sites
   ```

7. Configurer Apache à partir de [`apache-exemple.conf`](apache-exemple.conf), qui filtre les accès et bloque le PHP dans les sites générés.

### L'historique des visites

La page `/stats` liste les visites des deux modes : date et heure, page, compte utilisé (2 premiers caractères du mot de passe), adresse IP et temps
passé, l'onglet affiché à l'écran. Elle a son propre mot de passe, dont le hachage va dans `config.php`, ligne `stats_hash` (vide : la page est fermée).

Une adresse IP est une **donnée personnelle** : informez vos visiteurs. L'historique (`donnees/visites/`, un fichier par jour) est effacé après 6 mois ;
la durée se règle dans `lib/visites.php`.

`config.php` et la clé sont **hors du dossier public** et ignorés par Git. La clé n'est **jamais envoyée au navigateur** :
la page appelle `public/api/agent.php`, qui l'ajoute côté serveur.

Pour essayer en local, `php -S` sert aussi le mode normal une fois `config.php` et la clé en place.
Il désactive alors le mot de passe : à n'utiliser que sur votre machine.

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
| `public/api/`, `lib/` | la partie serveur du mode normal : appel à l'IA, publication, démos, connexion, visites |
| `public/stats/` | la page de l'historique des visites |
| `public/projet/` | `CLAUDE.md` et les fichiers des agents : en mode normal, ce sont les consignes exactes envoyées à l'IA |
| `scenario-etudiant/` | les textes du scénario ; après modification : `node outils/construire-scenario.mjs` |

Le moteur ne connaît pas la 3D : il demande « transfère `specs.md` à l'architecte », et la scène l'anime.
C'est ce découpage qui a permis de passer de la 2D à la 3D sans toucher à `orchestrateur.js`.
