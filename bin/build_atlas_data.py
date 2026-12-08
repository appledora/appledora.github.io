"""Slim the research-map datasheet into the files assets/js/atlas.js loads.

Reads  assets/bibliography/datasheet/{nodes.csv,citation_edges.csv}
Writes assets/bibliography/atlas/{graph.json,abstracts.json}

Topics are edited by hand in bin/atlas_topics.json: a list of themes, and a
map from each of my papers (OpenAlex id) to one theme. Every cited / citing
paper is placed under the theme(s) of the papers of mine it connects to.
A paper of mine with no entry goes into an "Unsorted" theme and is reported.
"""
import csv, json, collections, pathlib

import argparse, sys

ROOT = pathlib.Path(__file__).resolve().parent.parent
_ap = argparse.ArgumentParser(description=__doc__)
_ap.add_argument("--src", type=pathlib.Path, default=ROOT / "assets/bibliography/datasheet")
_ap.add_argument("--topics", type=pathlib.Path, default=ROOT / "bin/atlas_topics.json")
_ap.add_argument("--out", type=pathlib.Path, default=ROOT / "assets/bibliography/atlas")
_args = _ap.parse_args()
SRC, OUT = _args.src, _args.out
OUT.mkdir(parents=True, exist_ok=True)

split = lambda s: [x.strip() for x in (s or "").split(";") if x.strip()]
nodes = list(csv.DictReader(open(SRC / "nodes.csv", encoding="utf-8-sig")))
edges = list(csv.DictReader(open(SRC / "citation_edges.csv", encoding="utf-8-sig")))
# A paper can appear under two roles (e.g. one of mine that also cites another of mine). Keep the strongest.
ROLE_RANK = {"mine": 0, "both": 1, "cites_me": 2, "i_cited": 3}
merged = {}
for n in nodes:
    cur = merged.get(n["openalex_id"])
    if cur is None or ROLE_RANK[n["role"]] < ROLE_RANK[cur["role"]]:
        merged[n["openalex_id"]] = n
nodes = list(merged.values())
by_id = merged

cfg = json.load(open(_args.topics, encoding="utf-8"))
THEMES = [(t["name"], t["blurb"]) for t in cfg["themes"]]
theme_index = {name: i for i, (name, _) in enumerate(THEMES)}
bad = sorted({p["theme"] for p in cfg["papers"].values() if p["theme"] not in theme_index})
if bad:
    raise SystemExit(f"bin/atlas_topics.json: unknown theme(s) {bad}. Add them under \"themes\" or fix the spelling.")

theme_of, venue_label, unsorted = {}, {}, []
for n in nodes:
    if n["role"] != "mine":
        continue
    entry = cfg["papers"].get(n["openalex_id"])
    if entry is None:
        unsorted.append(n)
        continue
    theme_of[n["openalex_id"]] = theme_index[entry["theme"]]
    venue_label[n["openalex_id"]] = entry.get("venue")
if unsorted:
    THEMES.append(("Unsorted", "New papers waiting for a topic. Add them to bin/atlas_topics.json."))
    for n in unsorted:
        theme_of[n["openalex_id"]] = len(THEMES) - 1
        print(f"UNSORTED: {n['openalex_id']}  {n['title']} ({n['year']})  -> add to bin/atlas_topics.json", file=sys.stderr)
stale = sorted(set(cfg["papers"]) - {n["openalex_id"] for n in nodes if n["role"] == "mine"})
for i in stale:
    print(f"NOTE: {i} ({cfg['papers'][i].get('title', '')}) is in atlas_topics.json but is no longer one of your papers", file=sys.stderr)

neighbours = collections.defaultdict(list)
for e in edges:
    s, t = e["source"], e["target"]
    if s in theme_of and t not in theme_of:
        neighbours[t].append(theme_of[s])
    if t in theme_of and s not in theme_of:
        neighbours[s].append(theme_of[t])

slim, abstracts = [], {}
for n in nodes:
    i = n["openalex_id"]
    if i in theme_of:
        th = [theme_of[i]]
    else:
        counts = collections.Counter(neighbours[i])
        th = [t for t, _ in sorted(counts.items(), key=lambda kv: (-kv[1], kv[0]))]
    authors = split(n["authors"])
    slim.append({
        "id": i,
        "t": n["title"],
        "y": int(n["year"]) if n["year"].isdigit() else None,
        "r": n["role"],
        "c": int(n["cited_by_count"] or 0),
        "v": n["venue"],
        "a": authors[:4] + (["…"] if len(authors) > 4 else []),
        "sf": n["subfield"],
        "kw": split(n["keywords"])[:5],
        "u": n["url"] or n["doi"],
        "th": th,
    })
    if venue_label.get(i):
        slim[-1]["vl"] = venue_label[i]
    if n["abstract"]:
        abstracts[i] = n["abstract"]

themes = []
for idx, (name, blurb) in enumerate(THEMES):
    members = [s for s in slim if s["th"] and s["th"][0] == idx]
    kw = collections.Counter(k.lower() for s in members for k in s["kw"])
    themes.append({
        "name": name,
        "blurb": blurb,
        "mine": [s["id"] for s in members if s["r"] == "mine"],
        "refs": sum(s["r"] in ("i_cited", "both") for s in members),
        "citers": sum(s["r"] in ("cites_me", "both") for s in members),
        "keywords": [k for k, _ in kw.most_common(8)],
    })

graph = {"themes": themes, "nodes": slim, "edges": [[e["source"], e["target"]] for e in edges]}
(OUT / "graph.json").write_text(json.dumps(graph, ensure_ascii=False, separators=(",", ":")))
(OUT / "abstracts.json").write_text(json.dumps(abstracts, ensure_ascii=False, separators=(",", ":")))
for t in themes:
    print(f"{t['name'][:36]:36} mine={len(t['mine'])} refs={t['refs']:3} citers={t['citers']:3}  {t['keywords'][:5]}")
print("unassigned nodes:", sum(1 for s in slim if not s["th"]))
