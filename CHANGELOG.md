# Notes de version

**Français** · [English](CHANGELOG.en.md)

Les versions publiées et leurs archives se trouvent dans la page **Releases** du dépôt. Les versions plus anciennes sont regroupées par série.

## 0.56.3

- **SteamGridDB** : l’accueil de la console s’affiche aussi quand SteamGridDB change les jaquettes de l’accueil de Steam (jaquettes carrées ou première image au même format). Avant, il pouvait être remplacé par une page d’erreur. Ces réglages comptent de nouveau dès que l’accueil de la console est désactivé.
- **Thèmes clairs** : avec un thème CSS Loader au fond clair, l’alimentation, les nouveautés, le changement de profil et les questions de confirmation restent lisibles. Leurs couleurs s’assombrissent selon le fond du thème ; avec un fond sombre, rien ne change.
- **Fiche d’un jeu** : son image est là dès l’ouverture, même quand la console est occupée. Elle pouvait manquer un instant.
- **Menu d’accès rapide** : la ligne sous le focus reste lisible avec un thème qui change les couleurs du menu.
- **Promotions** : en texte agrandi, la date de fin s’écrit en abrégé (« jusqu’au 12 janv. ») plutôt que coupée.

## 0.56.2

- **Jeu à plusieurs** : c’est le nouveau nom de « Jeu à deux », car SplitDeck réunit de deux à quatre joueurs sur un écran partagé. Avant d’éteindre ou de mettre en pause, la feuille Alimentation prévient pour tous les joueurs.
- **Raccourcis de l’accueil** : quand il y en a neuf, le dernier reste entier. Les noms longs passent sur deux lignes plutôt que de le pousser hors de l’écran.
- **Raccourci de SplitDeck** : l’accueil le reconnaît sous son nouveau nom comme sous les anciens. Il ne se mélange pas à vos jeux.

## 0.56.1

- **Une direction tenue dans une rangée de Découvrir** : la rangée suit le jeu choisi. Avant, elle restait sur place jusqu’à ce que vous lâchiez la croix, et le jeu choisi sortait de l’écran, son cadre avec lui. Il en va de même d’une rangée à l’autre, ▼ ou ▲ tenu.
- **Derniers jeux joués** : la rangée de l’accueil n’affiche plus un ou deux jeux quand la liste de Steam se vide. Votre bibliothèque la complète, chaque jeu à la date de votre dernière partie, sans ceux qui ne sont plus installés ou dont les fichiers ont disparu. Un jeu lancé pour l’essai d’un plugin n’y remonte plus.
- **Ouverture d’une fiche** : l’image du jeu reste à l’écran, sans l’instant noir qui la précédait.
- **Présentation en anglais** : quand Steam n’a pas de texte français pour un jeu, sa fiche montre le texte anglais avec la mention « En anglais », au lieu d’une place vide.
- **Page du dépôt** : captures refaites, en français et en anglais.

## 0.56.0

- **Nouveaux noms** : l’accueil s’appelle « Accueil de la console » et son écran de repos « Ciel des jeux ». Vos jeux masqués, votre liste « À suivre » et les réglages de l’accueil restent. Seule l’apparence commune aux plugins (palette, taille du texte, animations) change de place : si elle revient aux couleurs d’origine après la mise à jour, choisissez-la de nouveau une fois dans Réglages › Apparence.
- **Rechercher n’attend plus le magasin le plus lent** : la page montre les jeux trouvés, une ligne dit « Recherche encore en cours dans les consoles », et leurs jeux s’ajoutent sans déplacer celui que vous regardez. Un magasin qui n’a pas répondu est redemandé tout seul. Avant, il était abandonné après quelques secondes.
- **Champ de recherche** : il porte le même anneau de focus que les jaquettes, visible depuis le canapé.
- **« Plateforme · Année » sous chaque jaquette**, « Ce soir » compris : l’année ne disparaît plus à côté d’un prix, sauf avec un très grand texte, et un jeu a la même année sur toutes les pages. Un jeu de console dit sa console (« PSP · 2006 ») au lieu de « PC ». Quand la place manque, « Mise à jour » devient un pictogramme et le temps de jeu s’abrège (« 72 h »).
- **À la une** : quand le Catalogue tarde, la page s’ouvre sur des jeux parmi les plus vendus de Steam, plus sur des nouveautés inconnues. Une rangée n’affiche plus qu’un nombre de jeux, celui de son « Tout voir ».
- **▼ d’une rangée à l’autre** : la rangée se pose toujours à sa place. Sur une console très occupée, le défilement pouvait finir une rangée trop loin et y rester jusqu’à l’appui suivant.
- **≡ sur un jeu de la rangée Découvrir de l’accueil** ouvre le menu de ce jeu : l’ajouter à « À suivre » ou le masquer. Masqué, il quitte aussitôt la rangée et le focus va au jeu voisin.
- **Fiche d’un jeu** : une information n’y est plus dite deux fois ; une démo s’appelle « Démo ». « Coopération locale » n’y est plus coupé quand la jaquette arrive après le texte.
- **Réglages** : les notifications des amis et des discussions ont de vrais interrupteurs. Dans la colonne de gauche, le titre reste entier en haut et seules les lignes défilent.
- **Matrix** : les anciens messages ne sont plus annoncés à chaque démarrage, et la notification d’un message chiffré montre son texte. Ceux reçus console éteinte se voient au compteur de non lus. Se déconnecter efface aussi les clés de chiffrement de la console. Un code de connexion par téléphone annulé ne peut plus servir au suivant.
- **Discord avec Steamcord** : le micro n’est interrogé que si Steamcord a ouvert Discord, au lieu de toutes les dix secondes en permanence, jeux compris.
- **Mises à jour** : une version que vous avez quittée avec « Revenir à la version précédente » ne se réinstalle plus toute seule. Une coupure de courant pendant l’installation ne peut plus laisser de fichiers vides.
- **Arrêt du plugin** : à la mise à jour, à la désactivation ou à la désinstallation, NovaHome range tout et s’arrête aussitôt, au lieu d’être parfois coupé de force au bout de cinq secondes.
- **SplitDeck** : son raccourci « Jeu à deux » n’apparaît plus parmi les jeux de l’accueil.

## 0.55.2

- **« Joué il y a… » dit quand vous avez quitté le jeu**, aussi pour les jeux hors Steam : Steam ne garde pour eux que l’heure du lancement. Une longue partie qui venait de finir passait pour « Joué il y a 1 heure ».
- **Temps de jeu entier quand un lanceur arrête Steam** : les jeux PS5 lancés par KytyPS5-Native tournent sans Steam, qui ne comptait alors rien. Au retour, NovaHome lit le début et la fin de la partie dans le journal de la console et ajoute les minutes que Steam n’a pas vues, jamais celles qu’il a comptées. Rien ne tourne pendant le jeu et rien n’est écrit dans Steam. Après une coupure de courant, la partie s’arrête à la dernière trace gardée par la console.
- Ces deux valeurs sont les mêmes partout : l’accueil, « Derniers jeux joués », la fiche d’un jeu, « Ce soir », « Parce que vous avez joué à… », les jeux du jour et le ciel. Une partie lancée pour l’essai d’un plugin ne compte pas.

## 0.55.1

- **« Parce que vous avez joué à… »** cite le même jeu toute la journée. Le jeu pouvait changer d’une ouverture de Découvrir à l’autre, parce que ses jeux proches n’étaient pas encore tous connus. La rangée attend maintenant les listes de ses genres (deux au plus, les mêmes que dans Genres, gardées six heures, jamais demandées pendant un jeu), puis garde son choix jusqu’à minuit, même après un redémarrage de Steam.
- **Fiche d’un jeu suivi, texte agrandi** : « En promotion depuis votre ajout » et « Ajouté au Catalogue » restent à l’écran. Ils y remplacent « Dans votre liste À suivre », que le signet dit déjà.

## 0.55.0

- **Genres** : nouvelle rubrique de Découvrir, entre Jeux PC et Consoles. Douze genres (Action, Aventure, Jeux de rôle, Stratégie, Course, Sport, Plateformes, Tir, Combat, Réflexion, Horreur, Simulation) et deux façons de jouer ensemble (À plusieurs sur le canapé, Coopération en ligne), tous visibles d’un coup. Chaque case ouvre sa page, avec les mêmes boutons Trier, Où et Prix que « Tout voir » : jusqu’à 70 jeux du Magasin Steam, et ceux du Catalogue et des consoles que la page connaît déjà. B revient sur la même case.
- **« Parce que vous avez joué à… »** : la dernière rangée d’« À la une » propose des jeux proches de celui que vous avez le plus joué ces trente derniers jours. Elle est faite de ce que la page connaît déjà et n’apparaît qu’à partir de quatre jeux.
- **À suivre** : ≡ sur un jeu ou sur sa fiche l’ajoute à votre liste ou l’en retire (200 jeux au plus). La liste ouvre « À la une » et ferme « Possédés », et la fiche dit « Dans votre liste À suivre ». Un jeu devenu moins cher par une promotion dit « En promotion depuis votre ajout » ; un jeu arrivé entre-temps dans le Catalogue dit « Ajouté au Catalogue ». La liste reste sur la console : rien n’est envoyé ni écrit dans votre compte Steam.
- **Rechercher** : « course », « jeux de course », « coop » ou « gratuit » placent la page correspondante avant les résultats ; sous le champ vide, des genres suivent les recherches récentes.
- **En promotion** montre la vraie liste de Steam (jusqu’à 48 jeux, à partir de −20 %), au lieu des quelques jeux qui n’étaient pas déjà dans les meilleures ventes.
- **Messages** : « Jeu masqué », « Ajouté à À suivre »… s’écrivent sur la ligne de titre de la rangée et ne recouvrent plus rien.
- **Thème changé pendant que Découvrir est ouvert** : les lignes sous les jaquettes ne sont plus coupées jusqu’à la réouverture. La scène dit la promotion de Steam à côté du Catalogue dès la réouverture de la page.
- **« Hier » et « avant-hier »** suivent le calendrier, et le titre « Découvrir » reste en un mot en 1920 × 1080.

