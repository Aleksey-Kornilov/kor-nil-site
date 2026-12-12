#!/usr/bin/env bash
# AVIF-отдача kor-nil.ru: браузеру с Accept: image/avif nginx отдаёт .avif (если файл есть),
# остальным — исходный png/jpg/webp. .avif генерирует scripts/build-avif.mjs, файлы живут
# рядом с оригиналами в src/assets/images и едут на сервер с сайтом.
#
# ⚠️ Грабли две. 1) «if» внутри location затирает $1..$9 (capture-переменные) — поэтому сначала
# «set $base $1», а само решение принимает map ($http_accept → суффикс), без if с регулярками.
# 2) try_files с переменной "/$1$suf" молча не сработал (второй заход через rewrite ... last —
# рабочий паттерн; .avif отдаёт общий статический location, файла нет → 404 только для
# avif-браузеров — поэтому build-avif.mjs --check перед каждым деплоем картинок).
#
# Запуск с Мака (VPN выключен): bash scripts/nginx-avif.sh
# Повторный запуск безопасен: если map уже есть, ничего не меняет.
set -euo pipefail

ssh -o BatchMode=yes root@sntchat.ru 'bash -s' <<'REMOTE'
set -euo pipefail
CONF=/etc/nginx/sites-available/kor-nil
BAK=/root/kor-nil-nginx.bak-avif-$(date +%F-%H%M)
cp "$CONF" "$BAK"
echo "бэкап: $BAK"

python3 - "$CONF" <<'PY'
import re, sys
p = sys.argv[1]
s = open(p).read()
if "map $http_accept $avif_suf" in s:
    print("AVIF-блок уже есть — ничего не меняю")
    sys.exit(0)

m = re.search(r'^    location ~\* \\\.\((?:webp\|)?(?:avif\|)?png\|jpg', s, re.M)
assert m, "не нашёл location статики"
static = m.start()

mapa = ('# AVIF по Accept (scripts/nginx-avif.sh в репо сайта)\n'
        'map $http_accept $avif_suf {\n'
        '    default "";\n'
        '    "~*image/avif" ".avif";\n'
        '}\n\n')
first_server = s.index("server {")
s = s[:first_server] + mapa + s[first_server:]

block = ('    # AVIF по Accept: умеет avif → .avif рядом, иначе исходник.\n'
         '    # Без «if» с регулярками — nginx затирает $1..$9 внутри if.\n'
         '    location ~* ^/(assets/.+)\\.(png|jpe?g|webp)$ {\n'
         '        set $avif_base $1;\n'
         '        add_header Vary Accept;\n'
         '        expires 30d;\n'
         '        if ($avif_suf != "") { rewrite ^ /$avif_base.avif last; }\n'
         '        try_files $uri =404;\n'
         '    }\n\n')
s = s[:static] + block + s[static:]
if "(webp|avif|" not in s:
    s = s.replace("(webp|png|jpg|jpeg|svg|ico|mp4|pdf|woff2|glb)$", "(webp|avif|png|jpg|jpeg|svg|ico|mp4|pdf|woff2|glb)$", 1)
open(p, "w").write(s)
print("map и блок вставлены")
PY

nginx -t && systemctl reload nginx && echo "nginx перезагружен"
REMOTE

echo "проверки:"
echo "  png + Accept avif → $(curl -s -o /dev/null -w '%{content_type}' -H 'Accept: image/avif' https://kor-nil.ru/assets/images/og-default.png)"
echo "  png без avif     → $(curl -s -o /dev/null -w '%{content_type}' https://kor-nil.ru/assets/images/og-default.png)"
echo "  webp + Accept    → $(curl -s -o /dev/null -w '%{content_type}' -H 'Accept: image/avif' https://kor-nil.ru/assets/images/raboty/kuhnya-3d-960.webp)"
