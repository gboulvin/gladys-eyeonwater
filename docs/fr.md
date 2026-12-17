# EyeOnWater

Compteurs d'eau connectés EyeOnWater (Badger Meter) : relevé et consommation d'eau dans Gladys.

## Installation

1. Dans Gladys, ouvrez **Intégrations**, puis la boutique d'intégrations externes.
2. Cherchez **EyeOnWater** et cliquez sur **Installer**.
3. Attendez le démarrage du conteneur.

## Configuration

Ouvrez l'onglet **Configuration** et renseignez : le portail (eyeonwater.com pour les États-Unis, eyeonwater.ca pour le Canada), l'e-mail et le mot de passe de votre compte EyeOnWater, et l'intervalle de rafraîchissement (les compteurs remontent environ une fois par heure). Enregistrez, puis appuyez sur **Tester la connexion**.

## Utilisation

Ouvrez **Appareils**, puis **Scanner** : chaque compteur d'eau de votre compte est proposé comme appareil, avec son relevé en mètres cubes (les autres unités, gallons ou pieds cubes, sont converties). Ajoutez-le à un tableau de bord ou suivez l'historique du relevé.

## Scènes et tableaux de bord

- **Déclencheurs** : _Relevé du compteur modifié_ (variables : relevé et volume consommé depuis le dernier relevé) et _EyeOnWater injoignable_ (connexion refusée ou erreur du service).
- **Action** : _Actualiser les relevés d'eau_ lit les compteurs immédiatement (sorties : nombre de compteurs, premier relevé).
- **Widget** : _Compteurs d'eau_ affiche les relevés, l'état de la connexion et un bouton d'actualisation.

## Remarques

EyeOnWater n'a pas d'API publique : comme l'intégration Home Assistant, celle-ci se connecte au portail client. Elle a donc besoin du cloud et ne fonctionne qu'avec les distributeurs qui utilisent EyeOnWater (États-Unis et Canada). Le mot de passe est stocké par Gladys comme secret et jamais journalisé.

## Aide

Questions et bugs : [issues GitHub](https://github.com/gboulvin/gladys-eyeonwater/issues).