## 0.54.0

- **« Tout voir »** : chaque rangée de Découvrir finit par une case « Tout voir » avec le nombre réel de jeux de sa catégorie (« 135 jeux »). Elle ouvre la catégorie entière, deux rangées par page, LT et RT pour tourner les pages. Trois boutons en haut : **Trier** (Pertinence, Prix, Réduction, Date de sortie, Avis), **Où** (PC, Consoles, Installé ou possédé) et **Prix** (Gratuit, Moins de 10 €, En promotion). Un bouton qui ne changerait rien n’apparaît pas ; un jeu sans prix va à la fin, il ne disparaît jamais. Les choix restent tant que Steam tourne. B revient sur la même case.
- **Rechercher** : un bouton limite les résultats à PC, Consoles ou Jouable maintenant.
- **À la une** s’ouvre sur trois grandes tuiles en largeur : deux jeux du Catalogue, puis un jeu du moment sur Steam. Un jeu sans image large garde sa jaquette entière, sur un fond de sa couleur. En promotion, Gratuits et À venir gardent leur rangée dès trois jeux.
- **La scène d’un jeu sans image large** ne laisse plus une petite capture flotter dans le noir : la capture ou la jaquette prend la hauteur de la scène, sur une teinte sombre tirée d’elle-même jusqu’au bord de l’écran. Une promotion garde sa date de fin à côté du Catalogue (« Steam · jusqu’au 4 janv. »).
- **Options du jeu** : ≡ sur une jaquette ou une fiche ouvre le menu de ce jeu : le masquer, aller à une rangée, ouvrir les Options du magasin. Un jeu masqué quitte aussitôt toutes les rangées et la recherche, et le focus va au jeu voisin.
- **Options du magasin** : la page a un titre et des sections. Lieux montrés (Magasin Steam, Catalogue, Consoles, Boutiques, un interrupteur chacun), Prix et promotions, Montrer les jeux pour adultes, Source préférée, Jeux masqués (Réafficher, Tout réafficher), Accès. Elle s’ouvre aussi depuis les réglages de NovaHome et le menu d’accès rapide.
- **Sous les jaquettes** : un jeu à venir dit son année comme les autres (« PC · 2027 ») et son jour à part (« 23 févr. ») ; un jeu sorti sur plusieurs consoles dit « Consoles · 1998 » quand la place manque ; dans la recherche, un nom de console trop long (« Game Boy Color ») ne fait plus perdre leur année à tous les jeux de la page, et sans thème l’année tient à côté d’un prix.
- **Fiche d’un jeu de console** : l’année et « Solo » ne sont plus dits deux fois. Le même anneau de focus partout : jaquettes, offres et boutons.
- **Défilement** : après ▼, une rangée se pose à sa place exacte même quand la console est occupée.

## 0.53.0

- **Découvrir › À la une** devient une vitrine, dans un ordre fixe et avec des titres courts : Sélection du moment, En promotion, Les plus vendus cette semaine, Gratuits, Nouveautés, À venir, Dans le Catalogue, Consoles. Les jeux gratuits de Steam ont leur propre rangée. La sélection ne propose que ce qu’on peut avoir maintenant : les jeux à venir et les promotions restent entiers dans leurs rangées. Le Catalogue tient en une rangée, et « Consoles » mêle les consoles l’une après l’autre au lieu d’en tirer une au hasard. « sur Steam » est dit en gris après le nombre de jeux, jamais dans le titre.
- **Sous chaque jaquette**, partout (rangées, recherche, rangée de l’accueil), la même ligne grise : la plateforme et l’année (« PC · 2019 », « Super NES · 1993 »). Au bout, à part : le prix ou la promotion, « Gratuit », « ✓ Installé », « Possédé », la date d’un jeu à venir, l’avancement d’une installation, « Catalogue » pour un jeu que le Catalogue installe en premier. Plus jamais de taille sous une jaquette : elle reste dans la scène et la fiche. Toute une rangée garde la même forme de ligne, et le classement de Steam se lit sous toutes les jaquettes de la rangée ou sous aucune.
- **La manette ne perd plus le joueur** : LB et RB changent de rubrique avec le focus sur un jeu (celui laissé dans la rubrique, sinon le premier ; le champ dans Rechercher), plus dans la colonne de gauche. ≡ « Aller à une rangée » marche dans toutes les rubriques de trois rangées ou plus et s’ouvre sur la rangée en cours. Un repère « 3 / 8 » dit où l’on est. LT et RT mènent à la première et à la dernière rangée, dans la même colonne ; dans la recherche, ils tournent la page en gardant la colonne, et après Entrée le premier résultat prend le focus.
- **Fiche d’un jeu** : ≡ ouvre les Options, et B rend la même fiche sur la même case. Découvrir ne se rouvre plus sur Options. Les jeux de la rangée sous une fiche ne proposent plus « Rechercher » ni « Aller à une rangée », qui agissaient sur la page cachée.
- **Une fiche complète** : quand une rangée a demandé un jeu à une source sans recevoir de réponse, la fiche ouverte ensuite redemande aussitôt et se complète à l’arrivée (taille, captures, studio). Les captures arrivées tard apparaissent en fondu, sous le focus. Un fondu sous la barre de Steam évite une ligne coupée en deux quand la fiche défile.
- **Promotion dite en entier** dans la scène, même à côté d’une autre offre : l’ancien prix barré et la date de fin tant que la ligne les tient ; la date part d’abord, puis l’ancien prix passe au-dessus du prix, comme sur Steam. Le prix final ne disparaît jamais.
- **Textes** : la description de Steam garde ses phrases (« au tour par tour. Percez », plus « au tour par tour Percez ») ; les cases des consoles ne répètent plus « Dans Consoles » ; les modes de jeu ne sont plus dits deux fois sur la fiche ; la capture d’un jeu de console a la hauteur de la jaquette, aux pixels nets.

## 0.52.7

- **Accueil et amis › Réglages** : chaque rubrique porte le même titre de page, à la même taille et à la même hauteur, sans icône (l’icône reste dans la colonne de gauche). Appels, Météo, Nouveautés, Matrix, Discord… n’avaient qu’un petit titre au-dessus de leur carte, Apparence et Mises à jour un grand.
- **Découvrir** : un jeu et sa suite vendus ensemble et nommés par leurs numéros (« Super Mario Galaxy 1+2 ») sont le même jeu que le nom complet (« Super Mario Galaxy + Super Mario Galaxy 2 ») : une seule case dans la recherche, au lieu de deux côte à côte.

## 0.52.6

- **Accueil et amis › Réglages** : la colonne de gauche défile comme la page. La ligne qui a le focus reste au-dessus de la légende « Rubriques · A · B », jusqu’à la dernière ; en remontant, la première ligne fait revenir le titre de la page.

## 0.52.5

- **Accueil, page du bas** : l’onglet « Nouveautés » ne se lit plus comme le titre des raccourcis. Il est dessiné comme un bouton, avec un fond, un bord et une flèche qui dit qu’il s’ouvre, aligné sur les raccourcis et séparé d’eux par plus d’espace.
- **Accueil, rangée « Toujours visible »** : la rangée sous les jeux ne coupe plus sa dernière tuile au bord de l’écran. Les tuiles entre les marges sont entières ; la suivante attend, estompée, dans la marge.

## 0.52.4

- **Arrêt du plugin** : NovaHome s’arrête de nouveau en un instant lors d’une mise à jour, d’un redémarrage de Decky ou de l’extinction de la console. La 0.52.3 attendait que Decky l’arrête de force, cinq secondes plus tard, au risque de ne pas rendre le micro de la console ni enregistrer les dernières données de Découvrir. Les données de Découvrir et le micro passent désormais en premier.

## 0.52.3

- **Accueil** : le raccourci que SplitDeck crée pour ses séances n’apparaît plus comme un jeu dans « Derniers jeux joués », même quand SplitDeck se charge après NovaHome ou que les pages des plugins ne sont pas dans la rangée des applications. Une séance SplitDeck en cours reste dans la rangée, pour la reprendre.
- **Fluidité** : quitter la page Discord et la fin d’un appel ne bloquent plus les autres actions de NovaHome pendant qu’ils attendent le système.

