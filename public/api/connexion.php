<?php
declare(strict_types=1);
require __DIR__ . '/../../lib/commun.php';

// GET                 : suis-je connecté ? et combien de démos me reste-t-il ?
// GET ?deconnexion=1  : supprime les cookies d'accès et renvoie vers la page de connexion
// POST {"code": "…"}  : vérifie le mot de passe et pose les cookies d'accès (30 jours)

if ($_SERVER['REQUEST_METHOD'] === 'GET') {
    if (isset($_GET['deconnexion'])) {
        poser_cookies_acces('', '', time() - 3600);
        header('Location: /connexion.html');
        exit;
    }
    $compte = compte_courant();
    repondre_json([
        'connecte'  => $compte !== null,
        'dev'       => mode_dev(),
        'restantes' => $compte === null ? null : demos_restantes($compte), // null : sans limite
        'max'       => $compte['demos_max'] ?? null,
    ]);
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    repondre_json(['erreur' => 'Méthode non autorisée.'], 405);
}

$code = (string) (lire_json_entree(10_000)['code'] ?? '');
$jeton = (string) (config()['jeton_acces'] ?? '');
$secret = (string) (config()['secret_comptes'] ?? '');

$trouve = null;
foreach (comptes() as $compte) {
    if (($compte['hash'] ?? '') !== '' && password_verify($code, $compte['hash'])) {
        $trouve = $compte + ['demos_max' => null];
        break;
    }
}
if ($trouve === null || $jeton === '' || $secret === '') {
    sleep(1); // ralentit les essais au hasard
    repondre_json(['erreur' => 'Mot de passe incorrect.'], 403);
}
if (demos_restantes($trouve) === 0) {
    repondre_json(['erreur' => message_limite($trouve)], 403);
}

$session = bin2hex(random_bytes(8));
poser_cookies_acces($jeton, $trouve['id'] . '.' . $session . '.' . signer_compte($trouve['id'], $session), time() + 30 * 86400);
repondre_json(['connecte' => true]);
