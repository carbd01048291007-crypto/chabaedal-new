#!/usr/bin/env python3
"""페이지 조립 도구

src/ 폴더의 각 페이지 본문에 공통 틀(맨 위 메뉴, 바닥글, 오른쪽 버튼)을 씌워
저장소 맨 위에 완성된 .html 파일을 만듭니다.

사용법:  python3 tools/build.py

src/*.html 맨 첫 줄에는 아래처럼 페이지 정보를 적습니다.
<!-- {"title": "...", "description": "...", "image": "images/....jpg", "solid": false} -->
"""
import datetime
import hashlib
import json
import re
from pathlib import Path

# 홈페이지 인터넷 주소 (도메인을 연결하면 여기만 바꾸면 됩니다. 끝에 / 를 붙입니다)
SITE_URL = "https://carbd.co.kr/"
# 검색 사이트 소유 확인 코드 (첫 화면에만 들어감)
VERIFY_META = [
    '<meta name="naver-site-verification" content="f9bee062bcd7d4ef3f35fa09608c0f90f81c633f" />',
    '<meta name="google-site-verification" content="vkMYsgBJxBpbJi-aAqDKOglyRw3BR3xAOFf6o4mJWAw" />',
]
SHARE_IMAGE = "images/share.jpg"   # 카카오톡·문자 공유 미리보기 사진 (1200x630)

ROOT = Path(__file__).resolve().parent.parent
SRC = ROOT / "src"
LAYOUT = (ROOT / "tools" / "layout.html").read_text(encoding="utf-8")

MENU = [
    ("about.html", "회사 소개"),
    ("car.html", "승용차 탁송"),
    ("heavy.html", "대형·특장차 탁송"),
    ("driver.html", "대리운전·일일기사"),
    ("price.html", "요금"),
    ("cases.html", "진행사례"),
    ("recruit.html", "기사 모집"),
    ("faq.html", "자주 묻는 질문"),
    ("contact.html", "문의하기"),
]


def nav_html(current: str) -> str:
    items = []
    for href, label in MENU:
        cur = ' aria-current="page"' if href == current else ""
        items.append(f'        <li><a href="{href}"{cur}>{label}</a></li>')
    return "\n".join(items)


def business_jsonld() -> str:
    """업체 정보 코드: 구글·네이버·AI가 회사 정보를 정확히 알아듣게 하는 코드 (첫 화면에만 넣음)"""
    data = {
        "@context": "https://schema.org",
        "@type": "AutomotiveBusiness",
        "@id": SITE_URL + "#business",
        "name": "차배달탁송",
        "alternateName": "차배달탁송대리운전",
        "description": "승용차부터 버스·대형 화물차·특장차까지 전국 차량 탁송, 대리운전, 일일기사. 24시간 접수 1666-5879",
        "url": SITE_URL,
        "image": SITE_URL + SHARE_IMAGE,
        "logo": SITE_URL + "images/apple-touch-icon.png",
        "telephone": "+82-1666-5879",
        "priceRange": "20,000원~",
        "taxID": "215-14-30549",
        "founder": {"@type": "Person", "name": "서정연"},
        "address": {
            "@type": "PostalAddress",
            "streetAddress": "대화동 산업용재유통상가 B동 210호",
            "addressLocality": "대덕구",
            "addressRegion": "대전광역시",
            "addressCountry": "KR",
        },
        "areaServed": {"@type": "Country", "name": "대한민국"},
        "openingHoursSpecification": [{
            "@type": "OpeningHoursSpecification",
            "dayOfWeek": ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday", "Saturday", "Sunday"],
            "opens": "00:00",
            "closes": "23:59",
        }],
        "contactPoint": [
            {"@type": "ContactPoint", "telephone": "+82-1666-5879", "contactType": "customer service",
             "areaServed": "KR", "availableLanguage": "Korean", "hoursAvailable": "Mo-Su 00:00-23:59"},
            {"@type": "ContactPoint", "telephone": "+82-1599-5242", "contactType": "대리운전 접수",
             "areaServed": "KR", "availableLanguage": "Korean", "hoursAvailable": "Mo-Su 00:00-23:59"},
            {"@type": "ContactPoint", "telephone": "+82-10-4829-1007", "contactType": "sales",
             "areaServed": "KR", "availableLanguage": "Korean"},
        ],
        "sameAs": [
            "https://www.youtube.com/@%ED%83%81%EC%86%A1",
            "https://pf.kakao.com/_RxhTuxj",
        ],
        "hasOfferCatalog": {
            "@type": "OfferCatalog",
            "name": "차배달탁송 서비스",
            "itemListElement": [
                {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "승용차 탁송", "url": SITE_URL + "car.html"}},
                {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "대형·특장차 탁송", "url": SITE_URL + "heavy.html"}},
                {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "대리운전", "url": SITE_URL + "driver.html"}},
                {"@type": "Offer", "itemOffered": {"@type": "Service", "name": "일일기사", "url": SITE_URL + "driver.html"}},
            ],
        },
    }
    return '<script type="application/ld+json">\n' + json.dumps(data, ensure_ascii=False, indent=2) + "\n</script>"


def faq_jsonld(body: str) -> str:
    """자주 묻는 질문 코드: 페이지의 질문·답을 읽어 검색 사이트·AI가 알아보는 형식으로 만듦"""
    items = []
    for q, a in re.findall(r'<summary>(.*?)</summary>\s*<div class="faq-a">(.*?)</div>', body, re.S):
        text = re.sub(r"<a [^>]*>.*?</a>", "", a, flags=re.S)
        text = re.sub(r"</li>\s*<li>", " ", text)
        text = re.sub(r"<[^>]+>", " ", text)
        text = re.sub(r"\s+", " ", text).strip()
        items.append({"@type": "Question", "name": q.strip(),
                      "acceptedAnswer": {"@type": "Answer", "text": text}})
    data = {"@context": "https://schema.org", "@type": "FAQPage", "mainEntity": items}
    return '<script type="application/ld+json">\n' + json.dumps(data, ensure_ascii=False, indent=2) + "\n</script>"