## 0.52.2

- **Accueil** : la pastille « Prêt à jouer » n’est plus coupée en « Prêt à jou… » sur une petite jaquette, qui dit « Prêt » ; la jaquette ouverte dit « Prêt à jouer ».
- **Mises à jour** (menu rapide) : « À jour » n’est plus dit deux fois après une vérification ; la version reste dessous.
- **Anglais** : « For purchase » pour un jeu vendu sur le Magasin Steam, orthographe américaine (« color », « gray ») et phrase plus claire sous l’aperçu d’une couleur.

## 0.52.1

- **Découvrir** : un jeu de console qui ne donne aucune date rejoint le seul jeu du même nom et de la même édition que les autres consoles datent. Super Mario Galaxy n’a plus qu’une case dans la recherche : celle du Catalogue, avec sa jaquette, et sa fiche propose la Wii, la Wii U et la Switch. Un nom porté par deux jeux différents, ou une version qui a sa propre date, reste à part.
- **Anglais** : plusieurs textes reformulés en anglais naturel : aide des boutons, avis « Masqué de l’accueil », réglages de l’accueil, Repos, dernière connexion d’un ami, Nouveautés, carte Discord, attente des magasins pendant un jeu, rang des ventes, bouton « Avancé » des mises à jour.

## 0.52.0

- **Ciel des jeux** : sous le Ciel, l’accueil ne relit plus rien pour lui-même (jeux non installés, installations, amis, succès, horloge) et ne se redessine plus ; tout est relu d’un coup au réveil. Un appel ou une invitation réveillent toujours le Ciel.
- **L’heure juste** : l’heure de l’accueil change à la minute, même quand l’accueil est affiché par-dessus un jeu en cours. Le changement de minute ne redessine plus que l’horloge.
- **Matrix** : les synchronisations, présences et accusés de lecture ne redessinent plus l’accueil ; seule la pastille d’un appel suit. La page Amis regroupe les événements Matrix comme ceux de Steam.
- **Découvrir** : les genres et la note des jeux parcourus sont demandés à Steam ensemble ; la tuile choisie n’attend plus les autres.
- **Mises à jour** (menu rapide) : « Vérifier maintenant » garde le focus pendant la vérification ; un second appui est ignoré tant qu’elle tourne. Les certificats ne sont plus relus à chaque requête.

## 0.51.0

- **Ciel des jeux** : après un long repos, une touche rend le focus et l’illustration au jeu que vous aviez laissé, même quand le Ciel est resté affiché bien plus longtemps que le délai choisi.
- **Notifications Matrix** : A sur une notification ouvre sa conversation, même si la page de discussion n’a pas encore été ouverte depuis le démarrage.
- **Découvrir › À la une** : quand Steam ne répond qu’à moitié, les étagères Meilleures ventes et Promotions déjà affichées restent, et la page redemande la suite un peu plus tard au lieu de garder six heures une page incomplète.
- **Fiches** : une fiche dont Steam n’a pas donné les contenus additionnels ou les genres est redemandée une minute plus tard au lieu de six heures.
- **Page basse de l’accueil** : la ligne du jeu en focus suit son état (« Reprendre » dès qu’il est lancé, « Non installé » dès qu’il est désinstallé).
- **Jeux du Catalogue de GameDeck** : au-delà de 64 jeux, un jeu non installé n’est plus présenté comme installé.
- **Plus léger** : la teinte du jeu n’est plus calculée quand « Couleurs du jeu » est éteint ; le dock ne cherche plus les extensions toutes les 2 s à chaque retour sur l’accueil ; les derniers renseignements de Découvrir sont enregistrés quand l’extension s’arrête.

## 0.50.0

- **Prêt à jouer** : un jeu qui vient de finir de s’installer, depuis Steam ou depuis GameDeck s’il est là, arrive en tête de la rangée de l’accueil avec la pastille « Prêt à jouer », jusqu’à son premier lancement ou sa désinstallation. La pastille reste après un redémarrage de Steam. Une mise à jour ne compte pas. Le réglage se coupe dans le panneau (Jeux › Prêt à jouer) ; il est activé par défaut.

## 0.49.1

- **« Possédé » seulement pour un jeu de votre bibliothèque** : une démo, un outil ou une page du magasin déjà vue ne cachent plus le prix ni la promotion du jeu.
- **Discord sans Steamcord** : pendant que le site de Discord est affiché, le mini-lecteur de MediaDeck s’efface (le son continue) et revient quand vous quittez la page ou qu’une fenêtre de Steam passe par-dessus.

## 0.49.0

- **Discord avec le micro** : si l’extension Steamcord est installée, tous les boutons « Discord » de l’accueil l’ouvrent à la place du site. Vous entendez les autres et ils vous entendent, pendant un jeu aussi.
- **L’appel en cours se voit partout** : une pastille sur l’accueil, un rappel sur les autres pages et une carte dans le menu rapide › Accueil, avec le micro à couper ou à rétablir. Un micro coupé d’ici est rendu à la fin de l’appel.
- Sans Steamcord, le bouton ouvre toujours le site officiel de Discord.

## 0.48.0

- **Discord sur la console** : le bouton « Discord » de la page Amis ouvre le site officiel de Discord dans une page de l’accueil, tenue à la manette : croix pour parcourir, LB et RB d’une section à l’autre, A ouvre, X recherche, Y écrit, le stick droit fait défiler, B ferme puis revient. La première fois, scannez le code avec le téléphone.
- **L’appel continue pendant un jeu** : Discord reste ouvert quand on quitte sa page. Le menu d’accès rapide › Accueil permet de l’ouvrir, de couper le micro de la console et de le fermer. Limite actuelle : le navigateur de Steam refuse le micro aux sites ; vous entendez les autres, mais ils ne vous entendent pas.
- **Rechercher** : les grands jeux de console ont leur vraie jaquette même quand le Catalogue n’a qu’une image large ; sous les jaquettes d’une même série, on lit ce qui distingue chaque jeu (« Link’s Awakening », « Ocarina of Time 3D ») ; « resident evil 1 » montre Resident Evil en premier.
- **Un seul nom par console** : « NES » sous les jaquettes, sur les fiches et sur l’accueil.
- **Fiches** : la console d’origine n’est dite que si elle est sûre ; une fiche sans image montre sa série, extensions comprises.
- **Ce soir** et l’accueil : un logo sombre est éclairci, ses couleurs gardées. Counter-Strike 2 dit 2023.
- **Page Amis** : les boutons du haut montrent de nouveau leur forme et leur focus.

## 0.47.0

- **Rechercher trouve les jeux connus** : « mario », « zelda » ou « pokemon » montrent d’abord les grands jeux de la série, où que le mot soit dans leur nom. Un jeu n’a qu’une jaquette par recherche, et ce que personne n’a reconnu attend sous « Voir aussi N fichiers ».
- **Gratuit sur Steam, c’est « Obtenir »** : X et la fiche proposent d’abord Steam, sauf si vous préférez le Catalogue. Sous une jaquette que le Catalogue installe, on lit la remise de Steam, sinon la taille, jamais le plein prix seul.
- **Un jeu en cours de téléchargement ou de mise à jour le dit partout** ; « Jouer » reste en second quand il se lance encore.
- **Découvrir est dans le menu Steam**, avec la Bibliothèque et le Catalogue ; un réglage le retire.
- **L’accueil** : une image trop blanche s’assombrit, le X n’apparaît que sur un jeu, chaque raccourci dit à quoi il sert, et la vidéo à reprendre donne son titre quand on la choisit.
- **Temps pour finir** : « 6 h jouées, environ 12 h pour finir ».
- **Fiche d’un jeu de console** : elle montre une capture du jeu, et « À propos du jeu » n’apparaît que s’il apprend quelque chose de plus.
- **Options** de Découvrir : la dernière ligne n’est plus cachée par la légende du bas.

## 0.46.2

- **Une seule réponse par jeu** : la jaquette, la scène, X et la fiche proposent la même façon d’avoir un jeu, dans le même ordre que le Catalogue. Un jeu que vous avez déjà propose d’abord votre version, jamais d’en installer une autre ni de l’acheter.
- **Les promotions se voient toujours** : la remise et le prix de Steam sont sous la jaquette et dans la scène, même quand le Catalogue passe en premier.
- **Rechercher trouve le jeu voulu d’abord** : « zelda », « mario » ou « god of war » montrent les jeux connus de la série en tête ; les versions modifiées, les démos et les jeux sans image passent derrière, et les contenus additionnels d’autres jeux n’y sont plus. Un jeu ressorti sur plusieurs consoles n’a qu’une jaquette.
- **Consoles** : la scène montre une capture du jeu.
- **Des fiches plus complètes** : la description longue dans « À propos du jeu », jamais le même texte deux fois ; les captures des jeux récents de Steam ; une fiche sans image montre la carte du jeu et les autres jeux de sa série, son nom entier.
- **Un logo trop sombre laisse sa place au nom** (Counter-Strike 2, Portal), dans Découvrir et sur l’accueil.
- **L’accueil d’un jeu de console** montre sa grande image et son logo quand ils existent, comme « Ce soir ».
- **Découvrir reste bien calé** en arrivant du Catalogue, et « Rechercher » sans mot dit quoi y chercher.

