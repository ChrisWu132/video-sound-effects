"""tracks.json for /sound-check: what each piece is called and feels like (below), plus what analyze.py measured.
usage: python3 music/make.py MEASURED.json   (then upload the MP3s to the R2 bucket video-music as <slug>.mp3)
Every piece was on freepd.com, which marked each one CC0 in its own list, until the site closed in December 2025. Left out on purpose:
pieces that Kevin MacLeod also offers under CC BY on incompetech.com, and composers who ask for credit on their own sites."""
import json, sys
K, B, O = "Kevin MacLeod", "Bryan Teoh", "Komiku"
LIST = {
 "Product and tech": [("Arpent", K, "Upbeat synths, made for technology"), ("Goodnightmare", K, "Driving synths and heavy bass, good for explainers"), ("City Sunshine", K, "Corporate, with an off-beat bass"), ("Meditating Beat", K, "Calm electronic beat"), ("Inventing Flight", B, "Grand and curious"), ("From Page to Practice", B, "A new day, slowly opening up"), ("Beat One", K, "Minimal, modern, dark"), ("Backbeat", K, "Heavy beat, bass synth")],
 "Bright": [("And Just Like That", B, "Clean, shiny, playful"), ("Stunted Adventure", B, "Cheerful and eager"), ("Pickled Pink", K, "Ukulele and flutes"), ("Funshine", K, "Ukulele and Moog"), ("Slice of Life", B, "The start of a romantic comedy"), ("Trip Up North", B, "Big open guitars"), ("Going Bananas", B, "Beach party")],
 "Under a voice": [("Funky Energy Loop", K, "Written to sit under someone talking"), ("Driving Concern", K, "Keeps people listening, slightly worried"), ("La Citadelle", O, "Two acoustic guitars, steady"), ("Wisdom in the Sun", K, "Warm guitars and bells, quiet"), ("Soundtrack From the Starcourt Mall", B, "Retro synths, relaxed"), ("Planeteer Reaction", B, "Slow and spacey")],
 "Groove": [("Hold on a Sec", B, "Old school funk"), ("Funkeriffic", K, "Cool, a little crime drama"), ("Downtown Boogie", B, "Smooth lounge"), ("Gotta Keep On Movin", B, "Odd night club"), ("Patron Saint of Heists", B, "Neon lights, fast car"), ("A Good Bass for Gambling", O, "Brushed drums, jazz guitar")],
 "Tender": [("Champ de tournesol", O, "Acoustic guitars, light"), ("Patience Party", K, "Soft guitars, sad"), ("Piano Magic Motive", K, "Sad piano"), ("Isolation Waltz", B, "Indie film, thoughtful")],
 "Funny": [("Managing Mischief", B, "Sneaking around"), ("Busybody", B, "Happily frantic")],
 "Big": [("Evil Incoming", K, "Dark strings, cinematic drums"), ("Honor Bound", B, "Before the battle"), ("Release the Hybrids", B, "Industrial, waits, then kicks in"), ("Shenzhen Nightlife", K, "Erhu in a club")],
 "8-bit": [("Bit Bit Loop", K, "Loud 8-bit party"), ("Hear What They Say", K, "8-bit triumph")],
}
import re
slug = lambda t: re.sub(r"\W+", "-", t.lower()).strip("-")
got = {t["slug"]: t for t in json.load(open(sys.argv[1]))}
out = []
for group, items in LIST.items():
    for title, by, words in items:
        t = got.pop(slug(title))
        out.append({"slug": t["slug"], "title": title, "by": by, "group": group, "words": words, "bpm": round(t["bpm"]), "ends": t["tail"] < .3, **{k: t[k] for k in ("start", "end", "lufs", "hits", "beats", "f")}})
assert not got, got.keys()
json.dump(out, open("public/sound-check/tracks.json", "w"), separators=(",", ":"))
print(len(out), "pieces")
with open("public/sound-check/music.txt", "w") as f:
    f.write("Music in Sound Check, https://anvolworks.com/sound-check\n\nEvery piece is CC0 1.0 (https://creativecommons.org/publicdomain/zero/1.0/): free for any use, also in ads, with no credit.\n"
            "They were published on freepd.com, whose own list marked each file CC0. The site closed in December 2025.\nIts last page: https://web.archive.org/web/20251208231549/https://freepd.com/\nIts files: https://archive.org/details/freepd\n\n")
    for t in out: f.write(f'"{t["title"]}" by {t["by"]}\n')
