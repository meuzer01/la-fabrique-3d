<?php
declare(strict_types=1);

// Historique des visites : un fichier par jour, donnees/visites/AAAA-MM-JJ.json.
// Une adresse IP est une donnée personnelle : les fichiers sont supprimés après 6 mois.

const CONSERVATION_JOURS = 180;
const VISITES_MAX_PAR_JOUR = 3000; // protections contre un robot qui remplirait le disque
const VISITES_MAX_PAR_IP = 300;

date_default_timezone_set('Europe/Paris');

// Enregistre une nouvelle visite et renvoie son identifiant, ou null si elle n'est pas enregistrée.
function ouvrir_visite(string $page, string $indice, string $ip): ?string
{
    supprimer_vieilles_visites();
    $jour = date('Y-m-d');
    $cle = bin2hex(random_bytes(12));
    $ok = avec_donnees("visites/$jour.json", function (array &$visites) use ($cle, $page, $indice, $ip): bool {
        $memeIp = count(array_filter($visites, fn (array $v): bool => $v['ip'] === $ip));
        if (count($visites) >= VISITES_MAX_PAR_JOUR || $memeIp >= VISITES_MAX_PAR_IP) {
            return false;
        }
        $visites[$cle] = ['debut' => time(), 'signal' => time(), 'page' => $page, 'compte' => $indice, 'ip' => $ip, 'duree' => 0];
        return true;
    });
    return $ok ? "$jour.$cle" : null;
}

// Met à jour le temps passé. La durée vient du navigateur : elle ne peut pas dépasser le temps réellement écoulé.
function prolonger_visite(string $id, int $duree, bool $parti): void
{
    if (!preg_match('/^(\d{4}-\d{2}-\d{2})\.([0-9a-f]{24})$/', $id, $m) || !is_file(RACINE . "/donnees/visites/$m[1].json")) {
        return;
    }
    avec_donnees("visites/$m[1].json", function (array &$visites) use ($m, $duree, $parti): void {
        if (!isset($visites[$m[2]])) {
            return;
        }
        $v = &$visites[$m[2]];
        $v['duree'] = max($v['duree'], min($duree, time() - $v['debut'] + 1));
        $v['signal'] = $parti ? 0 : time(); // sert à afficher « en ce moment »
    });
}

// Les visites, de la plus récente à la plus ancienne.
function lire_visites(int $max): array
{
    $fichiers = glob(RACINE . '/donnees/visites/*.json') ?: [];
    rsort($fichiers);
    $liste = [];
    foreach ($fichiers as $fichier) {
        $visites = array_values(json_decode((string) file_get_contents($fichier), true) ?: []);
        array_push($liste, ...array_reverse($visites));
        if (count($liste) >= $max) {
            break;
        }
    }
    return array_slice($liste, 0, $max);
}

function supprimer_vieilles_visites(): void
{
    $limite = date('Y-m-d', time() - CONSERVATION_JOURS * 86400);
    foreach (glob(RACINE . '/donnees/visites/*.json') ?: [] as $fichier) {
        if (basename($fichier, '.json') < $limite) {
            @unlink($fichier);
        }
    }
}