# 옛 카페24 홈페이지 주소 → 새 페이지 (carbd.co.kr을 연결한 뒤 옛 주소로 들어와도 새 페이지로 이동)
REDIRECTS = {
    "shopinfo/company.html": "about.html",
    "shopinfo/send.html": "car.html",
    "shopinfo/service.html": "driver.html",
    "shopinfo/insu.html": "about.html",
    "shopinfo/gisa.html": "recruit.html",
    "board/gallery/list.html": "cases.html",
    "board/index.html": "faq.html",
    "board/온라인예약-견적문의/5/index.html": "contact.html",
}


def write_redirects() -> None:
    """옛 주소마다 새 페이지로 바로 넘겨주는 작은 페이지를 만듦"""
    for old, new in REDIRECTS.items():
        target = SITE_URL + new
        html = f"""<!doctype html>
<html lang="ko"><head><meta charset="utf-8">
<title>차배달탁송</title>
<meta name="robots" content="noindex">
<link rel="canonical" href="{target}">
<meta http-equiv="refresh" content="0; url={target}">
<script>location.replace({json.dumps(target)});</script>
</head><body><p><a href="{target}">차배달탁송 새 페이지로 이동합니다</a></p></body></html>
"""
        f = ROOT / old
        f.parent.mkdir(parents=True, exist_ok=True)
        f.write_text(html, encoding="utf-8")
    print("만듦: 옛 주소 연결", len(REDIRECTS), "개")


def write_robots() -> None:
    """검색 로봇 안내 파일 (carbd.co.kr 연결 후 효과가 있음)"""
    txt = "User-agent: *\nAllow: /\n\nSitemap: " + SITE_URL + "sitemap.xml\n"
    (ROOT / "robots.txt").write_text(txt, encoding="utf-8")
    print("만듦: robots.txt")


def write_sitemap(pages) -> None:
    """사이트맵: 검색 사이트에 페이지 목록을 알려주는 파일 (sitemap.xml)"""
    today = datetime.date.today().isoformat()
    order = ["index.html", "car.html", "heavy.html", "driver.html", "price.html",
             "cases.html", "about.html", "faq.html", "recruit.html", "contact.html", "privacy.html"]
    names = sorted((p.name for p in pages if p.name != "404.html"), key=lambda n: order.index(n) if n in order else 99)
    rows = []
    for n in names:
        loc = SITE_URL + ("" if n == "index.html" else n)
        pr = "1.0" if n == "index.html" else ("0.3" if n == "privacy.html" else "0.8")
        rows.append(f"  <url>\n    <loc>{loc}</loc>\n    <lastmod>{today}</lastmod>\n    <priority>{pr}</priority>\n  </url>")
    xml = '<?xml version="1.0" encoding="UTF-8"?>\n<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">\n' + "\n".join(rows) + "\n</urlset>\n"
    (ROOT / "sitemap.xml").write_text(xml, encoding="utf-8")
    print("만듦: sitemap.xml")


def build(page: Path) -> None:
    text = page.read_text(encoding="utf-8")
    m = re.match(r"\s*<!--\s*(\{.*?\})\s*-->\s*", text, re.S)
    if not m:
        raise SystemExit(f"{page.name}: 첫 줄에 페이지 정보가 없습니다")
    meta = json.loads(m.group(1))
    body = text[m.end():]
    html = (
        LAYOUT.replace("{{title}}", meta["title"])
        .replace("{{description}}", meta["description"])
        .replace("{{image}}", SITE_URL + meta.get("image", SHARE_IMAGE))
        .replace("{{url}}", SITE_URL + ("" if page.name == "index.html" else page.name))
        .replace("{{header_attr}}", " data-solid" if meta.get("solid") else "")
        .replace("{{nav}}", nav_html(page.name))
        .replace("{{verify}}", "\n".join(VERIFY_META) if page.name == "index.html" else "")
        .replace("{{jsonld}}", business_jsonld() if page.name == "index.html"
                 else faq_jsonld(body) if page.name == "faq.html" else "")
        .replace("{{scripts}}", "".join(f'\n<script src="{s}"></script>' for s in meta.get("scripts", [])))
        .replace("{{body}}", body.rstrip() + "\n")
    )
    # 디자인·동작 파일이 바뀌면 주소 뒤 버전이 바뀌어, 휴대폰·컴퓨터가 예전 파일을 쓰지 않게 함
    def bust(m):
        f = ROOT / m.group(2)
        v = hashlib.md5(f.read_bytes()).hexdigest()[:8] if f.exists() else "0"
        return f'{m.group(1)}="{m.group(2)}?v={v}"'
    html = re.sub(r'(href|src)="((?:css|js)/[^"?]+)"', bust, html)
    if page.name == "404.html":
        # 없는 주소는 어느 깊이에서 열려도 디자인·사진을 불러오도록 기본 주소를 지정
        html = html.replace("<head>", f'<head>\n<base href="{SITE_URL}">', 1)
    (ROOT / page.name).write_text(html, encoding="utf-8")
    print("만듦:", page.name)


if __name__ == "__main__":
    pages = sorted(SRC.glob("*.html"))
    for p in pages:
        build(p)
    write_sitemap(pages)
    write_redirects()
    write_robots()