## 0.46.1

- **L’accueil s’ouvre toujours sur les jeux** : en revenant de Découvrir, du Catalogue, des Consoles, de la bibliothèque ou d’un autre raccourci par B, vous retrouvez le dernier jeu, jamais le bas de la page. La fiche d’un jeu ouverte depuis la rangée Découvrir ramène, elle, sur sa jaquette.
- **Plus de trou noir sous les jeux** : quand la page descend, quel que soit le bouton, la rangée est là.
- **Découvrir s’ouvre bien calé** : l’étagère du jeu que vous aviez laissé est entière dès l’ouverture, et le titre de la suivante ne passe plus sous les boutons.
- **Rechercher une série** : ses jeux PC viennent d’abord, ceux sans image à la fin.
- **Accès rapide › Accueil › Commandes** décrit les commandes de l’accueil actuel.

## 0.46.0

- **Découvrir, un vrai magasin** : dès l’ouverture d’une rubrique, sans rien presser, la première étagère est entière, jaquettes et titres compris, et le titre de la suivante se voit dessous. ▼ amène l’étagère suivante exactement à la même place. Le premier jeu a le focus à l’ouverture : ses boutons répondent tout de suite.
- **Ce qui décide, sous chaque jaquette** : le prix et la remise, la taille quand le catalogue la donne, « Installé », « Possédé », « Gratuit », la date de sortie ou la console. Plus rien n’est posé sur les images.
- **La scène du haut** : l’image va jusqu’au bord de l’écran, nette ; à côté, la description, le prix, l’ancien prix, la fin de la promotion et un vrai bouton (« Installer », « Jouer », « Voir sur Steam »).
- **Les mêmes boutons partout** : A ouvre la fiche du jeu, X fait ce que dit le bouton, Y ouvre la recherche (« Marquer terminé » dans « Ce soir »), ≡ les options du magasin. « A = Jouer », si vous l’avez choisi, vaut aussi dans Découvrir. Dans « Consoles », ≡ mène à une console en deux pressions.
- **Des fiches complètes dès le premier écran** : les façons d’avoir le jeu, avec leur prix ou leur taille, les avis, quatre captures, puis « À propos du jeu ». La source conseillée est la même sur la tuile et sur la fiche. Un jeu de console sans capture montre d’autres jeux de la même console.
- **Rechercher** : deux rangées entières par page ; ▼ et ▲ tournent la page aux bords, LT et RT de partout.
- **Un accueil plus calme** : au repos, le jeu choisi et vos derniers jeux, rien d’autre. ▼ fait glisser la page vers « Découvrir » (ou votre collection), entière, puis « Nouveautés » et les raccourcis ; ▲, B ou LB ramènent au jeu quitté. Pour garder la rangée toujours visible : menu d’accès rapide › Accueil › Jeux › « Affichage de la rangée ». « Aucune » et une collection choisie sont gardées.
- **Le haut de l’accueil** : la température rejoint la date, « Reprendre la vidéo » tient en une ligne avec le temps restant.
- **La rangée de l’accueil** ne propose plus un jeu que vous possédez déjà dans une autre boutique, et ses tuiles ne changent plus de place pendant que vous la parcourez.
- **Les tailles** se comptent partout comme Steam les compte.
- **Hors ligne** : une phrase, « Réessayer » et « Voir la bibliothèque ».

## 0.45.2

- **Toutes les étagères arrivent** : quand quelque chose animait l’écran sans arrêt, Découvrir ne montrait que ses trois premières étagères, et la flèche du bas s’arrêtait là. Les suivantes arrivent maintenant toujours, l’une après l’autre, en quelques secondes au plus, et celle du dessous est prête quand vous descendez.
- **Après une partie** : une page de Découvrir restée ouverte se complète dès que la partie se termine. Rien ne se charge pendant que vous jouez.
- **LB et RB** : une rubrique ouverte n’est plus dessinée deux fois de suite.
- **Un jeu, une seule tuile** : une édition « Game of the Year » n’en fait plus qu’une, qu’une boutique l’écrive « GOTY » ou « Game of the Year Edition » (Tomb Raider, possédé sur Epic et vendu sur Steam) ; et dans « Jeux PC », un jeu des meilleures ventes ne revient plus dans une autre étagère.

## 0.45.1

- **Un jeu, une seule tuile** : un jeu connu de plusieurs sources n’apparaît plus qu’une fois dans Découvrir, même quand chacune le désigne à sa façon (« Metro 2033 Redux » chez Epic, dans le Catalogue et sur Steam ; « NINJA GAIDEN Σ » et « Ninja Gaiden Sigma »). Un ancien jeu et son remake restent toujours deux jeux ; sans certitude, les deux tuiles restent.
- **La bonne année** : l’année à côté d’un nom est celle de la première sortie, jamais celle de la mise en vente (« Resident Evil 2 (1998) », et non « (2026) »). La fiche dit les deux : « Sortie : 1998 », puis « Sur Steam : Depuis le 2 avril 2026 ».
- **Le même nom partout** : un jeu vendu sur Steam porte le nom que Steam lui donne, quels que soient les mots cherchés et l’étagère d’où il vient.
- **Les versions console** : la fiche d’un jeu PC retrouve ses versions console même quand elles portent un autre nom (« Hitman 3 » pour « HITMAN World of Assassination ») ou sont sorties des années plus tard.
- **Déjà à vous** : un jeu en vente que vous possédez dans une autre boutique porte « Possédé », et sa fiche dit où.
- **Des étagères plus nettes** : les jeux les plus vendus de la semaine sont numérotés sans trou et ne reviennent plus ailleurs dans « À la une », les contenus additionnels restent sur leur étagère, et chaque genre n’a qu’un nom (« RPG », « Course », « Plateformes »).
- **Corrections** : un logo qui arrive en retard remplace le titre sans attendre le focus suivant ; un jeu dont la première image manque retrouve sa jaquette et sa place dès qu’une autre source en donne une ; les recherches récentes survivent à une mise à jour du plugin.

## 0.45.0

- **De retour d’une partie** : le focus revient sur le jeu que vous venez de quitter, et une ligne résume la session à partir de cinq minutes : « Partie de 1 h 12 · 2 nouveaux succès ». Une invitation à jouer reste prioritaire.
- **« 6 h sur ≈ 12 h »** : quand la console connaît la durée d’un jeu (HowLongToBeat, gardée par *HLTB for Deck*), l’accueil et Découvrir disent où vous en êtes. « Temps pour finir » est maintenant activé ; il se coupe dans le panneau. Aucun serveur n’est contacté.
- **« Ce soir » plus utile** : « Une soirée suffit » compte ce qui reste à jouer, une étagère réunit les jeux « À finir en une soirée », « Au hasard » tire un jeu installé, et X marque un jeu terminé (il rejoint « Terminés », où X annule).
- **Les listes de Steam** : « Meilleures ventes de la semaine » montre le rang de chaque jeu, « Bientôt sur Steam » la date de sortie quand elle est connue.
- **RB et LB sur l’accueil** : RB mène aux raccourcis du bas, LB ramène au jeu quitté.
- **Vos goûts** : la taille des jaquettes se choisit (Normale ou Grande), la densité d’Apparence s’applique à l’accueil, et le panneau est rangé en cinq groupes : Général, Jeux, Découvrir, Informations et fond, Boutons et raccourcis.
- **Un magasin plus clair** : deux jeux du même nom se distinguent (« Resident Evil 2 (1998) » et « (2019) »), la scène ne nomme qu’un éditeur, et un logo sombre d’une seule couleur est dessiné en clair au lieu de disparaître.
- **Un retour à l’accueil plus rapide** : l’apparence n’est plus relue au moment où l’accueil s’affiche, mais juste après.
- **Corrections** : la flèche droite depuis le menu de Découvrir ne tombe plus au milieu de la page ; le contour de la première jaquette n’est plus coupé à gauche.

## 0.44.0

