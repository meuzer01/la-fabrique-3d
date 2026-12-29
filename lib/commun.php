<?php
declare(strict_types=1);

// Fonctions partagées par les scripts de public/api/.
// Ce dossier (lib/) est HORS du dossier public : Apache ne le sert jamais.

const RACINE = __DIR__ . '/..';

function config(): array
{
    static $config = null;
    if ($config === null) {
        $config = require RACINE . '/config.php';
    }
    return $config;
}

// Le serveur intégré de PHP (php -S) sert uniquement au développement, sur la machine
// de l'enseignant : dans ce cas, pas de mot de passe. En production (Apache), jamais.
// Pour essayer la connexion en local, mettez 'dev_sans_mot_de_passe' => false dans config.php.
function mode_dev(): bool
{
    return PHP_SAPI === 'cli-server' && (config()['dev_sans_mot_de_passe'] ?? true);
}

// ——— Accès réservé ———
// Après un bon mot de passe, le navigateur reçoit deux cookies :
//   fabrique_acces  : un jeton commun, qu'Apache vérifie avant de servir une page (voir la configuration du site) ;
//   fabrique_compte : QUEL mot de passe a servi, signé avec un secret qui ne quitte jamais le serveur.
//                     On ne peut donc ni le modifier, ni le supprimer pour échapper à sa limite.
// Les scripts PHP exigent les deux.
const COOKIE_ACCES = 'fabrique_acces';
const COOKIE_COMPTE = 'fabrique_compte';
const DUREE_DEMO = 4 * 3600; // une démo lancée doit se terminer dans ce délai

// Les mots de passe possibles : id, hachage, et nombre maximal de démos (null = sans limite).
function comptes(): array
{
    return config()['comptes'] ?? [];
}

function signer_compte(string $id, string $session): string
{
    return hash_hmac('sha256', "$id.$session", (string) config()['secret_comptes']);
}

// Le compte connecté (avec sa session), ou null.
function compte_courant(): ?array
{
    if (mode_dev()) {
        return ['id' => 'dev', 'demos_max' => null, 'session' => 'dev'];
    }
    $jeton = (string) (config()['jeton_acces'] ?? '');
    $secret = (string) (config()['secret_comptes'] ?? '');
    if ($jeton === '' || $secret === '' || !hash_equals($jeton, (string) ($_COOKIE[COOKIE_ACCES] ?? ''))) {
        return null;
    }
    $parties = explode('.', (string) ($_COOKIE[COOKIE_COMPTE] ?? ''));
    if (count($parties) !== 3 || !hash_equals(signer_compte($parties[0], $parties[1]), $parties[2])) {
        return null;
    }
    foreach (comptes() as $compte) {
        if ($compte['id'] === $parties[0]) {
            return $compte + ['demos_max' => null, 'session' => $parties[1]];
        }
    }
    return null; // ce mot de passe a été retiré de config.php
}

function est_connecte(): bool
{
    return compte_courant() !== null;
}

function exiger_connexion(): array
{
    return compte_courant() ?? repondre_json(['erreur' => 'Mot de passe requis : reconnectez-vous.'], 401);
}

function poser_cookies_acces(string $jeton, string $compte, int $expiration): void
{
    foreach ([COOKIE_ACCES => $jeton, COOKIE_COMPTE => $compte] as $nom => $valeur) {
        setcookie($nom, $valeur, [
            'expires'  => $expiration,
            'path'     => '/',
            'secure'   => PHP_SAPI !== 'cli-server',
            'httponly' => true,
            'samesite' => 'Lax',
        ]);
    }
}

// ——— Mots de passe limités à un certain nombre de démos ———
// Le compteur (donnees/comptes/<id>.json) est commun à toutes les personnes qui utilisent ce mot de passe.
// Une démo est comptée quand l'agent de sécurité accepte la demande : une demande refusée ne coûte rien.
// Pour remettre un compteur à zéro, supprimez son fichier.

// Lit un fichier JSON de donnees/, le modifie si besoin avec $modifier (sous verrou), et renvoie
// ce que $modifier renvoie. Renvoie null si le fichier ne peut pas être ouvert.
function avec_donnees(string $chemin, callable $modifier): mixed
{
    $fichier = RACINE . "/donnees/$chemin";
    if (!is_dir(dirname($fichier))) {
        @mkdir(dirname($fichier), 0775, true);
    }
    $f = @fopen($fichier, 'c+');
    if ($f === false) {
        return null;
    }
    flock($f, LOCK_EX);
    $etat = json_decode((string) stream_get_contents($f), true) ?: [];
    $avant = $etat;
    $resultat = $modifier($etat);
    if ($etat !== $avant) {
        ftruncate($f, 0);
        rewind($f);
        fwrite($f, (string) json_encode($etat));
    }
    flock($f, LOCK_UN);
    fclose($f);
    return $resultat;
}

function avec_compteur(array $compte, callable $modifier): mixed
{
    return avec_donnees("comptes/{$compte['id']}.json", function (array &$etat) use ($modifier): mixed {
        $etat += ['utilisees' => 0, 'ouvertes' => []];
        return $modifier($etat);
    }) ?? repondre_json(['erreur' => 'Le compteur de démos est illisible sur le serveur.'], 500); // dans le doute, on refuse
}

