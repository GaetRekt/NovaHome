<p align="center">
  <img src="assets/logo.png" width="112" height="112" alt="Logo de NovaHome">
</p>

<h1 align="center">NovaHome</h1>

<p align="center">
  Un accueil de console pour le mode Jeu de Steam : le jeu choisi occupe l’écran, une grande horloge, des raccourcis nommés, une boutique commune et vos amis à portée de manette.
</p>

<p align="center">
  <b>Français</b> · <a href="README.en.md">English</a> · <a href="CHANGELOG.md">Notes de version</a> · <a href="LICENSE">Licence MIT</a>
</p>

<!-- ai-notice -->
> [!IMPORTANT]
> **Projet réalisé avec l'IA, à l'état d'ébauche.** Le code et la documentation de ce dépôt ont été écrits avec l'aide de l'intelligence artificielle. Ce n'est pas un produit fini : il sert à proposer des idées et à montrer ce qu'il est possible de faire. Libre à vous de l'essayer et de le reprendre ; il est fourni sans garantie ni suivi promis.

<p align="center">
  <img src="media/home.jpg" width="860" alt="L’accueil de NovaHome : l’heure et les boutons du système en haut, le jeu choisi avec son image et son logo, la rangée « Derniers jeux joués »">
</p>

---

## Sommaire

