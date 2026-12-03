#!/usr/bin/env bash
# Отдаёт 410 Gone на мёртвые страницы старого PHP-сайта (*.php, /gallery/, /portfolio/).
# 02.12.2026 в Вебмастере 6 таких URL висели в поиске с 404 и давали замечание
# «у части страниц нет описания»; 410 убирает их из поиска быстрее, чем 404.
# Запуск с Мака (VPN выключен): bash scripts/nginx-gone-old-pages.sh
# Что делает: бэкап конфига → вставка блока перед location / → nginx -t → reload.
# Повторный запуск безопасен: если блок уже есть, ничего не меняет.
set -euo pipefail

ssh -o BatchMode=yes root@sntchat.ru 'bash -s' <<'REMOTE'
set -euo pipefail
CONF=/etc/nginx/sites-available/kor-nil
BAK=/root/kor-nil-nginx.bak-$(date +%F-%H%M)
cp "$CONF" "$BAK"
echo "бэкап: $BAK"

python3 - "$CONF" <<'PY'
import sys
p = sys.argv[1]
s = open(p).read()
if "nginx-gone-old-pages" in s:
    print("блок 410 уже есть — ничего не меняю")
    sys.exit(0)
anchor = "    location / {"
assert s.count(anchor) == 1, "якорь location / не уникален"
block = """    # Мёртвые страницы старого PHP-сайта — 410 Gone, чтобы Яндекс быстрее убрал их из поиска
    # (scripts/nginx-gone-old-pages.sh в репо сайта)
    location ~ ^/(?:.+\\.php|gallery(/|$)|portfolio(/|$)) {
        return 410;
    }

""" + anchor
open(p, "w").write(s.replace(anchor, block))
print("блок добавлен")
PY

if nginx -t; then
  systemctl reload nginx
  echo "nginx перезагружен"
else
  cp "$BAK" "$CONF"
  echo "nginx -t не прошёл — конфиг возвращён из бэкапа" >&2
  exit 1
fi
REMOTE

echo "--- проверка ---"
ssh -o BatchMode=yes root@sntchat.ru '
  for u in about.php cart.php bots.php gallery/ portfolio/ portfolio/photographer.php; do
    curl -s -o /dev/null -w "/$u → %{http_code}\n" "https://kor-nil.ru/$u"
  done
  for u in "" tools/ contact/ sitemap.xml; do
    curl -s -o /dev/null -w "/$u → %{http_code}\n" "https://kor-nil.ru/$u"
  done'
