# Projet_Data_Wizz

Timothée CUNY

Justin DAUB

## Présentation
Visualisation interactive d'incidents de cybersécurité réalisée avec **D3.js (v7)** dans le cadre du cours de Data Visualization (ESILV).

 **TEST sur :** https://testtesttestvvbbw.github.io/Projet_Data_Wizz

  <img width="1821" height="940" alt="image" src="https://github.com/user-attachments/assets/4e353838-d2f6-4945-9319-d2e0fad193da" />

## Jeu de données
* **Source :** [VERIS Community Database (VCDB)](https://github.com/vz-risk/VCDB)
* **Date de récupération :** Décembre 2026
* **Licence :** Creative Commons Attribution-ShareAlike 4.0 (CC BY-SA 4.0)
* **Traitement :** Nettoyage et normalisation des données brutes via `scripts/clean_data.py` puis export au format léger dans `data/breaches_clean.json`.

## Visualisations et interactions
* **Évolution annuelle par vecteur d'attaque (`js/chart_timeline.js`) :** suivi du nombre d'incidents par année et par type d'attaque.
* **Répartition par secteur et vecteur d'attaque (`js/chart_breakdown.js`) :** Top 10 des secteurs les plus touchés, avec infobulles détaillées et légende interactive.
* **Filtres globaux (`js/main.js`) :** filtrage synchronisé par zone géographique (Monde / France) avec bouton de réinitialisation.
