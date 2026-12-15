# Абай әлемі

Абай Құнанбайұлының қара сөздері мен өлеңдерін колледж студенттеріне оқытатын сайт.

Сайттағы мүмкіндіктер:
- Телефон нөмірі мен құпия сөз арқылы тіркелу.
- Жеке кабинет, ұпай мен деңгейлер.
- Үш коллекция: көлік, гүл, сәулет.
- Студенттер, топтар және мұғалімдер рейтингі.
- Тест.
- Әкімші беті.

**Технологиясы:** Node.js 18+, Express, SQLite (better-sqlite3). Сыртқы дерекқор серверін бөлек орнатудың қажеті жоқ: бүкіл дерек `storage/abai.db` деген бір файлда сақталады.

---

## 1. Серверге орнату (Ubuntu 22.04 / 24.04)

```bash
# Node.js 20 орнату
curl -fsSL https://deb.nodesource.com/setup_20.x | sudo -E bash -
sudo apt-get install -y nodejs nginx
sudo npm install -g pm2

# Сайтты көшіру (архивті серверге жүктеп, ашыңыз)
sudo mkdir -p /var/www/abai && sudo chown $USER /var/www/abai
cd /var/www/abai
unzip ~/abai-alemi.zip -d .
npm ci --omit=dev
```

## 2. Іске қосу

Әкімші болатын телефон нөмірін `ADMIN_PHONE` айнымалысына жазыңыз. Осы нөмірмен тіркелген адам автоматты түрде әкімші болады.

```bash
ADMIN_PHONE=+77001234567 PORT=3000 pm2 start server.js --name abai
pm2 save
pm2 startup   # сервер қайта қосылғанда сайт өзі іске қосылуы үшін
```

Әкімші рұқсатын кейін қосуға да болады (адам сайтта тіркелгеннен кейін):

```bash
npm run make-admin -- +77001234567
```

## 3. Nginx және домен

`/etc/nginx/sites-available/abai` файлына мынаны жазыңыз (`abai.kz` орнына өз доменіңізді қойыңыз):

```nginx
server {
    server_name abai.kz www.abai.kz;
    client_max_body_size 1m;
    location / {
        proxy_pass http://127.0.0.1:3000;
        proxy_set_header Host $host;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

```bash
sudo ln -s /etc/nginx/sites-available/abai /etc/nginx/sites-enabled/
sudo nginx -t && sudo systemctl reload nginx
# Тегін HTTPS сертификаты
sudo apt-get install -y certbot python3-certbot-nginx
sudo certbot --nginx -d abai.kz -d www.abai.kz
```

## 4. Сақтық көшірме

Дерекқордың бәрі бір файлда тұр. Оны күн сайын көшіріп отырыңыз:

```bash
mkdir -p ~/backup
(crontab -l; echo '0 3 * * * sqlite3 /var/www/abai/storage/abai.db ".backup /home/'$USER'/backup/abai-$(date +\%F).db"') | crontab -
```

(`sqlite3` болмаса, `sudo apt-get install -y sqlite3`.)

## 5. «Желсіз түнде жарық ай» әні

Рұқсаты бар жазбаны `public/audio/zhelsiz-tunde.mp3` деген атпен қойыңыз да, сайтты қайта қосыңыз (`pm2 restart abai`). Басты бетте ойнатқыш өзі пайда болады. Файл жоқ болса, ойнатқыш көрсетілмейді.

## 6. Мазмұн

| Файл | Ішіндегісі |
|---|---|
| `data/words.json` | 45 қара сөз |
| `data/poems.json` | Өлеңдер |
| `data/notes.json` | Әр мәтіннің негізгі ойы, сөздігі, сұрақтары, «Абай бүгін» бөлімі. Әкімші бұларды сайттың ішінде «Әкімші → Мазмұн» бетінде өңдей алады. Өңделгені дерекқорда сақталады. |
| `data/quiz.json` | Тест сұрақтары (`a`: дұрыс жауаптың реті, 0-ден бастап) |
| `data/quotes.json` | «Күннің сөзі» дәйексөздері |

Мәтіндер Уикидереккөз (wikisource.org) пен Уикипедиядан алынды. Абай шығармалары қоғамдық игілік. Түсіндірмелер мен сұрақтарды жасанды интеллект жазды, оларды мұғалім тексеріп, түзетуі керек.

## 7. Ұпай ережелері (`lib/game.js`)

| Әрекет | Ұпай |
|---|---|
| Қара сөзді оқу | +10 |
| Өлеңді оқу | +5 |
| Тесттегі ең жақсы нәтиже | әр дұрыс жауапқа +4 |
| Сайтқа кірген әр күн | +3 |
| Әр белгі | +15 |

Ұпайды тек сервер есептейді. Мәтінді «оқыдым» деп белгілеу үшін бетте белгілі бір уақыт болу керек: қара сөзге 20–90 секунд, өлеңге 10–45 секунд.

**Коллекция:** 20, 50, 90, 140, 200, 270, 350, 440, 540 және 650 ұпайда бір-бір зат ашылады.

## 8. Жаңарту

```bash
cd /var/www/abai && unzip -o ~/abai-alemi.zip -x 'storage/*' && npm ci --omit=dev && pm2 restart abai
```

`storage/` қапшығын ешқашан өшірмеңіз: пайдаланушылар мен ұпайлар сонда сақталады.