- **Découvrir ne se vide plus** : une étagère garde ses jeux, et le focus reste en place, pendant qu’une source est relue. Une source en retard, en échec ou muette n’efface plus rien ; elle est redemandée toute seule un peu plus tard.
- **Le retour du réseau** : après une coupure, les étagères, les prix, les avis et les images reviennent seuls : les premières relances ont lieu après 15 secondes, une minute puis cinq minutes, au lieu d’une demi-heure. « Réessayer » et « Interroger les sources à nouveau » n’attendent plus. Un jeu dont l’image n’a pas pu se charger pendant la coupure n’est plus écarté jusqu’au redémarrage.
- **Des états à jour** : un jeu du catalogue en cours d’installation porte son avancement sur sa tuile (« 40 % »), au lieu de « Possédé ». Un jeu installé ou retiré change d’état sans attendre, et la fiche d’un jeu suit ses sources.
- **Découvrir ouvert pendant une partie** : la page dit « Les magasins se chargent après la partie », au lieu de « Hors ligne », puis se remplit quand la partie se termine.
- **Un accueil plus léger** : au retour sur l’accueil, les derniers jeux s’affichent d’abord et le reste suit à l’image d’après. Se déplacer entre les jeux ne relit plus les réglages et ne récrit plus la date ni l’heure.
- **Corrections** : un titre très court (« N++ ») ne bloque plus la recherche des prix et des avis des jeux possédés ; l’état « console utilisée » d’un appel s’arrête toujours avec NovaHome ; le cache du magasin ne peut plus être abîmé par deux écritures simultanées ; l’action annoncée pour A suit la source préférée dès qu’elle change.

## 0.43.0

- **Un jeu, une tuile** : quand une source garde un ancien numéro Steam d’un jeu que Steam vend aujourd’hui sous un autre (Call of Duty: Black Ops 6), Découvrir ne montre plus deux tuiles qui se contredisent. Les deux se réunissent par le titre et l’année, sous le numéro en vente. Jamais pour deux jeux d’années différentes, ni pour deux numéros que Steam vend tous les deux.
- **Les mêmes sections que le Catalogue** : la fiche d’un jeu Steam montre aussi « Amis qui possèdent ce jeu », avec les mêmes mots que la fiche du Catalogue (qui le possède, qui y joue en ce moment).
- **Les modes des jeux hors Steam** : les modes d’IGDB passent par une seule table, commune avec le Catalogue (« Solo · Coopération » pour Super Mario Galaxy, des deux côtés). « Multijoueur » n’est dit que quand rien de plus précis n’est connu.
- **Des textes plus propres** : chaque société n’est nommée qu’une fois, quel que soit son pays (« IO Interactive », plus « IO Interactive, IO Interactive A/S »). Un texte anglais tout en capitales revient entièrement à la casse de la phrase. Les noms de lieux gardent leur majuscule (« Une épopée de Rome à Paris »). Une phrase française en casse de titre est corrigée jusqu’au bout (« … est de retour avec des tables inédites ! »).
- **Plus de numéro brut** : une version n’est affichée que si elle se lit comme une version (« Version 1.0.12 »), jamais un numéro de build (« Version 85615 »).
- **Plus fluide entre les rubriques** : LB et RB ne montent plus que les étagères visibles et la suivante ; les autres arrivent quand la page est au repos.

## 0.42.0

- **Un seul module pour les textes et les faits du magasin** : NovaHome et le Catalogue de GameDeck partagent le même fichier, mot pour mot. Un jeu dit donc partout la même description, les mêmes avis (« Très positif », le libellé de Steam quand il le donne), les mêmes genres, la même date (« 24 février 2022 »), les mêmes modes, la même manette et les mêmes langues, avec les sous-titres (« Français : interface, sous-titres »).
- **Des descriptions propres** : les phrases en capitales sont retirées où qu’elles soient, pas seulement en tête ; un texte mal écrit ou qui annonce une plateforme (« … arrive sur Mac ! ») n’est jamais repris, mais RPG Maker MV garde sa vraie description ; les noms et sigles en capitales restent (SNK, SEGA, AAA, FINAL FANTASY VII) ; les guillemets suivent la langue (« » en français, “ ” en anglais) et le français a ses espaces (« F.E.A.R. : une expérience »), sans rien réécrire dans un titre.
- **Une seule fiche, quelle que soit la porte** : Elden Ring ouvert depuis « À la une » dit les mêmes versions, la même taille et la même version PS5 que depuis « Rechercher ». À l’ouverture, chaque source est interrogée une fois sur le titre du jeu (jamais pendant une partie).
- **Plus fluide entre les rubriques** : chaque rubrique est calculée une seule fois par changement de ses données, les voisines au repos, et les étagères hors de l’écran ne sont plus recalculées par le navigateur.
- **Finitions** : une tuile n’est plus une carte de texte quand une image du jeu existe (Black Ops 4, Black Ops 6 : l’image large, entière sur son flou) ; la pastille « Bibliothèque » ne déborde plus de sa tuile en bout de rangée ; un logo sombre (Resident Evil 4 de 2005) reçoit un halo discret ; la scène et la fiche disent la même ligne de qualités.

## 0.41.0

- **Les mêmes faits, quelle que soit la porte** : un jeu dit la même chose dans Découvrir et dans le Catalogue de GameDeck, selon une règle commune. « Presse » donne la note Metacritic du Magasin Steam quand il en a une, sinon la note des critiques d’IGDB, jamais les deux. « Avis des joueurs » reprend le libellé de Steam (« Très positif », « Plutôt positif », « Mitigé »). Les genres sont ceux du Magasin Steam, dans la langue de Steam (« Action, RPG »), et non plus les étiquettes des joueurs. Chaque société n’est nommée qu’une fois, sans sa forme juridique (« Développement : FromSoftware », « Édition : Bandai Namco Entertainment », ou « Développement et édition : Capcom »). La date est celle de Steam, et la description est sa description courte.
- **Les capitales de Steam bien traitées** : un slogan en capitales en tête de description n’est plus repris (« LE RPG D’ACTION FANTASTIQUE ACCLAMÉ PAR LA CRITIQUE. »). Une suite de mots en capitales au milieu d’une phrase française revient à la casse de la phrase, par mots entiers, lettres accentuées comprises (plus de « acclamÉ »). Les sigles restent en capitales (RPG, FPS, VR, 4K, VII), et un nom en capitales (« FINAL FANTASY VII », « GEMS OF WAR ») est gardé. Dans le doute, rien ne change. La règle a été vérifiée sur plus de 150 vraies descriptions de Steam, en français et en anglais.
- **Le logo du jeu** : quand Steam n’en nomme pas, Découvrir prend le logo de sa page (Elden Ring, Black Ops II, Undertale l’ont retrouvé). Un logo compact, comme celui de Resident Evil 4 (2005), est dimensionné selon sa surface et n’est plus minuscule.
- **Plus fluide entre les rubriques** : chaque rubrique est calculée une seule fois, puis gardée. Les rubriques voisines se préparent quand la page est au repos. Avec le thème, le travail d’un appui sur LB ou RB entre Jeux PC, Consoles et Possédés passe de 45 à 27 ms au plus, sans longue tâche, et les images lentes sont quatre fois moins nombreuses.
- **Une scène nette** : une capture trop petite pour la largeur de la scène laisse la place à la jaquette, nette, comme pour un jeu de console (Super Mario Galaxy n’est plus flou). Sur l’accueil, une jaquette seule se tient au milieu de sa tuile, sur sa teinte, au lieu de laisser une moitié vide.
- **Finitions** : la scène ne propose « Aussi : » que les sources listées sur la fiche (Metro 2033, installé, ne propose plus le Catalogue). Le titre d’une ROM perd ses marques de rangement (« ZZZ_UNK_ »). La ligne des qualités de la fiche tient sur une ligne.

## 0.40.0

- **Une seule provenance, et seulement la vraie** : un jeu installé par Steam se dit « Installé par Steam » (Metro 2033 se disait « Raccourci de la bibliothèque ») ; une origine inconnue ne dit plus rien, au lieu d’un lieu inventé. Un jeu que le Catalogue a repris de la bibliothèque se range à « Bibliothèque », jamais « Catalogue · … · Dans la bibliothèque ». La ligne « Magasin Steam · Installé » qui redisait le bouton « Jouer » disparaît, comme le nombre de versions d’un jeu déjà installé.
- **Un portage et le jeu de la console ne font qu’une tuile** : Super Mario Galaxy (Wii) n’apparaît plus deux fois côte à côte. La tuile réunit le portage PC du Catalogue et le jeu de Consoles ; sa fiche propose les deux, regroupés sous « Portage PC » et « Avec un émulateur », et dit « Portage PC de la version Wii ». Seulement quand les deux ont le même identifiant IGDB, la même édition et des années proches : jamais par le seul titre.
- **La typographie de Steam remise au propre** : apostrophes et guillemets typographiques (« Munitions de pistolet » au lieu de guillemets droits), un paragraphe qui commence par une majuscule, le nom du jeu avec ses capitales, et en français la casse de titre anglaise ramenée à celle de la phrase quand c’est sûr (« … est de retour ! », « plus de balles ! »).
- **Des faits justes** : un titre qui porte son année (« Resident Evil 4 (2005) ») est daté de cette année, jamais d’une autre édition ; une fourchette de tailles trop large (« de 2,4 à 75 Go ») n’est plus affichée.
- **Plus fluide en fermant une fiche** : B revient à Découvrir sans la longue tâche de 70 à 100 ms qu’on voyait avec le thème (les titres se mesurent tous ensemble après la mise en page, au lieu de forcer une mise en page chacun).
- **Finitions de la fiche et de Découvrir** : le titre d’une section reste visible quand on remonte sur sa première ligne ; un petit logo grandit jusqu’à sa place (celui de Teeworlds était minuscule) ; plus de fin arc clair au coin de la scène ; l’anneau du focus ne touche plus la pastille ni le titre sous la tuile ; une jaquette seule se tient au milieu de la place libre de la scène.
- **L’accueil suit Découvrir** : sur la rangée « Découvrir », la grande image et le titre au-dessus des rangées deviennent ceux du jeu en focus, avec son lieu et son état. Une jaquette se pose nette, de toute sa hauteur, sur une teinte unie de son bord, au lieu de flotter au milieu d’une copie floue d’elle-même.
- Le volume d’un appel se règle avec le curseur du kit, sur sa propre ligne sous les boutons de l’appel. En anglais : « 5 hours played », « Hide from Home ».

