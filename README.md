# GTA VI en français

Page publique de suivi d’un projet communautaire de doublage de GTA VI en français de France. Chaque case correspond à une entrée du [catalogue Dialogue & Subtitles](https://six.mics.dev/dialogue). Les cases vertes représentent des répliques pour lesquelles un WAV doublé a été vérifié. Les cases représentent la position dans le catalogue, hors chronologie du jeu.

**[Suivre l’avancement](https://gtavi-fr.helpfulpin2.chatgpt.site)** · **[Participer ou signaler une réplique](https://github.com/gaglianoa/gtavi-fr/issues)**

Ce dépôt public contient le site et ses données de suivi. Le projet de mod est indépendant de Rockstar Games.

## Aperçu local

```sh
python3 -m http.server 8000
```

Ouvrir [l’aperçu local](http://localhost:8000).

## Mettre à jour l’avancement

Depuis ce dossier, donnez au script le JSON consolidé du catalogue et le dossier local des exports. Le script vérifie les WAV `*_fr-FR.wav` des dossiers `fr-FR-similarite-10` avec `ffprobe` (inclus dans FFmpeg), puis ajoute les positions correspondantes à `progress.json`. Il utilise les positions à partir de 1 dans le tableau `rows` du catalogue de référence.

```sh
python3 sync_progress.py ../exports/dialogues-20261128d.json ../exports/prologue
git diff -- progress.json
git add progress.json
git commit -m 'Actualiser le suivi du doublage'
git push
```

Le site public charge `progress.json` depuis `main`. Une mise à jour peut prendre quelques minutes à apparaître. Les fichiers du catalogue et les WAV sont lus localement. Seuls les numéros de cases sont enregistrés dans le suivi public.
