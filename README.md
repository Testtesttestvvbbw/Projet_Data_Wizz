# Projet Data Visualization — Analyse des Fuites de Données (Cybersécurité)

Visualisation interactive réalisée avec **D3.js (v7)** dans le cadre du cours de Data Visualization (ESILV).

## Lien vers le site publié (GitHub Pages)
https://testtesttestvvbbw.github.io/Projet_Data_Wizz/

## Jeu de données
* **Source :** *(à compléter avec le lien exact VCDB / Kaggle utilisé en Phase 1)*
* **Date de mise à jour :** *(à compléter)*
* **Licence :** *(à compléter, ex. CC BY-SA 4.0 / Open Data)*
* **Fichier exploité :** `data/breaches_clean.json` (nettoyé via `scripts/clean_data.py`)

## Visualisations prévues
1. **Chronologie des fuites majeures (`js/chart_timeline.js`) :** évolution temporelle des incidents, taille proportionnelle au volume de données exposées, zoom et infobulles.
2. **Répartition par secteur et vecteur d'attaque (`js/chart_breakdown.js`) :** comparaison interactive des secteurs touchés et des vecteurs (ransomware, phishing, erreur humaine, etc.).
3. **Filtres globaux (`js/main.js`) :** filtrage synchronisé par année, zone géographique et secteur.

## Lancer le projet en local
1. Cloner le dépôt : `git clone https://github.com/Testtesttestvvbbw/Projet_Data_Wizz.git`
2. Ouvrir le dossier dans VS Code et lancer `index.html` avec l'extension **Live Server**.
