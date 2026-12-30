"""Contenus écrits ou adaptés pour la banque. Les points des sondages « US » viennent de vrais sondages de Family Feud."""
def lignes(t): return [l.strip() for l in t.strip().splitlines() if l.strip()]
US = {
"Quotidien": """
Citez quelque chose qui va très vite | Un avion 47, Une voiture de sport 20, Le temps 11, L'argent 7, Une fusée 6, Un train 4
Citez quelque chose qu'on garde près de la porte d'entrée | Un parapluie 40, Les manteaux 16, Les clés 11, Le paillasson 9, L'interrupteur 6
Citez un secret que les gens n'avouent pas | Leur âge 31, Leur argent 20, Leur vie amoureuse 18, Leur poids 18
Citez le jour où l'on fait le ménage | Samedi 36, Vendredi 24, Lundi 17, Jeudi 11, Mercredi 6, Dimanche 4
Citez quelque chose qui passe du vert au jaune | Les feuilles 33, Le feu tricolore 26, La banane 22, L'herbe 8, La pomme 3
Citez quelque chose que les amis empruntent toujours | De l'argent 36, Des vêtements 26, Des outils 15, À manger 10, Des livres 4, La voiture 2
Citez un bruit qui fait peur | Le tonnerre 37, Une sirène 16, Un coup de feu 7, Un cri 7, Un hurlement de loup 5
Citez un objet perdu que l'on rapporte | Un portefeuille 40, Des clés 32, Des gants 5, De l'argent 5, Un sac à main 4
Citez quelque chose pour quoi on attend chez soi | Un coup de fil 41, Un réparateur 18, Le courrier 16, Une livraison 12, Des invités 10
Citez quelque chose qu'on utilise tous les jours | La brosse à dents 41, Le savon 10, La voiture 8, Le téléphone 7, L'eau 5
Citez quelque chose qu'on éteint avant de partir | Le four 43, La cafetière 19, Le fer à repasser 17, Le chauffage 8, La lumière 3
Citez quelque chose qui a une porte dans la maison | Le placard 42, La salle de bain 16, Le buffet 15, Le frigo 13, La chambre 5
Citez quelque chose qu'on étale | Le beurre 46, Une rumeur 15, Des microbes 14, La confiture 5
Citez quelque chose qui traîne dans le salon de quelqu'un de bordélique | Des vêtements 36, Des journaux 22, De la vaisselle sale 13, De la poussière 11, Des chaussures 5
Citez un endroit où l'on cache de l'argent sur soi | Le soutien-gorge 33, La chaussette 27, La chaussure 16, Le manteau 14, La ceinture 6
Citez quelque chose qu'on oublie pour une nuit chez des amis | La brosse à dents 43, Le dentifrice 14, Le pyjama 9, Le shampoing 7, Le rasoir 4
Citez quelque chose qui se retrouve coincé sur le toit | Un frisbee 34, Un ballon 33, Un chat 10, Un cerf-volant 10, Des feuilles 4
Citez un meuble ou un objet très dur à déplacer | Le frigo 42, Le piano 14, Le canapé 12, Le lit 9, La commode 5
Citez le jour où l'on fait les courses | Vendredi 40, Jeudi 20, Samedi 17, Lundi 7, Mercredi 7, Dimanche 5
Citez quelqu'un qui a un double de vos clés | Les enfants 25, Les parents 22, Le voisin 18, Le propriétaire 9, Le conjoint 8
Citez quelque chose que les enfants abîment à la maison | Les meubles 34, Le tapis 10, Les plantes 9, La vaisselle 9, Les livres 8
Citez quelque chose qu'on possède en trop | Des vêtements 32, Des chaussures 18, Des kilos 13, Des factures 9, De la nourriture 7
Citez quelque chose contre quoi on crie alors que ce n'est pas vivant | La télé 42, La voiture 36, L'ordinateur 4, Le téléphone 3
Citez quelque chose sur quoi on se coupe les doigts | Un couteau 44, Une feuille de papier 38, Du verre 12, Une râpe 2
Citez quelque chose qui rend les yeux rouges | La fumée 39, Le chlore 16, Pleurer 9, Le manque de sommeil 6, Les oignons 5
Citez quelque chose qu'on trouve dans une malle au grenier | Des vêtements 50, Des photos 33, Des livres 6, Des couvertures 4, Des lettres 3
Citez une façon de reconnaître quelqu'un sans voir son visage | Sa voix 50, Sa démarche 13, Son nom 10, Ses cheveux 9, Sa carrure 7
Citez un vieux truc qu'on aime trop pour le jeter | Un vêtement 41, Des chaussures 15, Une voiture 6, Une montre 6, Une bague 5
""",
"Cuisine": """
Citez un aliment qui croustille | Les chips 41, Le céleri 15, Les carottes 11, Les céréales 10, Le pop-corn 5, Les pommes 4
Citez un produit qui manque toujours à la maison | Le pain 49, Le lait 22, Le sucre 13, Les œufs 6
Citez un plat qu'on cuisine aussi bien qu'au restaurant | Un steak 24, Un hamburger 16, Des spaghettis 14, Du poulet 10, Des œufs 10
Citez un légume en conserve | Le maïs 39, Les haricots 26, Les petits pois 25, Les épinards 3, Les tomates 3
Citez quelque chose fait de tout petits grains | Le sable 42, Le sel 25, Le sucre 10, La farine 4
Citez quelque chose qu'on mange en tranches | Le pain 36, La pizza 28, Le gâteau 9, La tarte 6, Le fromage 5
Citez un aliment impossible à manger avec les doigts | Les spaghettis 34, La soupe 23, La purée 13, La glace 10, Les petits pois 4
Citez un aliment qu'on reconnaît à l'odeur | Les oignons 32, Le poisson 23, L'ail 11, La pizza 8, Le pop-corn 4, Le fromage 3
Citez quelque chose qu'on fait avec une pomme | La manger 43, Une tarte 21, L'évider 9, La cuire au four 8, L'éplucher 8
Citez quelque chose qui met de la couleur dans une salade | La tomate 44, Le radis 18, La carotte 10, Le chou rouge 6
""",
"Animaux": """
Citez une race de chien agaçante | Le chihuahua 27, Le caniche 26, Le pitbull 19, Le doberman 4, Le pékinois 4
Citez un insecte ou une bestiole dangereuse | L'araignée 41, La guêpe 21, L'abeille 19, Le scorpion 5, Le moustique 4
Citez un animal qu'un enfant peut caresser sans danger | Le chat 44, Le chien 35, Le lapin 9, Le hamster 3, L'agneau 3
Citez quelque chose qu'on apprend à un chien à rapporter | Un bâton 41, Le journal 26, Une balle 16, Un os 7, Un frisbee 3
Citez quelque chose qu'on trouve dans la jungle | Des lions 24, Des singes 24, Des tigres 19, Des serpents 12, Des arbres 8, Des lianes 7
Citez une couleur d'oiseau | Rouge 42, Bleu 34, Jaune 11, Marron 6, Vert 3
Citez quelque chose ou quelqu'un qui a des ailes | Un oiseau 45, Un avion 17, Un ange 16, Un papillon 7
""",
"Travail": """
Citez un métier dont on ramène le stress à la maison | Policier 35, Médecin 25, Professeur 8, Avocat 7, Contrôleur aérien 4
Citez un métier utile mais mal payé | Professeur 42, Policier 15, Infirmier 11, Travailleur social 9, Pompier 5
Citez un métier où l'on pourrait vous proposer un pot-de-vin | Policier 50, Politicien 14, Juge 8, Inspecteur 6, Avocat 2
Citez une personne qui utilise un sifflet | Un arbitre 41, Un policier 39, Un entraîneur 14, Un prof de sport 3, Un maître-nageur 3
Citez un métier où l'on est souvent pris en photo | Mannequin 48, Acteur 23, Politicien 13, Sportif 7, Journaliste télé 4
Citez un métier très bien payé | Médecin 49, Avocat 35, Pilote 5, Sportif professionnel 4, Acteur 3
Citez un métier où l'on gère des urgences | Ambulancier 30, Pompier 24, Médecin 18, Infirmier 14, Policier 13
Citez quelque chose qu'on aimerait faire quand le patron crie | Crier aussi 45, Démissionner 19, L'envoyer balader 12, Le frapper 11, Partir 7
""",
"Enfance": """
Citez quelqu'un devant qui on ne dit pas de gros mots | Les parents 45, Le curé 43, Les enfants 5, La grand-mère 3, Le patron 2
Citez une menace de professeur | La colle 47, Le bureau du directeur 22, Des devoirs en plus 9, Privé de récré 7, Appeler les parents 4
Citez un jeu d'enfants qui ne demande aucun matériel | Cache-cache 45, Le chat 35, La ronde 6, La marelle 5
Citez quelque chose qu'un professeur confisque | Un chewing-gum 35, Un jouet 14, Un petit mot 10, De la nourriture 5, Un magazine 5
Citez quelque chose qu'un enfant pourrait vendre pour gagner des sous | De la limonade 35, Ses jouets 22, Son vélo 11, Des cartes à collectionner 10, Son frère ou sa sœur 6
Citez quelque chose qu'on fait pour un bébé | Changer sa couche 39, Le nourrir 38, Lui faire faire son rot 10, Le baigner 4, L'aimer 3
Citez l'âge que tout le monde voudrait retrouver | 21 ans 41, 18 ans 24, 16 ans 11, 25 ans 8, 30 ans 4
Citez un jeu de votre enfance auquel vous jouez encore | Les cartes 31, Le Monopoly 22, Un instrument 14, Les dames 6
""",
"Loisirs": """
Citez une raison de râler à la plage | Trop de monde 37, Les déchets 35, Le sable partout 14, Les animaux 4, Trop d'enfants 2
Citez un endroit idéal pour les pickpockets | L'aéroport 27, Un parc d'attractions 20, Le métro 16, Un match 10, Le centre commercial 7, Un concert 6
Citez quelque chose qu'on emporte pour un après-midi au parc | Un pique-nique 36, Une couverture 21, Un livre 17, Une radio 8, Un frisbee 4
Citez un personnage à la force énorme | Hulk 28, Superman 21, King Kong 16, Popeye 13, Hercule 10, Godzilla 5
Citez une cachette pour de l'argent dans une chambre d'hôtel | Sous le matelas 33, Le coffre 18, Les tiroirs 12, La Bible 9, La valise 8, Une chaussure 5
Citez quelque chose qui est plus facile en descente qu'en montée | Le vélo 40, Le ski 24, Marcher 16, Courir 11, La luge 7
Citez quelque chose qu'on s'attend à trouver sur la Lune | Des cailloux 38, Des cratères 30, Un drapeau 15, De la poussière 8, Du fromage 4, Des extraterrestres 2
Citez quelque chose qu'on associe à l'Égypte | Les pyramides 77, Le Sphinx 7, Les chameaux 4, Le Nil 3, Cléopâtre 2
Citez l'animal le plus intelligent | Le chien 29, Le singe 21, Le dauphin 16, Le chat 14, Le renard 5, Le cheval 4
Citez quelque chose qu'un couple a en commun, « rien qu'à eux » | Une chanson 47, Un restaurant 31, Une photo 4, Un lieu de vacances 4
Citez quelque chose qu'on associe à Londres | Big Ben 44, Le brouillard 25, London Bridge 10, La famille royale 7, Buckingham Palace 5
""",
}
PROCHE = {
"Calories|kcal": """
Un croissant au beurre de 60 g|240
Un pain au chocolat de 70 g|300
Une banane moyenne|105
Une pomme moyenne|80
Un avocat entier|240
Un œuf dur|78
Une cuillère à soupe d'huile d'olive|120
Une cuillère à soupe de pâte à tartiner (15 g)|80
Une canette de Coca-Cola de 33 cl|139
Un demi de bière blonde (25 cl)|110
Un verre de vin rouge (12,5 cl)|106
Une baguette entière (250 g)|690
100 g de chips|540
Une part de comté de 30 g|125
Un carré de chocolat noir (10 g)|55
100 g de concombre|15
Un Big Mac|505
""",
"En quelle année ?|": """
Le premier homme marche sur la Lune|1969
La tour Eiffel est inaugurée|1889
Le mur de Berlin tombe|1989
Le Titanic fait naufrage|1912
Les pièces et billets en euros arrivent dans nos poches|2002
Les Françaises obtiennent le droit de vote|1944
La France abolit la peine de mort|1981
Le premier iPhone sort|2007
Google est créé|1998
YouTube est créé|2005
Facebook est créé|2004
Wikipédia est lancée|2001
Le premier roman Harry Potter paraît|1997
Disneyland Paris ouvre|1992
Le tunnel sous la Manche est inauguré|1994
Le premier Tour de France est couru|1903
La première Coupe du monde de football se joue|1930
Une éclipse totale de Soleil traverse le nord de la France|1999
L'album Thriller de Michael Jackson sort|1982
Le jeu Tetris est créé|1984
La poupée Barbie est présentée|1959
Le premier pot de Nutella est vendu|1964
La Vache qui rit est créée|1921
Louis Blériot traverse la Manche en avion|1909
Pokémon Go sort sur téléphone|2016
Claude François meurt|1978
""",
"Combien ?|": """
Combien de marches jusqu'au sommet de la tour Eiffel ?|1665
Combien d'os compte le squelette d'un adulte ?|206
Combien de cases compte un plateau de Monopoly ?|40
Combien de lettres dans un Scrabble français ?|102
Combien de touches sur un piano ?|88
Combien de pays sont membres de l'ONU ?|193
Combien d'épisodes compte la série Friends ?|236
Combien de minutes dans une semaine ?|10080
Combien de buts Just Fontaine a-t-il marqués à la Coupe du monde 1958 ?|13
Combien d'Oscars Titanic a-t-il remportés ?|11
Combien de mois dure la gestation d'une éléphante ?|22
""",
"Mesures|": """
Quelle est la hauteur de la tour Eiffel, en mètres ?|330
Quelle est l'altitude de l'Everest, en mètres ?|8849
Quelle est la hauteur du viaduc de Millau, en mètres ?|343
Quelle est la longueur de la Loire, en kilomètres ?|1006
Quelle distance sépare la Terre de la Lune, en kilomètres ?|384400
Quelle distance entre Paris et New York à vol d'oiseau, en kilomètres ?|5837
Quelle distance entre Paris et Marseille par la route, en kilomètres ?|775
Combien de mètres le son parcourt-il en une seconde dans l'air ?|340
Quelle taille faisait Napoléon, en centimètres ?|169
Combien pèse un ballon de foot, en grammes ?|430
""",
"Poids à rapporter|kg": """
Rapporte un objet qui pèse…|0,25
Rapporte un objet qui pèse…|0,5
Rapporte un objet qui pèse…|1
Rapporte un objet qui pèse…|1,5
Rapporte un objet qui pèse…|2,3
Rapporte un objet qui pèse…|3
""",
}
ORDRE = {
"Histoire": """
Du plus ancien au plus récent | La tour Eiffel=1889, Premiers pas sur la Lune=1969, Chute du mur de Berlin=1989, Premier iPhone=2007
Du plus ancien au plus récent | Bataille de Marignan=1515, Prise de la Bastille=1789, Sacre de Napoléon=1804, Naufrage du Titanic=1912
Du plus ancien au plus récent, les présidents | Charles de Gaulle=1959, Georges Pompidou=1969, Valéry Giscard d'Estaing=1974, François Mitterrand=1981, Jacques Chirac=1995
De la plus ancienne à la plus récente, les inventions | L'imprimerie de Gutenberg=vers 1450, Le téléphone=1876, Le cinématographe=1895, Le micro-ondes=vers 1945
Du plus ancien au plus récent, les réseaux | Facebook=2004, YouTube=2005, Instagram=2010, TikTok=2016
""",
"Cinéma": """
Du plus ancien au plus récent | La Grande Vadrouille=1966, Les Visiteurs=1993, Le Dîner de cons=1998, Bienvenue chez les Ch'tis=2008, Intouchables=2011
Les Pixar, du plus ancien au plus récent | Toy Story=1995, Le Monde de Nemo=2003, Ratatouille=2007, Vice-versa=2015
Les Disney, du plus ancien au plus récent | Blanche-Neige=1937, Le Livre de la jungle=1967, Le Roi lion=1994, La Reine des neiges=2013
Du plus ancien au plus récent | Star Wars=1977, E.T.=1982, Jurassic Park=1993, Titanic=1997, Avatar=2009
Les consoles, de la plus ancienne à la plus récente | La NES=1983, La PlayStation=1994, La Wii=2006, La Switch=2017
""",
"Géographie": """
Du plus petit au plus grand pays | Le Vatican=0,44 km², Monaco=2 km², Le Luxembourg=2 586 km², La Belgique=30 689 km²
Du moins haut au plus haut sommet | Le mont Blanc=4 806 m, Le Kilimandjaro=5 895 m, L'Aconcagua=6 961 m, L'Everest=8 849 m
Du plus court au plus long fleuve | La Seine=777 km, La Loire=1 006 km, Le Danube=2 850 km, Le Nil=6 650 km
Du plus proche au plus éloigné de Paris | Lyon=390 km, Rome=1 100 km, New York=5 840 km, Tokyo=9 700 km
Du nord au sud | Lille, Paris, Clermont-Ferrand, Montpellier
De l'ouest à l'est | Brest, Nantes, Paris, Strasbourg
Du plus petit au plus grand continent | L'Océanie, L'Europe, L'Afrique, L'Asie
De la plus proche à la plus éloignée du Soleil | Mercure, La Terre, Jupiter, Neptune
""",
"Animaux": """
Du plus léger au plus lourd | Une souris=20 g, Un chat=4 kg, Un lion=190 kg, Un éléphant=6 t
Du plus lent au plus rapide | L'escargot, L'éléphant, Le cheval, Le guépard
Du plus petit au plus grand | Une fourmi, Un hérisson, Un poney, Une girafe
De la plus courte à la plus longue gestation | Le lapin=1 mois, Le chat=2 mois, L'humain=9 mois, L'éléphant=22 mois
""",
"Quotidien": """
Du moins au plus calorique, pour 100 g | Le concombre=15 kcal, La pomme=52 kcal, Le pain=275 kcal, Les chips=540 kcal
Du plus petit au plus grand | Une balle de golf=4,3 cm, Une balle de tennis=6,7 cm, Un ballon de handball=19 cm, Un ballon de basket=24 cm
Du plus court au plus long | Une mi-temps de foot=45 min, Un marathon de champion=2 h, Un Paris-New York en avion=8 h, Un tour de la Terre sur elle-même=24 h
De la plus petite à la plus grande équipe | Le basket=5, Le handball=7, Le football=11, Le rugby=15
Du plus petit au plus grand format | Un timbre, Une carte bancaire, Une feuille A4, Une porte
""",
}
FAUSSE = {
"Mots bizarres": """
Que veut dire « karaoké » en japonais ?|Orchestre vide
Que veut dire « callipyge » ?|Qui a de belles fesses
Qu'est-ce qu'un nycthémère ?|Une durée de 24 heures
Que veut dire « s'esbaudir » ?|Se réjouir
Qu'est-ce qu'un galopin, au café ?|Une toute petite bière
Que veut dire « Volvo » en latin ?|Je roule
De quoi vient le mot « LEGO », en danois ?|Joue bien
D'où vient le nom « Haribo » ?|Hans Riegel, de Bonn
Comment s'appelle l'embout au bout d'un lacet ?|Un ferret
Comment s'appelle le creux entre le nez et la bouche ?|Le philtrum
Comment s'appelle l'odeur de la terre après la pluie ?|Le pétrichor
Comment s'appelle le signe # en français ?|Le croisillon
""",
"Peurs et manies": """
Comment appelle-t-on la peur des clowns ?|La coulrophobie
De quoi a peur un triskaïdékaphobe ?|Du nombre 13
Que collectionne un copocléphile ?|Des porte-clés
Que collectionne un tyrosémiophile ?|Des étiquettes de fromage
Que collectionne un philuméniste ?|Des boîtes d'allumettes
De quoi a peur un ailurophobe ?|Des chats
""",
"Animaux": """
Quel est l'animal national de l'Écosse ?|La licorne
Quel animal fait des crottes en forme de cube ?|Le wombat
Comment s'appelle le petit du hérisson ?|Le choupisson
Qu'est-ce qu'un nudibranche ?|Une limace de mer
Qu'est-ce qu'un quokka ?|Un petit marsupial australien
Comment s'appelle la femelle du sanglier ?|La laie
Quel cri pousse la cigogne ?|Elle craquette
""",
"Histoires vraies": """
Que mange-t-on traditionnellement à Noël au Japon depuis les années 70 ?|Du poulet frit
Quel légume servait aux premières lanternes d'Halloween ?|Le navet
Quel sport a été pratiqué sur la Lune ?|Le golf
Quel objet doit-on à l'inventrice Josephine Cochrane ?|Le lave-vaisselle
Combien de temps a duré la guerre la plus courte de l'histoire ?|Environ 38 minutes
De quoi est fait la plupart du wasabi en tube ?|De raifort coloré en vert
Quel est le vrai prénom de Johnny Hallyday ?|Jean-Philippe
Quel aliment peut se conserver des milliers d'années ?|Le miel
""",
}
CARTE = {
"France": """
la tour Eiffel|Paris|48.858|2.294
le Mont-Saint-Michel|Mont-Saint-Michel, Normandie|48.636|-1.511
le pont du Gard|Vers-Pont-du-Gard, Gard|43.947|4.535
la dune du Pilat|La Teste-de-Buch, Gironde|44.589|-1.213
le château de Chambord|Chambord, Loir-et-Cher|47.616|1.517
le viaduc de Millau|Millau, Aveyron|44.077|3.023
la cité de Carcassonne|Carcassonne, Aude|43.206|2.364
le mont Blanc|Chamonix, Haute-Savoie|45.833|6.865
les falaises d'Étretat|Étretat, Seine-Maritime|49.707|0.194
la promenade des Anglais|Nice, Alpes-Maritimes|43.694|7.255
le château de Versailles|Versailles, Yvelines|48.805|2.120
les alignements de Carnac|Carnac, Morbihan|47.593|-3.083
le Puy du Fou|Les Epesses, Vendée|46.891|-0.930
le Futuroscope|Chasseneuil-du-Poitou, Vienne|46.669|0.369
les calanques|Marseille, Bouches-du-Rhône|43.210|5.450
""",
"Europe": """
le Colisée|Rome, Italie|41.890|12.492
la tour de Pise|Pise, Italie|43.723|10.397
Big Ben|Londres, Royaume-Uni|51.501|-0.125
la Sagrada Família|Barcelone, Espagne|41.404|2.174
le Parthénon|Athènes, Grèce|37.971|23.727
la Petite Sirène|Copenhague, Danemark|55.693|12.599
l'Atomium|Bruxelles, Belgique|50.895|4.341
Stonehenge|Amesbury, Royaume-Uni|51.179|-1.826
la porte de Brandebourg|Berlin, Allemagne|52.516|13.378
le pont Charles|Prague, Tchéquie|50.086|14.411
la place Rouge|Moscou, Russie|55.754|37.620
l'Alhambra|Grenade, Espagne|37.176|-3.588
Pompéi|Pompéi, Italie|40.751|14.487
le château de Bran, dit de Dracula|Bran, Roumanie|45.515|25.367
""",
"Monde": """
la statue de la Liberté|New York, États-Unis|40.689|-74.045
les pyramides de Khéops, Khéphren et Mykérinos|Gizeh, Égypte|29.979|31.134
le Taj Mahal|Agra, Inde|27.175|78.042
le Machu Picchu|Pérou|-13.163|-72.545
le Christ Rédempteur|Rio de Janeiro, Brésil|-22.952|-43.211
l'opéra aux voiles blanches|Sydney, Australie|-33.857|151.215
le pont du Golden Gate|San Francisco, États-Unis|37.820|-122.478
la tour Burj Khalifa|Dubaï, Émirats arabes unis|25.197|55.274
les statues de l'île de Pâques|Île de Pâques, Chili|-27.113|-109.350
les temples d'Angkor|Siem Reap, Cambodge|13.412|103.867
le mont Fuji|Japon|35.361|138.727
les chutes du Niagara|Canada et États-Unis|43.080|-79.075
le mont Rushmore|Dakota du Sud, États-Unis|43.879|-103.459
la cité de Pétra|Jordanie|30.329|35.444
le Kilimandjaro|Tanzanie|-3.076|37.353
la Cité interdite|Pékin, Chine|39.916|116.397
Hollywood et ses lettres blanches|Los Angeles, États-Unis|34.134|-118.322
""",
}
BLIND = {
"Chanson française": """
La Bohème|Charles Aznavour
Allumer le feu|Johnny Hallyday
Les Lacs du Connemara|Michel Sardou
Non, je ne regrette rien|Édith Piaf
Alexandrie Alexandra|Claude François
Je te promets|Johnny Hallyday
Foule sentimentale|Alain Souchon
Quand la musique est bonne|Jean-Jacques Goldman
Résiste|France Gall
Mistral gagnant|Renaud
Aline|Christophe
Ne me quitte pas|Jacques Brel
Laisse béton|Renaud
Le Sud|Nino Ferrer
Champs-Élysées|Joe Dassin
""",
"Années 80 et 90": """
Take On Me|a-ha
Billie Jean|Michael Jackson
The Final Countdown|Europe
Voyage voyage|Desireless
Partenaire particulier|Partenaire particulier
Les Démons de minuit|Images
Marcia Baïla|Les Rita Mitsouko
Smells Like Teen Spirit|Nirvana
Wannabe|Spice Girls
Freed from Desire|Gala
Désenchantée|Mylène Farmer
Rhythm Is a Dancer|Snap!
I Will Always Love You|Whitney Houston
Joe le taxi|Vanessa Paradis
""",
"Années 2000 et après": """
Crazy in Love|Beyoncé
Alors on danse|Stromae
Rolling in the Deep|Adele
Get Lucky|Daft Punk
Uptown Funk|Mark Ronson et Bruno Mars
Shape of You|Ed Sheeran
Dernière danse|Indila
Papaoutai|Stromae
Je veux|Zaz
Blinding Lights|The Weeknd
Umbrella|Rihanna
Sur ma route|Black M
Balance ton quoi|Angèle
""",
"Pour danser": """
Y.M.C.A.|Village People
I Will Survive|Gloria Gaynor
Dancing Queen|ABBA
Stayin' Alive|Bee Gees
Macarena|Los del Río
Born to Be Alive|Patrick Hernandez
Cette année-là|Claude François
Magnolias for Ever|Claude François
One More Time|Daft Punk
I Gotta Feeling|The Black Eyed Peas
""",
"Films et génériques": """
My Heart Will Go On|Céline Dion
Eye of the Tiger|Survivor
Ghostbusters|Ray Parker Jr.
Libérée, délivrée|Anaïs Delva
I'll Be There for You|The Rembrandts
Footloose|Kenny Loggins
""",
}
