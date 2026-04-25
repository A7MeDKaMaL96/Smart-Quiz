# QuizForge — مولّد اختبارات بالذكاء الاصطناعي من ملفات PDF

تطبيق full-stack يسمح للمستخدم برفع بنوك أسئلة PDF، يستخرج الأسئلة عن طريق Google Gemini، 
ويولّد اختبارات قابلة للتخصيص.

## التقنيات المستخدمة

- **Frontend**: React 18 + Vite + Tailwind CSS v4 + lucide-react icons
- **Backend**: Node.js + Express + MySQL2
- **Authentication**: JWT + bcrypt
- **AI**: Google Gemini API (free tier)
- **File uploads**: Multer
- **PDF parsing**: pdf-parse

## بنية المشروع

```
quizforge/
├── frontend/                 # React + Vite SPA
│   ├── src/
│   ├── package.json
│   └── .env.example
├── backend/                  # Express + MySQL API
│   ├── src/
│   ├── uploads/             # PDFs المرفوعة (يتم إنشاؤه تلقائياً)
│   ├── package.json
│   └── .env.example
├── database.sql             # MySQL schema
└── README.md
```

---

## خطوات التشغيل

### 1️⃣ المتطلبات

- Node.js 18 أو أحدث: https://nodejs.org
- MySQL Server 8.0 أو أحدث: https://dev.mysql.com/downloads/mysql/
- (اختياري) MySQL Workbench لإدارة الداتابيز بسهولة

### 2️⃣ إعداد قاعدة البيانات (MySQL)

```bash
# ادخل على MySQL
mysql -u root -p

# نفّذ ملف الـ schema
SOURCE database.sql;

# أو من الـ terminal مباشرة:
mysql -u root -p < database.sql
```

ده هينشئ database اسمها `quizforge` وفيها كل الجداول.

### 3️⃣ احصل على Gemini API Key (مجاني)

1. روح: https://aistudio.google.com/app/apikey
2. سجّل دخول بـ Google
3. اضغط "Create API Key"
4. انسخ المفتاح

### 4️⃣ شغّل الـ Backend

```bash
cd backend
npm install

# انسخ ملف الـ env واملاه
cp .env.example .env
```

افتح `backend/.env` وعدّل القيم:

```env
PORT=4000
JWT_SECRET=any-long-random-string-here
DB_HOST=localhost
DB_PORT=3306
DB_USER=root
DB_PASSWORD=your_mysql_password
DB_NAME=quizforge
GEMINI_API_KEY=your_gemini_key_here
```

شغّله:

```bash
npm run dev
```

هيشتغل على: http://localhost:4000

### 5️⃣ شغّل الـ Frontend

في terminal تاني:

```bash
cd frontend
npm install

cp .env.example .env
```

`frontend/.env` بالقيمة دي:

```env
VITE_API_URL=http://localhost:4000
```

شغّله:

```bash
npm run dev
```

افتح: http://localhost:5173

---

## الاستخدام

1. اعمل حساب جديد من صفحة Sign up
2. ارفع PDF فيه أسئلة
3. استنى لما الـ AI يستخرج الأسئلة
4. اعمل quiz من البنك
5. اختبر نفسك واتفرّج على نتيجتك

---

## استكشاف الأخطاء

**"Cannot connect to database"**: تأكد إن MySQL شغّال وإن بيانات `.env` صح.

**"Extraction failed"**: تأكد من `GEMINI_API_KEY`. ولو الـ PDF كبير جداً قسّمه.

**"CORS error"**: تأكد إن الـ backend شغّال على نفس الـ port المكتوب في `VITE_API_URL`.

**صفحة بيضا**: شيك على console المتصفح (F12) واتأكد إن الـ backend شغّال.

---

## للـ deployment (production)

- **Frontend**: `npm run build` ثم ارفع `dist/` على أي static host (Vercel, Netlify, …)
- **Backend**: ارفعه على VPS أو Railway/Render، وضع MySQL على PlanetScale/Railway
- غيّر `JWT_SECRET` لقيمة جديدة قوية في الـ production
