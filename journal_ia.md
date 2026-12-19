# journal_ia.md

Outil utilisé : Claude (assistant IA). Travail réalisé individuellement.
Pour chaque usage : la demande, ce qui a été gardé, ce qui a été corrigé (erreurs réelles de l'IA trouvées pendant les tests).

| # | Demande à l'IA | Ce que j'ai gardé | Ce que j'ai corrigé (erreurs de l'IA) |
|---|---|---|---|
| 1 | Remplir le notebook : tableau des lecteurs, piège de la cote, 10 constats | Les calculs faits à partir des tables (15 « OK »), les phrases-titres, l'explication 376 doublons contre 3 | L'IA avait écrit « près de 330 livres dorment » : le vrai total est **425** (79+133+80+43+90). Elle avait aussi écrit « 13 lignes » dans le journal de nettoyage : il y en a **12** (10 règle R1 + 2 règle R3) |
| 2 | Expliquer les 3 totaux de prêts qui ne concordent pas (2 796 / 2 942 / 2 769) | Les trois explications, présentées comme des hypothèses prudentes | J'ai vérifié que mois = jours (2 942) : ce n'est pas une incohérence. Les causes (livres retirés, prêts non rendus) ne sont pas prouvées par les données, donc je les écris comme « probables » |
| 3 | Construire le tableau de bord à 7 pages (HTML/CSS/JS, charte Iqraa Ma3i) | La structure des 7 pages, la recherche tolérante, la normalisation en JavaScript | Les graphiques étaient décalés et coupés : la largeur était mesurée avec le padding de la carte, et en mode droite-à-gauche les ancres de texte SVG (`start`/`end`) étaient inversées. Corrigé en mesurant le conteneur et en forçant `direction:ltr` sur les SVG |
| 4 | Chiffres affichés sur le site | Les titres-phrases calculés à partir des données | Les romans s'affichaient « 25,4 % » au lieu de **25,5 %** (arrondi flottant : 25,45). Le signe « +22,7 % » s'affichait à l'envers en arabe (problème bidi) : corrigé avec un élément `bdi dir="ltr"` |
| 5 | Titre de la page Fonds | Le titre dynamique | Il affichait 4 044 livres (somme du tableau des catégories) alors que le catalogue en compte **4 047**. L'écart de 3 correspond aux 3 cotes en double : une note l'explique maintenant sur la page |
| 6 | Matrice de décision (page 3) | Le nuage de points, les lignes à 100 livres et à 0,69, les noms de quadrants | Les étiquettes se chevauchaient dans le coin bas-gauche. J'ai agrandi le graphique, ajouté des positions d'étiquettes et déplacé les noms des quadrants du bas. Quelques points restent sans étiquette (le nom apparaît au survol) |
| 7 | Recommandations d'achat | La règle (renforcer = petits fonds très prêtés ; réévaluer = grands fonds peu prêtés) | Le notebook disait « Fiqh, Poésie, Politique » pour « à réévaluer », mais la règle du site donne **Livres en français, Poésie, Politique**. J'ai mis le notebook en accord avec le site et ajouté une alerte : les livres en français remontent en 2026 |
| 8 | Mise à jour avec un `books.csv` modifié | `maj.py` (enchaîne `prep.py` puis `build_site.py`) | Testé avec 200 lignes supprimées : le catalogue passe à 3 847 fiches et le site se met à jour sans toucher au code |
| 9 | Test de la recherche | La recherche sur la colonne `recherche` | Vérifié : `اجاثا كريستى` donne 37 résultats, `810.367` donne 1 résultat ; la normalisation JS donne le même texte que celle de `prep.py` sur les 4 047 fiches |