## 0.39.0

- **Un accueil plus lisible à trois mètres** : la rangée « Découvrir » prend la taille d’une vraie rangée (196 × 92 sur l’écran de la console, contre 132 × 62) et la bande de jaquettes remonte d’autant ; « Nouveautés » laisse de l’air au-dessus de la légende de Steam. Le nom du bouton en focus (« Rechercher ») s’écrit sur une pastille de l’encre, lisible sur n’importe quelle image.
- **Une jaquette mise en scène pour les jeux de console** : derrière l’accueil, un jeu de console montre sa jaquette nette, posée à droite sur la teinte de sa couleur, au lieu d’une grande image agrandie et floue (le bloc noir en haut à droite de l’écran venait du fond noir de cette image).
- **Un jeu lancé pendant un essai n’est jamais mis en avant** : quand un plugin de la console est en essai (sa marque d’essai posée), le jeu lancé garde sa place d’avant dans « Derniers jeux joués » et ne prend ni la tête de la rangée ni le grand visuel de l’accueil.
- **La scène de Découvrir occupe toute la largeur** : l’image du jeu s’étend sous un voile d’encre, plein sous les mots ; le texte reste toujours lisible et il n’y a plus de tiers vide entre les mots et l’image. Les titres d’une étagère qui passe sous la scène ne dépassent plus sous elle.
- **La fiche d’un jeu est celle du kit partagé** (fiche et ligne d’offre communes au Catalogue) : LB et RB n’y font rien, B la ferme et rend la tuile, Y ouvre la « Page du Magasin Steam ». La description se lit dans la taille du texte courant. Les mots suivent la charte : « Fiche du jeu » dans Découvrir, « Page du jeu » pour la bibliothèque.
- **Les jeux de console ont une fiche plus complète** : sans version PC, la fiche reprend la description, les genres, le studio, l’éditeur et les captures du même jeu sur une autre console (même identifiant IGDB), dans la langue de Steam seulement, jamais sa date, sa note ni son prix.
- **Un message Matrix ne sonne plus comme un appel** : il prend le son court d’une notification, ou aucun quand Steam n’en joue pas pour les messages. Une invitation à jouer retient le « Ciel des jeux » 15 minutes au plus, comme ConsoleDeck pour l’écran de veille de Steam ; avant, toute la nuit si personne ne répondait.
- **Un seul dessin de bouton et un seul focus de ligne** : les boutons des pages Amis, Discussions et Réglages sont ceux du kit ; une ligne de réglage prend l’aplat de couleur au focus ; le volume se règle avec le curseur du kit. Les pastilles « Reprendre » et d’appel ne reprennent plus le focus quand elles reviennent.
- **Kit partagé 4.1.0** : pastilles à 16 px, Apparence sans jargon (couleurs nommées, « Fond »), logo aux couleurs d’Escales.

## 0.38.1

- **Une invitation à jouer n’est plus jamais cachée par le « Ciel des jeux »** : tant qu’une invitation de DeckLink attend, l’écran de repos de l’accueil ne vient pas, même si elle est arrivée pendant le Repos de ConsoleDeck ; s’il est déjà là quand elle arrive, il se retire. Avant, une invitation trouvée à l’ouverture de l’accueil laissait venir le ciel trois minutes plus tard.
- **Le focus va sur l’invitation** : quand l’accueil s’ouvre avec une invitation en attente (à la fin du Repos, après un jeu), il commence sur la pastille « Salons · Une invitation à jouer », et non plus sur « Rechercher » ou sur le premier jeu ; de même quand une invitation arrive sous le ciel ou alors que personne ne navigue. Jamais pendant un déplacement à la manette, et une seule fois par invitation.

## 0.38.0

- **« À propos du jeu » ne montre plus jamais de code** : la description de Steam arrivait parfois avec ses balises d’image et de vidéo (Baldur’s Gate 3, DEMON’S TILT). La fiche donne maintenant l’introduction du jeu, paragraphe par paragraphe, sans balise, sans lien et sans liste ; un titre de section n’est plus collé à la phrase qui suit (« Histoire Dans Prey… »).
- **Les jeux de console ont une vraie fiche** : avec Consoles à jour, la fiche dit l’année, le nombre de joueurs, les modes de jeu et le nombre de versions, et chaque ligne de console dit ses versions. Un jeu installé par Consoles se lance par « Jouer ». Quand la version PC du même jeu est connue, la fiche reprend sa description, ses genres, sa date, son studio et ses captures, jamais son prix. Un jeu qui n’a qu’une jaquette a une scène plus basse, la jaquette à gauche des mots, sans bande vide ; une capture sert d’image quand il n’y a pas de grande image.
- **Le choix de la source est clair** : sur une tuile, A ouvre la fiche (« Choisir la source ») dès que le Magasin Steam peut être une deuxième source, au lieu d’installer directement. La scène dit « Aussi : Consoles » quand la version console est réunie dans la tuile PC. Le bouton principal est celui de la console et s’efface quand le focus est sur une autre ligne : un seul aplat à l’écran. Revenir sur lui remonte la fiche en haut ; ▲ sur lui ne sort plus vers la recherche de Steam.
- **Une seule forme pour les contenus additionnels** : leur nom sans celui du jeu (« Une autre voie »), la promotion et le prix à droite, les bandes originales et les outils à la fin. Un seul chiffre en couleur d’accent par écran : celui de la scène.
- Un jeu déjà sur la console (installé par n’importe quel chemin) ne propose plus de l’installer une seconde fois. Le numéro Steam trouvé par le titre d’un jeu Epic, GOG ou Amazon n’est gardé que si les années concordent.
- **Élégance** : les mots de la scène sont centrés dans sa hauteur et la place du logo est réservée (le titre qu’il remplace ne fait plus sauter les lignes) ; quatre lignes au plus sous le titre ; « Ce soir » ne dit plus deux fois le temps de jeu ; un même état s’écrit de la même façon sur la page et sur la fiche (« Catalogue · Disponible ») ; les jaquettes 3:4 remplissent leur tuile ; une carte sans image montre le nom du jeu et ne passe plus devant des jaquettes ; le titre d’une tuile tient en deux lignes ; le titre d’une étagère n’est plus voilé sous la scène ; l’anneau des blocs de texte ne touche plus les lettres ; les captures de la fiche ne grossissent plus au focus.
- **Rechercher** met les titres exacts d’abord, toutes sources confondues. **Options** marque la source préférée d’une coche et s’ouvre sur elle.
- **Fluidité** : les étagères se dessinent deux par deux, une paire par image, après LB/RB et au retour d’une fiche ; l’image de la scène des tuiles voisines est demandée d’avance quand la console est au repos.
- **Apparence** (kit partagé 4.0.1) : sur une ligne de teinte, ◀ ▶ et Y (l’intensité) ne font qu’un aperçu ; A enregistre, B rend la teinte d’avant — plus rien ne change toute la console sans le vouloir. Les cartes des palettes sont dessinées de la même façon dans toutes les applications. La page de connexion Matrix ouverte sur le téléphone prend l’encre de la console.

## 0.37.0

- **Découvrir dit ce que chaque source sait d’un jeu** : la scène d’un jeu du catalogue ou de console donne maintenant ses genres, sa date, son studio et la note de la presse, lus dans sa source, une fois par étagère. Un jeu de vos autres boutiques (Epic, GOG, Amazon) prend les faits du Magasin Steam quand le même titre exact y existe ; son numéro n’est gardé qu’en mémoire, le temps de la séance. Les genres que donne le catalogue en français sont reconnus.
- **Le texte se pose sur l’encre** : dans la scène et sur la fiche, l’image commence après la colonne de texte et n’est jamais sous les mots ; le texte s’aligne sur les titres des étagères et des sections. Une jaquette sans grande image se tient sur une teinte unie tirée de son bord, et non plus sur un flou d’elle-même. Un logo trop sombre pour l’encre laisse la place au titre. La scène de la fiche passe à 320 px, pour que le choix de la source soit visible sans défiler, et la fiche apparaît en fondu court.
- **Fiche** : la ligne du catalogue d’un jeu est celle du jeu lui-même, jamais celle d’une mise à jour qui porte son numéro Steam (Cyberpunk 2077). Les captures ne dépassent plus la largeur de la page.
- **À la manette** : ▲ en haut de la page ne sort plus vers la recherche de Steam ; ▲ et ▼ entre deux étagères gardent la colonne ; B sur une fiche rend le focus à la tuile quittée sans passer par les rubriques (environ 40 à 70 ms au lieu de 120).
- **Rechercher** : vos cinq dernières recherches s’affichent quand le champ est vide (en mémoire seulement, jamais écrites nulle part) ; une ligne pâle dit quelle source n’a pas répondu, et « Hors ligne » quand aucune n’a répondu ; l’aide du champ n’est plus en italique et la légende dit « Écrire ».
- **Options › Détails techniques** : le pays de la boutique, la fraîcheur des données du Magasin Steam et « Interroger les sources à nouveau ».
- Une pastille que toutes les tuiles d’une étagère porteraient (« Possédé » dans Possédés) n’est plus répétée ; la tuile qui dépasse à droite s’arrête au bord de la scène. Les images de la scène sont demandées toutes à la fois : une adresse absente ne retarde plus la suivante. Le titre d’une tuile déjà ajusté n’est plus recalculé. L’accueil dit « Tout afficher ».

