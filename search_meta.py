"""Language pairs, social cards and machine-readable facts derived from visible CUSTOS pages."""

import json
from html import escape
from urllib.parse import urlsplit
from xml.etree import ElementTree as ET


def public_base(url):
    """Use one HTTPS origin and preserve the repository path when hosted below the domain root."""
    if not url:
        return ""
    parsed = urlsplit(url)
    if (not url.startswith("https://") or not parsed.hostname or parsed.username is not None
            or parsed.port == 0 or parsed.netloc.endswith(":") or "//" in parsed.path
            or any(c in url for c in '\\<>\r\n\t "?#%') or any(ord(c) < 32 for c in url)
            or any(part in (".", "..") for part in parsed.path.split("/"))):
        raise ValueError("SITE_URL must be an HTTPS address with an optional site path.")
    return url.rstrip("/")


def address(base, language, route):
    return f"{base}/{language}/" + (route + "/" if route else "")


def translations(base, route, languages):
    links = {lang: address(base, lang, route) for lang in languages}
    # The unqualified site entry point also opens Russian.
    return {**links, "x-default": links["ru"]}


def sitemap(base, languages, routes):
    namespace = "http://www.w3.org/1999/xhtml"
    ET.register_namespace("xhtml", namespace)
    root = ET.Element("urlset", xmlns="http://www.sitemaps.org/schemas/sitemap/0.9")
    for lang in languages:
        for route in routes:
            page = ET.SubElement(root, "url")
            ET.SubElement(page, "loc").text = address(base, lang, route)
            for other, url in translations(base, route, languages).items():
                ET.SubElement(page, f"{{{namespace}}}link", rel="alternate", hreflang=other, href=url)
    return ET.tostring(root, encoding="utf-8", xml_declaration=True)


def plain(value):
    return " ".join(value.replace("**", "").replace("`", "").split())


def navigation(page, title):
    """Use the same hierarchy for breadcrumbs and for their structured representation."""
    if not page.route:
        return []
    parts = [("", "CUSTOS")]
    if "/" in page.route:
        parent = page.route.split("/", 1)[0]
        parts.append((parent, plain(type(page)(page.lang, parent).meta()[0])))
    parts.append((page.route, plain(title)))
    return parts


def breadcrumb(page, trail):
    links = [f'<li><a href="{escape(page.link(route))}">{escape(name)}</a></li>' for route, name in trail[:-1]]
    links.append(f'<li aria-current="page">{escape(trail[-1][1])}</li>')
    label = page.t("Путь к странице", "Breadcrumb")
    return f'<nav class="wrap site-trail" aria-label="{label}"><ol>{"".join(links)}</ol></nav>'


def metadata(page, base, title, summary, image, languages, repo, trail):
    if not base:
        return '<meta name="robots" content="noindex">'
    links = translations(base, page.route, languages)
    canonical = links[page.lang]
    cover = f"{base}/assets/social/{image}-{page.lang}.png"
    web = address(base, page.lang, "")
    site_id = web + "#site"
    webpage = {
        "@type": "WebPage", "@id": canonical + "#page", "url": canonical, "name": plain(title),
        "description": plain(summary), "inLanguage": page.lang,
        "isPartOf": {"@id": site_id}, "image": cover,
    }
    nodes = [{"@type": "WebSite", "name": "CUSTOS", "url": web, "inLanguage": page.lang, "@id": site_id}, webpage]
    if not page.route:
        # The free desktop product is offered now. No release number, reviews or availability for 2.0 are inferred.
        download = address(base, page.lang, "downloads")
        nodes.append({
            "@type": "SoftwareApplication", "@id": web + "#software", "name": "CUSTOS",
            "url": web, "applicationCategory": "UtilitiesApplication", "description": plain(summary),
            "operatingSystem": ["Windows", "macOS", "Linux"], "isAccessibleForFree": True,
            "license": repo + "/blob/main/LICENSE", "downloadUrl": download,
            "offers": {"@type": "Offer", "price": "0", "priceCurrency": "USD", "url": download},
        })
        webpage["mainEntity"] = {"@id": web + "#software"}
    if trail:
        webpage["breadcrumb"] = {"@id": canonical + "#trail"}
        nodes.append({
            "@type": "BreadcrumbList", "@id": canonical + "#trail",
            "itemListElement": [
                {"@type": "ListItem", "position": position, "name": name, "item": address(base, page.lang, route)}
                for position, (route, name) in enumerate(trail, 1)
            ],
        })
    payload = json.dumps({"@context": "https://schema.org", "@graph": nodes}, ensure_ascii=False, separators=(",", ":"))
    payload = payload.replace("<", "\\u003c").replace(">", "\\u003e").replace("&", "\\u0026")
    alt = escape(plain(title) + " · CUSTOS")
    meta = [
        f'<link rel="canonical" href="{escape(canonical)}">',
        f'<meta property="og:url" content="{escape(canonical)}">',
        f'<meta property="og:image" content="{escape(cover)}">',
        '<meta property="og:image:width" content="1200"><meta property="og:image:height" content="630">',
        f'<meta property="og:image:alt" content="{alt}">',
        f'<meta property="og:locale:alternate" content="{page.t("en_US", "ru_RU")}">',
        '<meta name="twitter:card" content="summary_large_image">',
        f'<meta name="twitter:image" content="{escape(cover)}">',
        f'<meta name="twitter:image:alt" content="{alt}">',
        '<meta name="robots" content="max-image-preview:large">',
    ]
    meta.extend(f'<link rel="alternate" hreflang="{lang}" href="{escape(url)}">' for lang, url in links.items())
    meta.append(f'<script type="application/ld+json">{payload}</script>')
    return "\n".join(meta)