- [Présentation](#présentation)
- [Compatibilité](#compatibilité)
- [Installation](#installation)
- [Fonctionnalités](#fonctionnalités)
- [Commandes à la manette](#commandes-à-la-manette)
- [Réglages](#réglages)
- [Avec ou sans les autres plugins](#avec-ou-sans-les-autres-plugins)
- [Confidentialité et réseau](#confidentialité-et-réseau)
- [Dépannage](#dépannage)
- [Construire depuis les sources](#construire-depuis-les-sources)
- [Licence](#licence)

## Présentation

NovaHome est un plugin [Decky Loader](https://decky.xyz/) qui remplace l’écran d’accueil du mode Jeu de Steam. Il est pensé pour une console de salon pilotée à la manette et lue de loin, sur un téléviseur :

- le jeu sélectionné fournit l’image de fond et sa teinte (un jeu de console montre sa jaquette, nette, sur la teinte de sa couleur) ; son logo, son état et deux informations utiles s’affichent au-dessus des jaquettes ; un jeu lancé pendant l’essai d’un plugin n’est jamais mis en avant ;
- les derniers jeux joués et, une page plus bas, une rangée « Découvrir » (ou une collection Steam au choix) et des raccourcis nommés vers les endroits utiles de la console ;
- une page Amis et une page de discussion plein écran, avec appels vocaux, Matrix en option, et Discord, par son site officiel ou par l’extension Steamcord ;
- un écran de repos, une feuille Alimentation claire et des mises à jour intégrées.

NovaHome suit la langue de Steam : français si Steam est en français, anglais pour toute autre langue.

NovaHome appartient à une famille de plugins, accompagnée d’un thème, qui donne au mode Jeu de Steam l’allure d’une console de salon. C’est pourquoi ses écrans s’appellent « Accueil de la console » et « Ciel des jeux ». Il fonctionne aussi seul, sans le thème ni les autres plugins.

## Compatibilité

| | |
|---|---|
| **Steam** | Mode Jeu (Big Picture), client actuel comme client précédent. |
| **Decky Loader** | 3.x et 4.x. |
| **Systèmes** | SteamOS et les distributions qui lancent Steam en mode Jeu (CachyOS, Bazzite…). |
| **Écrans** | 1080p, 1280 × 800 (Steam Deck) et 720p ; la mise en page suit la hauteur de l’écran. |
| **Commandes** | Manette (Xbox, Steam Deck…), clavier et écran tactile en complément. |

Un seul accueil à la fois : désactivez ou retirez d’abord tout autre plugin qui remplace l’accueil de Steam.

## Installation

NovaHome n’est pas distribué par le magasin de Decky. Il s’installe à partir de l’archive publiée avec chaque version dans la page [**Releases**](https://github.com/GaetRekt/NovaHome/releases) du dépôt <https://github.com/GaetRekt/NovaHome> : le fichier `NovaHome-vX.Y.Z-decky.zip`, accompagné de son empreinte SHA-256.

**Depuis l’adresse de l’archive** (le plus simple)

1. Dans Decky, ouvrez **Paramètres › Général** et activez le **Mode développeur**.
2. Dans **Paramètres › Développeur**, choisissez **Installer un plugin depuis une URL**.
3. Collez l’adresse du fichier `NovaHome-vX.Y.Z-decky.zip` de la dernière version, puis confirmez.

**Depuis un fichier ZIP**

1. Copiez `NovaHome-vX.Y.Z-decky.zip` sur la console.
2. Dans Decky : **Paramètres › Développeur › Installer un plugin depuis un fichier ZIP**, puis choisissez le fichier.

Une fois installé, l’accueil de NovaHome remplace celui de Steam. Pour retrouver l’accueil de Steam sans désinstaller : menu d’accès rapide › **Accueil** › interrupteur « Accueil de la console ».

Les versions suivantes s’installent depuis NovaHome lui-même (voir [Mises à jour](#mises-à-jour)).

**Désinstallation** : depuis la liste des plugins de Decky ; l’accueil de Steam revient aussitôt. Restent sur la console vos choix d’affichage, la liste des jeux masqués, la liste « À suivre » et le jeu du jour de « Parce que vous avez joué à… » (stockage local de Steam) et, dans les dossiers `settings` et `data` de Decky, un sous-dossier `NovaHome` : la session Matrix si vous l’avez activée (ses clés de chiffrement sont dans le stockage du navigateur de Steam), les caches de Découvrir et des nouveautés, la fin de vos parties hors Steam. Pour ne laisser ni compte connecté ni clé, déconnectez Matrix avant de désinstaller ; ces sous-dossiers peuvent ensuite être supprimés.

## Fonctionnalités

### L’accueil

- **Le jeu sélectionné** : son illustration en fond, son logo (ou son nom en texte), puis un état au plus (en cours, en installation, non installé) et deux informations au plus, les plus utiles d’abord : amis qui y jouent, provenance, durée estimée, dernière session, temps de jeu, taille. Une jauge montre les succès obtenus.
- **Derniers jeux joués** : la rangée principale, faite de la liste de Steam complétée par votre bibliothèque, chaque jeu à la date de sa dernière partie ; le jeu en focus s’ouvre en carte large. Le nombre de jeux mis en avant se règle (de 3 à 6), et la taille des jaquettes aussi (Normale ou Grande).
- **Prêt à jouer** : un jeu qui vient de finir de s’installer, depuis Steam ou depuis GameDeck, arrive en tête de la rangée avec cette pastille, jusqu’à son premier lancement. Le réglage se coupe dans le panneau (Jeux › Prêt à jouer).
- **Au retour d’une partie** : le focus revient sur le jeu quitté et une ligne dit la session, à partir de cinq minutes (« Partie de 1 h 12 · 2 nouveaux succès »).
- **Jeux hors Steam** : « Joué il y a… » compte depuis la fin de la partie, et le temps de jeu comprend les parties jouées pendant que leur lanceur a arrêté Steam (jeux PS5 de *KytyPS5-Native*), lues dans le journal de la console.
- **Temps pour finir** : « 6 h jouées, environ 12 h pour finir » sous le jeu, quand *HLTB for Deck* garde sur la console la durée donnée par HowLongToBeat ; aucun serveur n’est contacté.
- **Une page plus bas** : au repos, l’accueil ne montre que le jeu choisi et vos derniers jeux ; un mot et une flèche disent ce qu’il y a dessous. ▼ fait glisser la page : le jeu de Découvrir en focus, avec son prix et ce que fait X, sa rangée entière, les nouveautés, puis les raccourcis. ▲, B ou LB ramènent au jeu quitté. La rangée est « Découvrir » (par défaut), une collection Steam (Favoris ou une collection à vous) ou aucune ; elle peut aussi rester sous les jeux (« Affichage de la rangée : Toujours visible »).
- **Raccourcis nommés** : Bibliothèque, Découvrir, Magasin Steam, et les endroits apportés par les autres plugins installés (catalogue, consoles, jeu à plusieurs, vidéos, captures…). Une page de plugin ou de Steam peut s’y ajouter : menu d’accès rapide › Accueil › **Ajouter une application**.
- **En haut à droite** : Rechercher, Amis (avec le nombre d’amis en jeu, réglable), Téléchargements (un anneau montre la progression), Réglages, Accès rapide, Changer de profil (seulement si plusieurs comptes sont mémorisés) et Alimentation.
- **Jeux hors de Steam** : un raccourci indique d’où il vient (« Epic · Heroic », « GOG · Heroic », « Lutris »…). Un raccourci dont le programme n’existe plus quitte l’accueil, sans être retiré de Steam ; un jeu sur un disque simplement débranché garde sa tuile.
- **Jeux de console** : un jeu ajouté par un gestionnaire de ROM affiche sa console. Sans image dans Steam, NovaHome cherche sa jaquette, puis un écran-titre ; à défaut, une carte sobre porte le nom de la console et le titre.
- **Installations** : une barre et un pourcentage au pied de la tuile d’un jeu en cours d’installation ou de mise à jour.
- **Masquer de l’accueil** : depuis le menu ≡ d’un jeu ; le jeu reste dans la bibliothèque. **Tout réafficher** dans le menu d’accès rapide.
- **Options**, désactivées par défaut : « Météo sur l’accueil », « Nouveautés sur l’accueil » (actualités des jeux et flux RSS), l’onglet « Ce jour-là », « Bande-annonce en fond » et « Mouvement lent de l’illustration ».

<p align="center">
  <img src="media/home-discover.jpg" width="860" alt="La page du bas de l’accueil : la rangée Découvrir avec un jeu en focus, son image et son prix sur Steam au-dessus, puis les raccourcis nommés">
</p>

### Découvrir

Un seul endroit pour trouver un jeu, quelle que soit sa source, ouvert depuis l’accueil ou depuis le menu du bouton Steam :

- le **Magasin Steam** (jeux les plus vendus de la semaine, numérotés, nouveautés, jeux à venir avec leur date, promotions, recherche ; les contenus additionnels sur une étagère à part) ;
- les sources que d’autres plugins déclarent sur la console (catalogue de jeux, jeux de console, bibliothèques Epic, GOG et Amazon) ;
- en option, les **jeux offerts** signalés par *Free Loader*, avec leur date de fin.

Les rubriques : **Ce soir** (vos jeux installés, chacun avec une raison d’y revenir, ceux qui se finissent en une soirée, un jeu tiré au hasard ; X lance le jeu, Y le marque terminé), **À la une** (une vitrine dans un ordre fixe : Sélection du moment, En promotion, Les plus vendus cette semaine, Gratuits, Nouveautés, À venir, Dans le Catalogue, Consoles, puis « Parce que vous avez joué à… » ; la sélection ne propose que ce qu’on peut avoir maintenant, les jeux à venir gardent leur rangée ; rien de ce que vous possédez déjà, sauf dans les meilleures ventes de la semaine, gardées entières), **Rechercher**, **Jeux PC**, **Genres** (douze genres, « À plusieurs sur le canapé » et « Coopération en ligne » ; chacun ouvre une page entière, avec les jeux du Magasin Steam et ceux du Catalogue et des consoles que la page connaît), **Consoles** (une étagère par console), **Possédés** (une étagère par boutique : Magasin Steam, Epic, GOG, Amazon, EA) et **Options**. Une rubrique s’ouvre sur sa première étagère **entière**, titres compris, et ▼ amène la suivante à la même place ; à droite du titre, un repère discret (« 3 / 8 ») dit où l’on est. « À la une » s’ouvre sur trois grandes tuiles en largeur. Chaque rangée finit par **« Tout voir »** et le nombre réel de jeux de sa catégorie : la page de la catégorie les montre tous, deux rangées à la fois, avec trois boutons, Trier (prix, réduction, date, avis), Où (PC, consoles, vos jeux) et Prix (gratuit, moins de 10 €, en promotion). Un jeu sans prix passe à la fin du tri, il ne disparaît jamais. Sous chaque jaquette, partout, la même ligne grise : la plateforme et l’année (« PC · 2019 », « Super NES · 1993 »), puis à part, au bout, ce qui décide : le prix, la remise, « Gratuit », « ✓ Installé », « Possédé », la date d’un jeu à venir ou l’avancement d’une installation. Jamais de taille sous une jaquette : elle est dans la scène et la fiche. Rien n’est posé sur l’image.

**À la manette** : LB et RB changent de rubrique et posent le focus sur un jeu (celui laissé dans la rubrique, sinon le premier) ; LT et RT mènent à la première et à la dernière rangée, dans la même colonne ; ≡ sur un jeu, dans une rangée ou dans sa fiche, ouvre **son menu** : l’ajouter à « À suivre » ou l’en retirer, le masquer, aller à une rangée (la liste s’ouvre sur celle où l’on est), ouvrir les Options du magasin, d’où B rend la fiche sur la même case. Un jeu masqué quitte aussitôt les rangées et la recherche. Découvrir ne se rouvre jamais sur Options. En haut de la page, une scène suit le focus : l’image du jeu jusqu’au bord de l’écran, son logo, ses avis et ses genres, une phrase ou deux, puis la ligne d’achat — le bouton de X et une ou deux offres, avec leur prix dans la boutique Steam de votre pays, l’ancien prix et la fin de la promotion. Pour un jeu du catalogue ou de console sans page Steam, ce sont les faits de sa source (date, studio, genres, note de la presse) ; pour un jeu de vos autres boutiques, ceux du Magasin Steam quand le même titre y existe. Ces informations sont demandées par lots, une fois par étagère, jamais pendant une partie, et gardées 6 heures ; seules les données publiques des rangées sont écrites sur la console, jamais une recherche ni un jeu possédé. Un jeu du catalogue en cours d’installation dit son avancement sous sa jaquette (« Installation 40 % »). Le contenu pour adultes est écarté par défaut.

**Ce qui est affiché reste affiché** : une étagère garde ses jeux pendant qu’une source est relue, et une source en échec ou muette ne les efface jamais. Après une coupure de réseau, les étagères, les prix et les images reviennent seuls ; « Réessayer » relance tout de suite. Ouverte pendant une partie avant d’avoir été chargée, la page l’indique et se charge quand la partie se termine.

**Un jeu, une fiche** — celle du kit partagé par les plugins de la console, la même que celle du Catalogue : LB et RB n’y font rien, B la ferme et rend la tuile, Y ouvre la « Page du Magasin Steam ». Un même jeu vu par plusieurs sources ne forme qu’une tuile : ses identifiants (Steam, IGDB, SteamGridDB) le réunissent, sinon son titre et l’année de sa première sortie, lus de la même façon chez chaque source (« NINJA GAIDEN Σ » est « Ninja Gaiden Sigma »). Deux éditions différentes (« Definitive », « Remastered »…), un ancien jeu et son remake restent deux jeux ; sans certitude, les deux tuiles restent. Un jeu vendu sur Steam porte partout le nom que Steam lui donne, et l’année ajoutée pour distinguer deux jeux du même nom est celle de la première sortie, jamais celle de la mise en vente. Un jeu en vente que vous possédez dans une autre boutique dit « Possédé ». Le portage PC d’un jeu de console (« Portage PC » du catalogue) et le jeu de la console lui-même ne forment qu’une tuile, dont la fiche propose les deux, sous « Portage PC » et « Avec un émulateur ». Le premier écran de sa fiche dit l’essentiel : la scène, quatre cases, quatre captures. Les cases sont d’abord les façons d’avoir le jeu, la conseillée en tête (« Installer · 32 à 69 Go » dans le Catalogue, « Voir sur Steam · 38,99 € », « Obtenir » dans Consoles, « Voir dans la bibliothèque » pour un jeu possédé), puis des faits sûrs : votre partie, les avis des joueurs, la manette et comment le jeu tourne ici. Au-delà de quatre, les autres sont dans « Autres sources ». Plus bas : la description entière, la date de sortie, le développement et l’édition, la presse, les modes de jeu, l’âge, les langues, les contenus additionnels, les amis qui possèdent le jeu (comme la fiche du Catalogue) et, pour un jeu à vous, votre temps de jeu et vos succès. A sur une capture l’agrandit. Un ancien numéro Steam qu’une source garde pour un jeu que Steam vend aujourd’hui sous un autre ne fait pas une deuxième tuile. **Les mêmes faits que le Catalogue de GameDeck**, selon une règle commune : la note de la presse est celle de Metacritic sur le Magasin Steam, sinon celle des critiques d’IGDB ; les avis des joueurs reprennent le libellé de Steam (« Très positif ») ; les genres, la date, le développement et l’édition sont ceux du Magasin Steam, chaque société nommée une fois ; la description est la description courte de Steam, sans ses phrases en capitales ; les modes, la manette et les langues (avec les sous-titres) sont ceux du Magasin Steam. Les textes sont traités par un seul module, le même fichier dans NovaHome et dans GameDeck. Une fiche dit la même chose quelle que soit la porte qui l’a ouverte (« À la une », une étagère, « Rechercher ») : à son ouverture, chaque source est interrogée sur le titre du jeu. La **source préférée** (Options du magasin) passe en tête des façons d’obtenir le jeu, sur la tuile, la scène et la fiche, et devient l’action de X ; un jeu que vous avez déjà propose toujours d’abord votre version. Un jeu gratuit sur Steam propose d’abord « Obtenir », sauf si vous préférez le Catalogue. Une promotion de Steam se voit sous la jaquette et dans la scène, même quand le Catalogue passe en premier ; dans la scène, à côté d’une autre offre, elle garde son ancien prix barré et sa date de fin tant que la ligne les tient (la date part d’abord, le prix jamais). Sans promotion, le prix entier reste dans la scène et la fiche. Si une source n’a pas encore répondu quand la fiche s’ouvre, la fiche la redemande et se complète à son arrivée (captures, taille), sous le focus, sans rien déplacer au-dessus. Un jeu en cours de téléchargement ou de mise à jour le dit d’abord, et garde « Jouer » en second quand il se lance encore.

**Les jeux de console** ont leur fiche : année, nombre de joueurs, modes de jeu, versions, et « Jouer » pour un jeu installé par Consoles ; quand la version PC du même jeu est connue, la fiche reprend sa description, ses genres et ses captures, jamais son prix ; sans version PC, elle reprend les mots et les captures du même jeu sur une autre console (même identifiant IGDB), dans la langue de Steam. Un jeu qui n’a qu’une jaquette la montre à côté des cases, puis d’autres jeux de la même console ; un jeu sans aucune image montre sa carte et les autres jeux de sa série. Dans « Consoles », la scène montre une capture du jeu. Les contenus additionnels ont une seule forme : leur nom, leur promotion, leur prix.

Quand Steam n’a pas de texte français pour un jeu, sa fiche montre le texte anglais, avec la mention « En anglais ». Les textes de Steam sont remis en typographie française (apostrophes et guillemets, majuscules d’un titre anglais ramenées à la phrase) ; un titre qui porte son année est daté de cette année ; le titre d’une section reste visible quand on remonte sur sa première ligne.

**Options du magasin** choisit les lieux montrés (Magasin Steam, Catalogue, Consoles, Boutiques), les prix et promotions, les jeux pour adultes, la source préférée et la présence de Découvrir dans le menu Steam ; la liste des jeux masqués permet de les réafficher un par un ou tous ensemble. La page s’ouvre aussi depuis les réglages de NovaHome et le menu d’accès rapide.

**À suivre** garde les jeux que vous voulez surveiller, 200 au plus. La liste a sa rangée en tête d’« À la une » et à la fin de « Possédés », avec le prix du moment ; elle dit « En promotion depuis votre ajout » quand une promotion rend le jeu moins cher que le jour où vous l’avez ajouté, et « Ajouté au Catalogue » quand il y arrive. Jamais de notification, rien n’est envoyé ni écrit dans votre compte Steam.

**Rechercher** montre deux rangées entières par page : ▼ et ▲ tournent la page aux bords, LT et RT de partout ; un bouton limite les résultats à PC, Consoles ou Jouable maintenant. Un genre tapé (« course », « coop », « gratuit ») met sa page avant les résultats, et des genres sont proposés sous le champ vide. La rubrique garde vos cinq dernières recherches tant que Steam tourne (jamais écrites nulle part). Une source plus lente ne retient pas la page : une ligne dit qu’elle est encore interrogée, ses jeux s’ajoutent quand elle répond, et celle qui n’a pas répondu est redemandée toute seule. Le titre exact vient en premier, puis les jeux connus de la série, où que le mot soit dans leur nom (« mario » donne aussi « Super Mario Bros. 3 »), avec leur jaquette, les plus répandus d’abord côté Consoles ; les versions modifiées et les démos passent derrière, ce que personne n’a reconnu et qui n’a pas d’image attend sous « Voir aussi N fichiers », et les contenus additionnels d’autres jeux n’y sont pas. L’ordre dépend de ce que chaque source répond ; **Options › Détails techniques** donne le pays de la boutique, la fraîcheur des données du Magasin Steam et un bouton « Actualiser les magasins ».

**Rien ne s’installe depuis Découvrir** : une offre ouvre la question d’installation de sa source (version, stockage, confirmation), la page du jeu dans la bibliothèque de Steam (son bouton Installer) pour un jeu possédé, ou la page de la source. B y ramène sur la même case de la fiche.

<p align="center">
  <img src="media/discover.jpg" width="860" alt="Découvrir, rubrique « À la une » : la scène du jeu en focus, puis la rangée des jeux gratuits sur Steam, avec la plateforme et l’année">
</p>

<p align="center">
  <img src="media/discover-genres.jpg" width="860" alt="Un genre ouvert dans Découvrir : la grille des jeux de plateformes, avec les boutons Trier, Où et Prix">
</p>

<p align="center">
  <img src="media/discover-sheet.jpg" width="860" alt="La fiche d’un jeu dans Découvrir : son logo, le prix sur Steam, l’avis des joueurs, la manette, les modes de jeu, quatre captures et « À propos du jeu »">
</p>

### Écran de repos « Ciel des jeux »

Après quelques minutes sans action sur l’accueil (3 par défaut ; 2, 5, 10 ou jamais), vos jeux deviennent un ciel : une étoile par jeu, placée selon la date de la dernière session et le temps passé, les plus proches reliées en petites constellations. Toutes les 40 secondes, une étoile s’allume et l’illustration de son jeu passe derrière l’heure ; rien ne bouge entre deux changements. La première touche réveille l’accueil sans rien lancer, le focus sur le jeu que vous aviez laissé. Jamais pendant un jeu, un appel, une vidéo ni dans les 15 minutes où une invitation à jouer attend. Un appel ou une nouvelle invitation à jouer de DeckLink réveille l’accueil de lui-même.

<p align="center">
  <img src="media/rest.jpg" width="760" alt="Ciel des jeux : les jeux récents en étoiles, le plus récent allumé avec son titre, l’heure en grand en bas à gauche">
</p>

### Amis et discussions

- **Page Amis** plein écran : En jeu, En ligne, Absent, Hors ligne. Selon ce que Steam permet à ce moment : rejoindre la partie, envoyer un message, inviter, Remote Play Together.
- **Discussion** plein écran : conversations récentes, bulles de messages, quatre réponses rapides et un champ de saisie avec le clavier de Steam.
- **Appels vocaux** : appeler, répondre, couper son micro, régler le volume, raccrocher. Une petite bulle peut afficher l’appel par-dessus un jeu, sans prendre la manette.
- **Matrix** (option) : vos conversations privées Matrix sur la même page, chiffrées de bout en bout, avec appels. Connexion par QR code ou par mot de passe, sur le serveur de votre choix. Matrix ne se charge que s’il est activé et se met en pause pendant un jeu (réglable).
- **Discord** : le bouton « Discord » de la page Amis ouvre le site officiel de Discord dans une page de la console, tenue à la manette. La première fois, scannez le code affiché avec l’application Discord du téléphone ; la connexion est gardée. La croix parcourt une liste, LB et RB passent d’une section à l’autre (serveurs, conversations, messages), LT et RT à l’élément voisin, A ouvre, X recherche, Y ouvre le clavier pour écrire, le stick droit fait défiler, B ferme une fenêtre de Discord puis quitte la page. Un appel continue quand on quitte la page, pendant un jeu aussi : le menu d’accès rapide › Accueil montre alors une carte Discord (couper ou rétablir le micro de la console, ouvrir, fermer), et l’accueil une pastille. Discord reste ouvert, environ 570 Mo, jusqu’à « Fermer Discord » ; un réglage le ferme dès qu’on quitte la page, sauf si le micro est en cours d’utilisation (Accueil et amis › Discord). NovaHome ne lit rien de Discord, ni messages, ni amis, ni compte : un appel se reconnaît au micro que le navigateur de Steam enregistre. **Pour parler en appel**, installez l’extension [Steamcord](https://github.com/Necrosiak/Steamcord) : le navigateur de Steam refuse le micro aux sites, elle non. Le bouton « Discord » l’ouvre alors à la place du site ; la pastille et la carte montrent son appel. Steamcord est l’œuvre d’un autre auteur et utilise Vesktop, un client Discord modifié que les conditions de Discord n’autorisent pas.
- **Invitations à jouer** (avec DeckLink) : une invitation en attente s’affiche en haut de l’accueil, dans une pastille « Salons ». Tant qu’elle attend, l’écran de repos ne vient pas ; une nouvelle invitation le réveille comme un appel. Le focus va sur la pastille quand l’accueil s’ouvre (à la fin du Repos de ConsoleDeck, par exemple) ou quand l’invitation arrive alors que personne ne navigue, jamais au milieu d’un déplacement ; A ouvre la liste des invitations de DeckLink pour l’accepter ou la refuser.

### Alimentation

Le bouton Alimentation ouvre une feuille à trois choix ; chacun dit ce qui se passe et comment revenir :

- **Repos** : écran noir et son coupé, la console reste allumée ; une touche de la manette rallume l’écran (nécessite ConsoleDeck).
- **Éteindre** et **Redémarrer**, toujours après confirmation. La confirmation dit d’abord ce qui serait interrompu : jeu en cours, partie en ligne, appel, téléchargement, transfert d’un autre plugin, vidéo.
- **Plus d’options** ouvre le menu d’alimentation de Steam.

La feuille ne propose pas la mise en veille du système, qui ne se réveille pas correctement sur certaines machines. Elle se désactive dans le menu d’accès rapide pour retrouver le menu de Steam.

<p align="center">
  <img src="media/power.jpg" width="520" alt="La feuille Alimentation : Repos, Éteindre, Redémarrer, Plus d’options">
</p>

### Mises à jour

NovaHome se met à jour à partir des versions publiées de ce dépôt ; une autre source Gitea ou GitHub peut être choisie. Trois modes : **Manuel**, **Prévenir** (vérifie toutes les six heures au plus) et **Installer au repos**. NovaHome étant installé par Decky Loader, ce dernier mode prévient seulement. L’archive doit correspondre à l’empreinte SHA-256 publiée avec elle, sinon elle est refusée ; l’installation passe par l’installateur de Decky, qui demande confirmation. Rien ne se passe pendant un jeu. Les changements de chaque version sont dans les [notes de version](CHANGELOG.md).

## Commandes à la manette

**Sur une tuile de jeu**

| Touche | Action |
|---|---|
| A | Ouvrir la fiche du jeu |
| X | Jouer, ou reprendre le jeu en cours |
| ≡ | Options du jeu : Jouer, Quitter le jeu, Page du jeu, Favoris, Masquer de l’accueil, Propriétés ; dans la rangée Découvrir : l’ajouter à « À suivre », le masquer, ouvrir Découvrir |
| Y | Arrêter la vidéo en cours (MediaDeck) |
| ▲ / ▼ | Boutons ronds / la page du dessous : rangée, nouveautés, raccourcis |
| RB / LB | Raccourcis du bas / retour aux jeux |

L’option **« A = Jouer »** (menu d’accès rapide › Accueil) donne le comportement d’une console : A lance le jeu, ≡ ouvre sa fiche et X ses options. La barre du bas de Steam rappelle toujours les touches utiles.

**Dans Découvrir et sur la rangée du même nom**

| Touche | Action |
|---|---|
| A | Voir la fiche (ou jouer un jeu installé, avec « A = Jouer ») |
| X | L’action du bouton de la scène : Jouer, Installer, Obtenir, Voir sur Steam |
| Y | Rechercher ; « Marquer terminé » dans « Ce soir » |
| ≡ | Options du jeu (le masquer, aller à une rangée, Options du magasin) ; dans « Consoles », aller à une console |
| LT / RT | Première / dernière rangée ; page précédente / suivante des résultats et d’une catégorie |

**Dans les pages de NovaHome** (Amis, discussion, réglages, Découvrir)

| Touche | Action |
|---|---|
| LB / RB | Rubrique précédente / suivante |
| A | Entrer, choisir |
| Y | Écrire (page de discussion) |
| B | Retour à l’endroit d’où la page a été ouverte |

## Réglages

- **Menu d’accès rapide › Accueil**, en cinq groupes : **Général** (l’accueil activé ou non, Apparence, écran de repos, Amis), **Jeux** (nombre, jaquettes, derniers jeux joués, « Prêt à jouer », rangée sous les jeux et son affichage, jeux masqués), **Découvrir** (dans le menu Steam ou non, source préférée, jeux offerts, prix et promotions, jeux pour adultes, lieux montrés et jeux masqués), **Informations et fond** (temps pour finir, amis en jeu, météo, nouveautés, bande-annonce…), **Boutons et raccourcis** (« A = Jouer », applications, feuille Alimentation) ; puis les mises à jour.
- **Page « Accueil et amis »** (bouton engrenage de la page Amis) : Appels (micro, sortie, volumes, mode de transmission), Bulle d’appel, Mon statut, Discussions et notifications, Météo, Nouveautés, Découvrir, Matrix, Discord, Apparence, Mises à jour, Détails techniques. Les réglages d’appel, de statut et de notification sont ceux de Steam lui-même, modifiés comme le font ses propres pages.

<p align="center">
  <img src="media/settings.jpg" width="760" alt="La page Accueil et amis : les rubriques à gauche, la rubrique « Nouveautés sur l’accueil » à droite sous son titre de page : afficher les nouveautés, ajouter un flux RSS ou Atom">
</p>

### Apparence

Les couleurs sont des options. Par défaut, la palette **Escales** donne une teinte à chaque lieu, sur un fond graphite : ambre à l’accueil, bleu ciel dans Découvrir, vert tendre sur les pages Amis et Discussions, craie dans les réglages. Aucun halo, aucune lueur : le focus est un aplat ou un anneau net.

| Réglage | Choix |
|---|---|
| Portée | Suivre la console (les autres applications de la console partagent le même réglage) ou réglage propre à l’accueil |
| Palette | Escales, Veillée, Craie, Ardoise, Menthe 2026, Personnalisée ; l’aperçu suit le focus, A choisit, B revient, Y montre la palette en plein écran |
| Couleurs des lieux | La couleur de chaque lieu, nommée (Ambre, Bleu ciel…) : ◀ ▶ en essaie une autre et Y change son intensité, en aperçu ; A la garde, B rend celle d’avant, X la rétablit |
| Fond | Celui de la palette, Graphite, Brun, Bleuté ou Noir (écrans OLED) |
| Couleurs du jeu | Le fond de l’accueil prend la teinte de l’image du jeu, bornée pour rester lisible |
| Taille du texte | 100, 115 ou 130 % |
| Animations réduites | Rien ne glisse ni ne grandit sous le focus |
| Densité | Aérée ou Compacte |

<p align="center">
  <img src="media/appearance.jpg" width="760" alt="La rubrique Apparence de la page Accueil et amis : la portée, les six palettes en cartes, puis la couleur de chaque lieu, nommée">
</p>

## Avec ou sans les autres plugins

NovaHome fonctionne seul, sans thème ni autre plugin : ses couleurs viennent de la palette choisie dans Apparence (Escales si rien n’est choisi), posée sur ses propres pages, le même rendu avec ou sans thème. Il ne prend que la route d’accueil de Steam, la rend dès qu’il est désactivé, retiré ou en erreur, et ses styles ne visent que ses propres éléments. Essayé avec CSS Loader sous Obsidian, Material You (clair), Fonts (OpenDyslexic) et CapyMenu (menu rapide).

<p align="center">
  <img src="media/home-plain.jpg" width="760" alt="L’accueil sans le thème BC250 Nova : le même dessin, la légende du bas est celle de Steam">
</p>

Il s’enrichit de ce qui est installé, sans en dépendre :

| Plugin | Apport |
|---|---|
| [ConsoleDeck](https://github.com/GaetRekt/ConsoleDeck) | Repos, réglages de la console, file de notifications commune, page commune des mises à jour ; son Apparence règle celle de toute la console |
| [MediaDeck](https://github.com/GaetRekt/MediaDeck) | La vidéo en cours et « Reprendre » sur l’accueil ; l’écran de repos ne vient pas pendant une lecture |
| [GameDeck](https://github.com/GaetRekt/GameDeck) | Le raccourci Catalogue, ses jeux et ses offres dans Découvrir, l’avancement de ses téléchargements et de ses installations, les succès de ses jeux |
| [ROMDeck](https://github.com/GaetRekt/ROMDeck) | Le raccourci Consoles, ses offres dans Découvrir, le nom de la console et la jaquette de ses jeux |
| SkullKey | Les jeux de vos autres boutiques dans Découvrir |
| [SplitDeck](https://github.com/GaetRekt/SplitDeck) | Le raccourci « Jeu à plusieurs » ; la feuille Alimentation prévient d’une session à plusieurs en cours |
| [DeckLink](https://github.com/GaetRekt/DeckLink) | Ses contacts et ses invitations sur la page Amis ; une invitation à jouer en attente sur l’accueil (pastille « Salons », A pour l’ouvrir) |
| TabMaster | Le raccourci Bibliothèque ouvre l’onglet des jeux jouables |
| HLTB for Deck | Le temps pour finir, lu dans son cache |
| Free Loader | Les jeux offerts dans Découvrir |
| Decky Mobile Mic | Le raccourci « Micro du téléphone » sur la page Amis |
| [BC250 Nova](https://github.com/GaetRekt/BC250-Console), le thème | La même apparence dans les pages de Steam |

Sans l’un d’eux, sa partie n’apparaît simplement pas. Sans ConsoleDeck, les notifications passent par Decky et les mises à jour se règlent dans NovaHome.

## Confidentialité et réseau

**Ce qui est enregistré**, sur la console uniquement :

- vos choix d’affichage, la liste des jeux masqués, la liste « À suivre » et le jeu du jour de « Parce que vous avez joué à… » (stockage local de Steam) ;
- la fin de la dernière partie de vos jeux hors Steam et les minutes que Steam n’a pas comptées (dossier de données de Decky) ;
- l’état de quelques jeux (prêt à jouer, raccourci disparu), au même endroit ;
- un cache de Découvrir (6 heures, données publiques du Magasin Steam) et, si ces options sont activées, un cache des nouveautés (6 heures) et la dernière météo lue ;
- la source, le mode et le journal des mises à jour (dossier de réglages de Decky) ;
- si vous activez Matrix, sa session (dossier de réglages de Decky) et ses clés de chiffrement (stockage du navigateur de Steam) ; se déconnecter de Matrix efface les deux.

Les noms, avatars et messages de vos amis restent dans la page qui les affiche : rien n’est écrit, journalisé ni envoyé ailleurs qu’à Steam. NovaHome ne demande ni ne conserve jamais de mot de passe Steam.

**Ce qui sort sur le réseau.** L’essentiel vient de Steam, déjà en mémoire. NovaHome contacte en plus :

| Quand | Où | Pourquoi |
|---|---|---|
| Découvrir (page ou rangée affichée) | `store.steampowered.com`, `api.steampowered.com`, serveurs d’images de Steam | Recherche, nouveautés, jeux à venir, promotions, meilleures ventes, jeux d’un genre, images ; seul le pays de la région est envoyé. Quand une image ne se charge pas, une question sans contenu à son serveur (et à celui des images de Steam) dit si l’image manque ou si le réseau est coupé |
| Jeu de console sans image | `raw.githubusercontent.com` | Jaquettes et captures de libretro, écrans-titres de jeux homebrew |
| Option Météo | `api.open-meteo.com`, `geocoding-api.open-meteo.com` | Température, toutes les 30 minutes au plus ; la ville cherchée par son nom |
| Option Nouveautés | `api.steampowered.com` et les flux ajoutés | Actualités des jeux, toutes les 6 heures au plus |
| Option Bande-annonce | Serveurs de Steam | La vidéo, comme quand Steam la lit |
| Option Matrix | Votre serveur Matrix | Messages et appels |
| Page Discord, seulement une fois ouverte | `discord.com` et les services de Discord, par le navigateur de Steam | Ce que fait le site officiel de Discord |
| Mises à jour | Ce dépôt, ou la source choisie | Vérifier et télécharger une version |

Les requêtes du plugin passent en HTTPS avec certificat vérifié, vers ces hôtes seulement, avec une taille et une durée limitées. Les images des jeux proposés par un autre plugin sont chargées depuis l’adresse HTTPS que ce plugin donne, et les avatars depuis Steam. Aucune requête n’a lieu pendant un jeu, sauf Matrix si vous choisissez de le garder connecté et Discord s’il est resté ouvert.

## Dépannage

| Symptôme | Que faire |
|---|---|
| L’accueil de Steam s’affiche à la place de NovaHome | NovaHome a rencontré une erreur et a rendu la main à Steam ; une notification le signale. Il réessaie au prochain démarrage, ou après l’avoir désactivé puis réactivé dans le menu d’accès rapide. |
| Deux accueils se disputent l’écran | Désactivez l’autre plugin d’accueil. |
| « Repos » n’apparaît pas | Le repos est fourni par ConsoleDeck ; sans lui, la feuille propose Éteindre et Redémarrer. |
| Pas de micro en appel | La page Accueil et amis › Appels le signale ; un casque USB avec micro suffit. |
| Découvrir n’affiche que les jeux connus | La console est hors ligne ; la page l’indique, et se complète seule au retour du réseau. |
| Une nouvelle version ne démarre pas | Le panneau des mises à jour propose de revenir à la version précédente. |
| Comprendre un comportement avec Steam | Accueil et amis › Détails techniques indique le client Steam détecté et ce que NovaHome y a trouvé. |

Les messages du plugin se trouvent dans les journaux de Decky (`~/homebrew/logs/NovaHome/`).

## Construire depuis les sources

Prérequis : Node.js 22 ou plus récent et [pnpm](https://pnpm.io/) 9.

```bash
pnpm install --frozen-lockfile
pnpm run typecheck   # vérification TypeScript stricte
pnpm run build       # produit dist/index.js et dist/matrix.js
```

Pour une installation manuelle, copiez `plugin.json`, `package.json`, `main.py`, `py_modules/`, `dist/` et `LICENSE` dans un dossier `NovaHome/` du répertoire des plugins de Decky (`~/homebrew/plugins/`), puis rechargez Decky.

Organisation des sources :

| Chemin | Contenu |
|---|---|
| `src/` | Interface (TypeScript, React) : accueil, Découvrir, Amis, discussion, réglages |
| `src/matrix/` | Client Matrix, compilé à part et chargé seulement s’il est activé |
| `src/ui/` | Composants communs de la charte console |
| `main.py`, `py_modules/novahome/` | Partie Python exécutée par Decky : météo, nouveautés, Magasin Steam, mises à jour, session Matrix |

## Licence

[MIT](LICENSE). Les composants tiers et leurs licences sont dans [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md). Les noms et marques cités (Steam, Decky, Matrix…) appartiennent à leurs détenteurs respectifs.