## 0.36.0

- **Des couleurs au choix** : la menthe unique laisse la place à des palettes. Par défaut, **Escales** donne une teinte à chaque lieu sur une encre graphite à peine chaude : ambre à l’accueil, bleu de Rigel dans Découvrir, lichen sur les pages Amis et Discussions, craie dans les réglages. Il n’y a plus aucun halo ni aucune lueur. Les autres palettes : **Veillée**, **Craie**, **Ardoise**, **Menthe 2026** (l’ancienne menthe, sans halo) et **Personnalisée** (une teinte et une intensité choisies à la manette, le contraste reste garanti).
- **Nouvelle rubrique « Apparence »** dans la page Accueil et amis : la même section que dans les autres applications de la console. On y choisit de suivre la console ou d’avoir des réglages propres à l’accueil, la palette (un aperçu dès que le focus arrive sur une carte, A pour choisir, B pour revenir, Y en plein écran), la teinte de chaque lieu, l’encre, les couleurs du jeu, la taille du texte, les animations réduites et la densité. Elle marche aussi quand NovaHome est installé seul.
- **« Couleur du jeu » devient « Couleurs du jeu »** dans Apparence : le fond de l’accueil prend toujours la teinte de l’image du jeu, mais bornée comme les teintes de la console, et une image grise laisse la teinte du lieu. Le menu d’accès rapide mène à Apparence au lieu de garder ses propres réglages de couleur et d’animations. Un choix fait avant (couleur du jeu coupée, animations réduites sans ConsoleDeck) est repris une fois.
- La bulle d’appel par-dessus un jeu, les boîtes de dialogue, la carte d’un jeu sans image et l’écran de repos prennent la palette choisie.

## 0.35.0

- **Un vrai magasin unifié** : un même jeu ne forme qu’une tuile et qu’une fiche, quelle que soit sa source. La fiche liste chaque endroit où l’avoir — Magasin Steam, Catalogue, Consoles, Epic, GOG, Amazon, EA — avec son état réel (installé, dans votre bibliothèque, prix, taille, versions, console), et vous choisissez d’où l’installer ou le lancer : « Installer avec Steam », « Installer avec le Catalogue », « Obtenir dans Consoles », « Ouvrir dans Boutiques », « Voir dans le Magasin Steam ». Le stockage, la version et la confirmation restent à la source : rien ne s’installe sans sa question, et B y ramène sur la même ligne de la fiche (pendant 30 minutes).
- **A sur une tuile** fait directement ce que dit la légende quand il n’y a qu’une source, quand le jeu se joue, ou quand il vient de votre source préférée ; sinon A ouvre la fiche (« Choisir la source »). Y ouvre toujours la fiche, ≡ les options.
- **Fiches complètes** : logo, prix et promotion, genres, date de sortie d’origine (et l’arrivée sur Steam), studio, avis des joueurs et de la presse, modes de jeu, prise en charge de la manette, comment le jeu tourne sur la console, âge, langues, taille, captures (A les agrandit), contenus additionnels avec leur prix, et pour un jeu à vous votre temps de jeu, votre dernière partie, vos succès et la place qu’il prend. Une ligne sans information n’est jamais affichée.
- **Fusion fiable** : les jeux sont réunis par leurs identifiants (Steam, IGDB, SteamGridDB) puis par un titre strictement identique ; deux éditions (« Definitive », « Remastered », « GOTY »…) restent deux jeux, deux années trop éloignées aussi, et deux consoles ne sont réunies que pour la même œuvre. Epic et GOG d’un même jeu sont deux offres. Le même jeu sur PC et sur console partage une fiche.
- **L’offre Steam est honnête** : elle dit son propre état (son prix, « Dans votre bibliothèque · Pas installé »), jamais « Installé » parce qu’un autre chemin a installé le jeu ; la ligne « Sur la console » dit qui l’a installé.
- **Nouvelle rubrique « Options »** : la source préférée (Automatique, Magasin Steam, Catalogue, Consoles, Boutiques), les jeux offerts et le contenu pour adultes ; la source préférée aussi dans le menu d’accès rapide.
- Le cache sur disque ne garde plus que les jeux des étagères publiques : jamais un jeu cherché ni un jeu possédé.
- Les étagères de Steam s’appellent « … du Magasin Steam » ; une carte sans image n’écrit plus le titre deux fois ; la scène au repos montre la première tuile affichée ; une description n’est plus coupée sur un sigle (« F.E.A.R. », « Mr. »).

## 0.34.1

- **« À la une » dans un ordre fixe** : la sélection du moment, puis les meilleures ventes, les promotions et les nouveautés de Steam, puis le Catalogue et les consoles — le même ordre quel que soit l’ordre de chargement des plugins, six étagères au plus ; une étagère de moins de quatre jeux rejoint la sélection. Rien de ce que vous possédez déjà ou avez installé n’y est proposé.
- **« Vos jeux ailleurs » devient « Possédés »**, avec une étagère par boutique (« Magasin Steam », « Epic », « GOG », « Amazon », « EA »), jusqu’à 60 jeux chacune, les derniers joués d’abord. Ces jeux ne paraissent plus dans « À la une » ni « Jeux PC ».
- **« Ce soir »** : l’étagère porte le nom de sa raison (« Laissés en route », « À finir » ou « Vos jeux installés ») ; A lance le jeu, Y ouvre sa page dans la bibliothèque.
- **« Consoles »** : une rangée « Aller à » avec le nom de chaque console mène en un appui à son étagère.
- **Moins de mouvements** : quand plusieurs sources se signalent en même temps, les étagères ne sont redessinées qu’une fois.
- La description d’un jeu est coupée sur des phrases entières depuis son début (« F.E.A.R. 3 : … » n’est plus coupé en « R. : … »).

## 0.34.0

- **Les vraies informations du Magasin Steam** : pour un jeu vendu sur Steam (et pour un jeu du Catalogue ou de vos autres boutiques qui existe aussi sur Steam), la scène de Découvrir dit son prix dans la monnaie de votre boutique, sa promotion et sa date de fin (« 6,23 € ~~7,79 €~~ · −20 % jusqu’au 6 janvier 2027 »), ses genres, son année, son éditeur, la part d’évaluations positives, s’il tourne nativement sous Linux ou par Proton, sa note Steam Deck et sa description courte. Une description que Steam n’a qu’en anglais n’est pas affichée en français.
- **Boutique de votre pays** : les étagères, la recherche et les prix sont ceux de la boutique Steam de votre compte, plus ceux des États-Unis.
- **Nouvelle étagère « Promotions sur le Magasin Steam »**, les jeux en solde du moment ; les nouveautés sont rangées des mieux évaluées aux moins bien évaluées ; jusqu’à 30 meilleures ventes.
- **Sobre sur le réseau** : ces informations sont demandées par lots de 24 jeux pour les étagères affichées, jamais à chaque pression ni pendant une partie, et gardées 6 heures, y compris après un redémarrage (seules des données publiques du magasin sont gardées, jamais une recherche).
- **Pastilles** : une remise Steam n’apparaît sur une tuile que si le Magasin Steam est sa première offre.

## 0.33.0

- **Découvrir réagit au focus** : en haut de la page, une scène montre le jeu sous le focus dès qu’il s’y arrête un quart de seconde — sa grande image (ou, à défaut, sa jaquette entière sur un fond tiré d’elle-même), son logo ou son titre, où le trouver et ce qu’il coûte, ses genres. Elle reste en place pendant que les étagères défilent dessous ; au repos, elle montre le premier jeu de la page.
- **Images** : une jaquette n’est plus jamais étirée ni coupée dans le mauvais sens ; une image large va dans la scène, pas dans une tuile ; un jeu sans aucune image montre son nom sur sa carte, jamais un cadre vide. Une étagère sans images reste une liste, mais chaque ligne suit maintenant la scène et ouvre la fiche avec Y.
- **Manette** : ▼ depuis le champ de recherche va toujours sur le premier résultat ; B puis ▶ ramène sur la tuile quittée ; après une fiche ou la page d’une source, B revient sur la même tuile. Y ouvre la fiche du jeu sur chaque tuile.
- **Moins de bruit** : le menu de filtres (≡) disparaît ; la première étagère s’appelle « Sélection du moment » ; une tuile porte une seule pastille, la plus utile (Installé, Possédé, une promotion, Gratuit…). Les pages vides disent pourquoi : hors ligne (avec « Réessayer »), rien de nouveau, tous vos jeux sont installés, aucun résultat pour la recherche.

