# -*- coding: utf-8 -*-
"""Uygulamanın takım listesini siteye taşır: assets/teams.json (Ara 2026).

NEDEN: Sitede favori takım var. Ziyaretçi bugün oynamayan takımını da
("fene" → Fenerbahçe) ekleyebilsin ve sitenin takımı tanıması uygulamayla
aynı olsun diye kaynak tek: mac-hatirlatici/constants/teams.ts. Uygulamaya
takım ya da takma ad eklenince site bir sonraki derlemede kendiliğinden alır.

NASIL: teams.ts'deki TEAMS dizisi JS nesne literali. Yorumlar atılır,
anahtarlar tırnaklanır, ast.literal_eval ile okunur. Çekme ya da okuma
başarısız olursa eski teams.json yerinde kalır; derleme durmaz.
"""
import ast, json, os, urllib.request

KOK = os.path.dirname(os.path.abspath(__file__))
HEDEF = os.path.join(KOK, "assets", "teams.json")
URL = "https://raw.githubusercontent.com/seslitespih/mac-hatirlatici/main/constants/teams.ts"
DILLER = ("en", "tr", "de", "es", "fr", "it", "pt", "ar")
SABIT = {"true": "True", "false": "False", "null": "None", "undefined": "None"}


def _pythona(metin):
    """JS literalini Python literaline çevir: yorumları at, anahtarları tırnakla."""
    out, i, n = [], 0, len(metin)
    while i < n:
        c = metin[i]
        if c in "'\"":
            j = i + 1
            while metin[j] != c:
                j += 2 if metin[j] == "\\" else 1
            out.append(metin[i:j + 1])
            i = j + 1
        elif metin.startswith("//", i):
            i = metin.find("\n", i)
            i = n if i < 0 else i
        elif metin.startswith("/*", i):
            i = metin.index("*/", i) + 2
        elif c.isalpha() or c == "_":
            j = i
            while j < n and (metin[j].isalnum() or metin[j] == "_"):
                j += 1
            kelime = metin[i:j]
            k = j
            while k < n and metin[k] in " \t":
                k += 1
            onceki = "".join(out).rstrip()[-1:]
            if k < n and metin[k] == ":" and onceki in ("{", ","):
                out.append('"%s"' % kelime)
            else:
                out.append(SABIT.get(kelime, kelime))
            i = j
        else:
            out.append(c)
            i += 1
    return "".join(out)


def _oku(ts):
    bas = ts.index("export const TEAMS")
    bas = ts.index("[", ts.index("=", bas))
    son = ts.index("\n];", bas) + 2
    return ast.literal_eval(_pythona(ts[bas:son]))


def _sikistir(takimlar):
    """Sitenin ihtiyacı kadarı: kimlik, ad, farklı olan yerel adlar, takma adlar, dal."""
    out = []
    for t in takimlar:
        ad = t["name"]
        k = {"i": t["id"], "n": ad}
        yerel = {l: v for l, v in (t.get("nameLocal") or {}).items() if l in DILLER and v and v != ad}
        if yerel:
            k["l"] = yerel
        if t.get("aliases"):
            k["a"] = t["aliases"]
        if t.get("sport") and t["sport"] != "football":
            k["s"] = t["sport"]
        out.append(k)
    return out


def guncelle():
    """teams.json'u yenile. Döner: kısa durum metni (derleme çıktısına yazılır)."""
    try:
        ts = urllib.request.urlopen(URL, timeout=20).read().decode("utf-8")
        takimlar = _oku(ts)
        if len(takimlar) < 100 or not all("id" in t and "name" in t for t in takimlar):
            raise ValueError("liste beklenmedik: %d kayit" % len(takimlar))
        veri = json.dumps(_sikistir(takimlar), ensure_ascii=False, separators=(",", ":"))
        with open(HEDEF, "w", encoding="utf-8") as f:
            f.write(veri)
        return "teams.json: %d takim" % len(takimlar)
    except Exception as e:
        durum = "eski dosya kaldi" if os.path.exists(HEDEF) else "DOSYA YOK"
        return "teams.json GUNCELLENEMEDI (%s): %s" % (durum, e)


if __name__ == "__main__":
    print(guncelle())
