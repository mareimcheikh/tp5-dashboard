# لوحة متابعة مكتبة اقرأ معي — LISEZMOI

## كيف نحدّث اللوحة (بالعربية)
1. ضعوا الملف الجديد باسم `books.csv` في مجلد `data/` (استبدلوا القديم). **لا تفتحوه في Excel** وإلا تحوّلت الأرقام (840.10 ← 840.1). استعملوا محرر نصوص أو احفظوه بصيغة CSV UTF-8 دون تحويل الأرقام.
2. افتحوا الطرفية في مجلد المشروع وشغّلوا: `python maj.py` (يتطلب Python و pandas).
3. افتحوا `site/index.html` للتأكد، ثم انشروا مجلد `site/` كاملا (GitHub Pages).
4. إذا تغيّرت ملفات الإعارات (`prets-mois.csv`, `prets-jour.csv`, `durees.csv`, `categories.csv`) استبدلوها بنفس الطريقة ثم أعيدوا الخطوة 2.

## Mise à jour (français)
1. Remplacer `data/books.csv` par le nouveau fichier. **Ne pas l'ouvrir dans un tableur** qui convertit les nombres (`840.10` deviendrait `840.1`).
2. Dans le dossier du projet : `python maj.py` (lance `prep.py` puis `build_site.py`, qui réécrit `site/data.js`).
3. Ouvrir `site/index.html` pour vérifier, puis republier tout le dossier `site/` (GitHub Pages).
4. Si les prêts changent, remplacer aussi `prets-mois.csv`, `prets-jour.csv`, `durees.csv`, `categories.csv`, puis refaire l'étape 2.

## Contenu
- `site/` : le tableau de bord (HTML/CSS/JS, aucune bibliothèque externe, police IBM Plex Sans Arabic incluse ; seul le logo vient de iqraama3i.org). Modifier `CREDITS` en haut de `site/app.js` pour y mettre les noms.
- `prep.py`, `build_site.py`, `maj.py` : la chaîne de mise à jour. `data/` : fichiers bruts. `dashboard_data/` : tables produites.
- `TP6_dashboard_bibliotheque.ipynb` : 