## 0.32.14

- **Invitations à jouer** : une nouvelle invitation de DeckLink réveille l’accueil comme un appel (le ciel de repos s’efface pendant cinq minutes) et une pastille « Salons » l’annonce en haut de l’accueil ; elle prend le focus si l’invitation a réveillé l’écran, et A ouvre la liste des invitations de DeckLink pour l’accepter ou la refuser. La pastille reste tant qu’une invitation attend.
- **Découvrir** : un jeu installé par une autre source que Steam (le Catalogue, un raccourci) n’est plus présenté « À acheter » : son offre Steam dit « Installé ». Un jeu gratuit sur Steam est dit « Gratuit ».
- **Pastilles de l’accueil** : un titre qui tient dans sa pastille n’est plus raccourci d’un mot.
- **Jaquette du jeu choisi** : quand le focus descend sur les raccourcis, elle remonte avec les rangées et ne passe plus derrière « Derniers jeux joués ».
- **Page du dépôt** : captures de l’accueil avec et sans thème, des raccourcis et d’une invitation à jouer.
- Code source : commentaires clarifiés.

## 0.32.13

- **Jaquette du jeu choisi** : quand un jeu n’a pas de grande image, sa jaquette se place entre la barre du haut et la légende de la rangée, quelle que soit la taille de l’écran ou du texte ; elle ne passe plus sous l’heure ni sous les boutons du système.
- **Pastille « Reprendre »** : son titre tient sur une ligne et s’arrête sur un mot entier suivi de « … », sans couper un mot entre deux lettres.
- **Pages à barre latérale** : tant que le focus est dans la barre, une ligne de la rubrique ouverte ne le prend plus (par exemple une option dessinée après lecture de son état) ; ▶ ou A y entrent, B et ◀ ramènent à la barre.
- **Textes** : « accès rapide » partout pour le menu d’accès rapide de Steam ; textes anglais de l’écran de repos, du profil et des appels réécrits.
- Code source : commentaires clarifiés.

## 0.32.12

- **Rangée Découvrir de l’accueil** : chaque tuile est une image. Une jaquette s’y tient entière sur un fond tiré d’elle-même, sans texte ; la légende de la rangée donne le titre et l’origine du jeu en focus.
- **Titres** : la carte d’un jeu sans image ne coupe plus jamais un mot entre deux lettres (« Tsubas… ») : le titre s’arrête sur un mot entier suivi de « … », sinon le texte est réduit, jamais sous 16 px.
- **Raccourcis** : « Captures Steam » devient « Captures », le nom de ce lieu dans le menu principal de la console.
- **Pages à barre latérale** (Découvrir, Accueil et amis) : la rubrique s’ouvre quand le focus s’arrête sur sa ligne, comme dans les Paramètres de Steam ; ▶ n’entre que dans la rubrique ouverte.
- **Interrupteurs** : un seul dessin, partagé avec les autres plugins de la console ; l’état se lit à la position du bouton et à la couleur.
- **Mots jamais coupés entre deux lettres** dans les titres de pages et les barres latérales : un mot trop long se coupe à une syllabe, avec un trait d’union.
- Code source : commentaires clarifiés, fonctions de coupe inutilisées retirées.

## 0.32.11

- Nouvelle présentation du dépôt : un logo, un guide d’utilisation complet en français et en anglais (installation, fonctionnalités, réglages, confidentialité, dépannage, construction), et des notes de version réécrites.
- Code source allégé : commentaires clarifiés, fonctions inutilisées retirées. Aucun changement de comportement.
- L’archive source publiée ne contient plus que le plugin et sa documentation.

## 0.32.0 – 0.32.10

- **Découvrir** : le contenu pour adultes est écarté par défaut (réglable dans le menu d’accès rapide) ; plus de tuile vide ni de nom brut ; un même titre sur plusieurs consoles forme une seule tuile ; « Consoles » remplace « Jeux rétro » ; la fiche d’un jeu prend le focus dès son ouverture sur le client actuel de Steam.
- **Images** : le fond de l’accueil n’est plus jamais une jaquette étirée ; un jeu de console sans image large affiche sa jaquette entière sur une carte sobre ; la rangée Découvrir commence par un jeu qui a une vraie image.
- **Titres** : aucun mot n’est plus coupé entre deux lettres ; un titre trop long est d’abord réduit, puis coupé à une syllabe avec un trait d’union.
- **Textes** : aucun nom de plugin à l’écran, seulement des lieux (« Catalogue », « Consoles »…) ; typographie française partout ; sous chaque interrupteur, ce que fait le réglage.
- **Réglages** : nouvelle rubrique « Détails techniques » ; le menu ≡ de l’accueil mène aux réglages de la console ; B dans le contenu revient à la barre latérale.
- **Fluidité** : défilement de l’accueil plus régulier ; l’écran de repos se réveille aussi à la manette après l’économiseur d’écran de Steam.
- **Matrix** : le chiffrement de bout en bout est de nouveau inclus dans l’archive installée.

## 0.30.0 – 0.31.5

- **Découvrir**, la boutique commune : Magasin Steam intégré, sources des autres plugins, jeux offerts de Free Loader en option ; rubriques Ce soir, À la une, Rechercher, Jeux PC, Consoles, Vos jeux ailleurs. Accessible depuis l’accueil (raccourci, loupe, rangée sous les jeux).
- Un jeu déjà installé n’est jamais proposé ; un portage PC forme sa propre tuile ; les contenus additionnels ont leur étagère.
- Recherche sur toutes les sources à la fois, résultats conservés quelques minutes, validation par Entrée ou par le clavier de Steam.
- **Écran de repos « Ciel des jeux »** : vos jeux en constellations après quelques minutes sans action.
- Carte de repli commune pour les jeux sans image ; compatibilité avec les deux clients de Steam.

## 0.26.0 – 0.29.0

- Identité de la console : coin de l’accueil, accent menthe sur toutes les pages, curseurs compris.
- Pages Amis et réglages sur un gabarit commun : rubriques à gauche, LB / RB pour en changer.
- « Taille du texte » et « Animations réduites » de la console respectées partout.
- Sons de notification selon leur importance ; une erreur ne sonne plus comme une réussite.
- Dialogues de NovaHome lisibles sans thème ; pourcentages à la française.

## 0.20.0 – 0.25.7

- **Feuille Alimentation** : Repos, Éteindre, Redémarrer, chacun expliqué ; la confirmation dit ce qui serait interrompu.
- **Filet de sécurité** : en cas d’erreur, l’accueil de Steam revient aussitôt et NovaHome réessaie au démarrage suivant.
- Rangée d’une collection Steam, « Masquer de l’accueil », onglets Nouveautés et « Ce jour-là ».
- Option « A = Jouer » ; retour réel avec B vers la page d’origine.
- Appels Matrix pendant un jeu : une notification qui sonne, puis « Appel manqué » si personne ne répond.
- Notifications par la file commune de la console quand ConsoleDeck est installé.
- Lisibilité sur téléviseur ; jeux GameDeck et ROMDeck mieux reconnus.

## 0.13.0 – 0.19.0

- L’appel en cours visible partout dans Steam, et une bulle d’appel par-dessus les jeux.
- Rangée « Reprendre », progression des installations sur les tuiles, durée HowLongToBeat.
- Téléchargements de GameDeck sur l’anneau de l’accueil ; couleur d’accent de la console suivie.
- Micro du téléphone et changement de profil ; options désactivées par défaut.

## 0.10.0 – 0.12.1

- **Mises à jour intégrées** : vérification, notification, installation au repos, empreinte SHA-256 obligatoire.
- **Matrix** : conversations privées chiffrées de bout en bout sur la page Amis, appels depuis la discussion, connexion par QR code.
- Succès des jeux GameDeck ; informations du jeu en focus plus lisibles.

## 0.6.0 – 0.9.1

- **Page Amis** plein écran, actions à la manette, contacts DeckLink.
- **Page de discussion** plein écran, appels vocaux, réponses rapides.
- **Page Réglages** : appels, statut, notifications.
- Amis en jeu, trophée des jeux terminés à 100 %, date à côté de l’heure ; A ouvre la fiche du jeu, X le lance.

## 0.1.0 – 0.5.4

- Premier accueil : le jeu sélectionné en fond, une grande horloge, les derniers jeux joués.
- Menu ≡ d’un jeu, reprise du jeu en cours, anneau de téléchargement, boutons du système en haut à droite.
- Mise en page en 1080p, 1280 × 800 et 720p ; raccourcis d’applications, dont « Ajouter une application ».
- Lecture MediaDeck sur l’accueil ; jeux GameDeck non installés reconnus ; aucun travail pendant un jeu.