// Nombre de démos restantes, ou null si le mot de passe est sans limite.
function demos_restantes(array $compte): ?int
{
    if ($compte['demos_max'] === null) {
        return null;
    }
    return avec_compteur($compte, fn (array &$etat): int => max(0, $compte['demos_max'] - $etat['utilisees']));
}

// Compte une démo de plus. Renvoie false s'il n'en restait plus.
function ouvrir_demo(array $compte): bool
{
    if ($compte['demos_max'] === null) {
        return true;
    }
    return avec_compteur($compte, function (array &$etat) use ($compte): bool {
        if ($etat['utilisees'] >= $compte['demos_max']) {
            return false;
        }
        $etat['utilisees']++;
        $etat['ouvertes'] = array_filter($etat['ouvertes'], fn ($t) => $t > time() - DUREE_DEMO);
        $etat['ouvertes'][$compte['session']] = time();
        return true;
    });
}

// Avec un mot de passe limité, l'équipe ne travaille (et ne publie) que pendant une démo déjà comptée.
function exiger_demo_ouverte(array $compte): void
{
    if ($compte['demos_max'] === null) {
        return;
    }
    $ouverte = avec_compteur($compte, fn (array &$etat): bool => ($etat['ouvertes'][$compte['session']] ?? 0) > time() - DUREE_DEMO);
    if (!$ouverte) {
        repondre_json(['erreur' => 'Aucune démo en cours : relancez la demande depuis le début.'], 403);
    }
}

function message_limite(array $compte): string
{
    return "Ce mot de passe a déjà servi pour ses {$compte['demos_max']} démos : il ne fonctionne plus.";
}

function repondre_json(array $donnees, int $code = 200): never
{
    http_response_code($code);
    header('Content-Type: application/json; charset=utf-8');
    header('Cache-Control: no-store');
    echo json_encode($donnees, JSON_UNESCAPED_UNICODE | JSON_UNESCAPED_SLASHES);
    exit;
}

function lire_json_entree(int $tailleMax = 2_000_000): array
{
    $brut = file_get_contents('php://input', false, null, 0, $tailleMax + 1);
    if ($brut === false || strlen($brut) > $tailleMax) {
        repondre_json(['erreur' => 'Requête trop volumineuse.'], 413);
    }
    $donnees = json_decode($brut, true);
    return is_array($donnees) ? $donnees : [];
}

// Limite anti-abus très simple : nombre total d'appels à l'IA sur une fenêtre glissante.
function limiter_debit(): void
{
    $max = (int) (config()['debit_max'] ?? 400);
    $fenetre = (int) (config()['debit_fenetre'] ?? 3600);
    $fichier = RACINE . '/donnees/debit.json';
    $f = fopen($fichier, 'c+');
    if ($f === false) {
        return;
    }
    flock($f, LOCK_EX);
    $appels = json_decode((string) stream_get_contents($f), true) ?: [];
    $maintenant = time();
    $appels = array_values(array_filter($appels, fn ($t) => $t > $maintenant - $fenetre));
    $trop = count($appels) >= $max;
    if (!$trop) {
        $appels[] = $maintenant;
        ftruncate($f, 0);
        rewind($f);
        fwrite($f, json_encode($appels));
    }
    flock($f, LOCK_UN);
    fclose($f);
    if ($trop) {
        repondre_json(['erreur' => "Trop d'appels à l'IA pour le moment. Réessayez plus tard."], 429);
    }
}

// ——— Agent de sécurité : mémoire des demandes acceptées ———
// Chaque demande acceptée est notée (par son empreinte) pendant 2 heures.

function empreinte_besoin(string $besoin): string
{
    return hash('sha256', (string) preg_replace('/\s+/u', ' ', trim($besoin)));
}

// true = ACCEPTÉ, false = REFUSÉ ou réponse illisible (dans le doute, on refuse).
function verdict_securite(string $texte): bool
{
    return (bool) preg_match('/VERDICT\s*:\s*ACCEPT/iu', $texte) && !preg_match('/VERDICT\s*:\s*REFUS/iu', $texte);
}

function memoriser_besoin_valide(string $besoin): void
{
    $dossier = RACINE . '/donnees/besoins-valides';
    if (!is_dir($dossier)) {
        @mkdir($dossier, 0775, true);
    }
    foreach (glob("$dossier/*") ?: [] as $ancien) {
        if (filemtime($ancien) < time() - 7200) {
            @unlink($ancien);
        }
    }
    @touch("$dossier/" . empreinte_besoin($besoin));
}

function besoin_valide(string $besoin): bool
{
    $fichier = RACINE . '/donnees/besoins-valides/' . empreinte_besoin($besoin);
    return trim($besoin) !== '' && is_file($fichier) && filemtime($fichier) >= time() - 7200;
}

function identifiant_valide(string $id): bool
{
    return (bool) preg_match('/^[a-z0-9][a-z0-9-]{2,60}$/', $id);
}
