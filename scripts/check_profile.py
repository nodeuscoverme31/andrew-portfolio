"""Проверка структуры публичного профиля и локальных ресурсов."""
import json
from pathlib import Path
from urllib.parse import urlparse
from html.parser import HTMLParser

root = Path(__file__).resolve().parents[1]
profile = json.loads((root / "profile.json").read_text(encoding="utf-8"))
def nonempty(value):
    return isinstance(value, str) and bool(value.strip())
for key in ("name", "role", "intro", "about"):
    assert nonempty(profile[key]), key
assert isinstance(profile["sections"], list) and profile["sections"]
for section in profile["sections"]:
    assert nonempty(section["title"])
    assert isinstance(section["cards"], list) and section["cards"]
    for card in section["cards"]:
        assert nonempty(card["title"])
        for key in ("subtitle", "description"):
            if key in card:
                assert nonempty(card[key])
        for key in ("items", "tags"):
            if key in card:
                assert isinstance(card[key], list) and all(map(nonempty, card[key]))
assert profile["contacts"]
for contact in profile["contacts"]:
    assert nonempty(contact["label"])
    url = urlparse(contact["url"])
    assert url.scheme == "https" and url.netloc and not url.username
class Resources(HTMLParser):
    def handle_starttag(self, tag, attrs):
        values = dict(attrs)
        for key in ("src", "href"):
            value = values.get(key, "")
            if value.startswith("./"):
                assert (root / value).is_file(), value
Resources().feed((root / "index.html").read_text(encoding="utf-8"))
print("Profile and local resources: PASS")
