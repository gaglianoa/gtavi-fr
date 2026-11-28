"""Met à jour la carte depuis le catalogue JSON et les doublages WAV vérifiés."""
import argparse
from datetime import date
import json
from pathlib import Path
import re
import subprocess
import tempfile


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("catalogue", type=Path)
    parser.add_argument("exports", type=Path)
    args = parser.parse_args()
    data = json.loads(args.catalogue.read_text(encoding="utf-8"))
    rows = data["rows"]
    if len(rows) != data["index"]["total"] or not args.exports.is_dir():
        parser.error("Le catalogue ou le dossier des exports est incomplet.")

    path = Path(__file__).with_name("progress.json")
    previous = json.loads(path.read_text()) if path.exists() else {}
    if previous and (previous["catalogueVersion"] != data["version"] or previous["total"] != len(rows)):
        parser.error("Le catalogue de référence a changé. Vérifier la correspondance des cases.")

    dubbed = set()
    for source in args.exports.rglob("fr-FR-similarite-10/*_fr-FR.wav"):
        match = re.fullmatch(r"([0-9A-F]{8})_fr-FR\.wav", source.name)
        if match is None:
            parser.error(f"Identifiant audio inattendu dans {source}")
        probe = subprocess.run(
            ["ffprobe", "-v", "error", "-select_streams", "a:0",
             "-show_entries", "stream=duration", "-of", "csv=p=0", str(source)],
            capture_output=True, text=True,
        )
        if probe.returncode or not probe.stdout.strip() or float(probe.stdout) <= 0:
            parser.error(f"Le doublage {source} est vide ou illisible.")
        dubbed.add(match[1])

    translated = [number for number, row in enumerate(rows, 1) if row[6] in dubbed]
    if dubbed != {rows[number - 1][6] for number in translated}:
        parser.error("Au moins un identifiant doublé manque dans le catalogue.")
    if not set(previous.get("translated", ())).issubset(translated):
        parser.error("Des doublages déjà publiés manquent dans ce dossier. Vérifier les exports.")

    if previous.get("translated") != translated:
        payload = dict(total=len(rows), catalogueVersion=data["version"],
                       updated=date.today().isoformat(), translated=translated)
        with tempfile.NamedTemporaryFile("w", dir=path.parent, delete=False, encoding="utf-8") as stream:
            json.dump(payload, stream, ensure_ascii=False, indent=2)
            stream.write("\n")
        Path(stream.name).replace(path)
    print(f"{len(translated)} / {len(rows)} répliques doublées")


if __name__ == "__main__":
    main()
