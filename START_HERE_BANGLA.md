# Legal Copilot — শুরু করার গাইড (Windows / PowerShell)

এই branch-এর prototype version হলো **v0.6.0**। এতে React/Vite frontend, FastAPI backend, SQLite database, user authentication, lawyer directory demo, private question history, document text assistant, সীমিত Bangla legal Q&A, admin source management এবং legal preparation tools আছে।

সম্পূর্ণ feature scope, API list, privacy design, admin setup, limitations এবং test checklist দেখতে [PROJECT_DOCUMENTATION_v0.6.md](./PROJECT_DOCUMENTATION_v0.6.md) পড়ো।

## ১) Project folder

VS Code-এ project root folder open করো। উদাহরণ:

```powershell
cd "D:\8 semester\Software Engineering Design Capstone Project\legal_copilot_starter\legal_copilot_starter"
```

## ২) Backend চালু করো

প্রথম terminal-এ:

```powershell
cd backend
py -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install --upgrade pip
pip install -r requirements.txt
uvicorn app.main:app --reload
```

Virtual environment আগে থেকেই থাকলে আবার `py -m venv .venv` চালানোর দরকার নেই; activate করে server চালাও।

PowerShell activation block করলে current terminal-এ:

```powershell
Set-ExecutionPolicy -Scope Process -ExecutionPolicy Bypass
.\.venv\Scripts\Activate.ps1
```

Browser-এ check:
- Backend: http://127.0.0.1:8000
- Swagger API documentation: http://127.0.0.1:8000/docs
- Health check: http://127.0.0.1:8000/api/health

Backend terminal বন্ধ কোরো না।

## ৩) Frontend চালু করো

দ্বিতীয় terminal-এ project root থেকে:

```powershell
cd frontend
npm install
npm run dev
```

Terminal-এ যে URL দেখাবে (সাধারণত http://localhost:5173), সেটি browser-এ খোলো। Frontend server আগে থেকেই চালু থাকলে নতুন করে আরেকটি Vite server চালাবে না; existing tab refresh করো।

## ৪) Document Assistant, Bangla Q&A ও Admin Panel

### Document Assistant
- আগে একটি disposable test account দিয়ে sign in করো।
- PDF, DOCX অথবা TXT file (সর্বোচ্চ ৫ MB) upload করো।
- এটি extracted overview, key text points এবং কয়েকটি keyword review prompt দেখাবে।
- ফাইল application database বা permanent document storage-এ রাখা হয় না। Upload parser request চলাকালে temporary spool storage ব্যবহার করতে পারে; request শেষে application এটি retain করে না।
- Scanned PDF/OCR, AI legal review বা legal risk score নেই। Real confidential client document upload কোরো না।

### Bangla Legal Q&A
- Q&A box-এ supported lease-law বিষয়ে বাংলা প্রশ্ন লিখতে পারো।
- Bangla matching একটি ছোট curated vocabulary এবং prewritten Bangla note ব্যবহার করে।
- এটি general-purpose Bangla AI assistant বা LLM নয়; corpus এখনও Transfer of Property Act, 1882-এর নির্বাচিত lease provisions-এ সীমিত।

### Admin Panel
1. Backend চালুর আগে backend/.env-এ একটি unique ADMIN_EMAIL এবং কমপক্ষে ১২-character ADMIN_PASSWORD যোগ করো। Optional ADMIN_FULL_NAME-ও দেওয়া যায়।
2. Public registration দিয়ে admin role পাওয়া যায় না; .env configuration থেকেই first admin account তৈরি হয়।
3. Backend restart করে ওই admin credentials দিয়ে sign in করো।
4. Sidebar-এ Admin Panel দেখা গেলে supplementary source add, edit এবং deactivate করতে পারবে। Test করার সময় কেবল clearly labelled কাল্পনিক source ব্যবহার করো।
5. Existing normal user email-কে admin email হিসেবে ব্যবহার কোরো না; আগে থেকে regular account থাকলে নতুন unique email বেছে নাও।

.env কখনো GitHub-এ push কোরো না। নতুন machine setup-এর জন্য backend/.env.example reference হিসেবে ব্যবহার করো; নিজের random SECRET_KEY তৈরি করে বসাতে হবে।

## ৫) Forgot Password: Email OTP চালু করা

Login page-এ **Forgot password?** চাপলে email OTP flow চালু হবে। এটি কাজ করার জন্য SMTP email configuration লাগবে।

1. `backend/.env` ফাইল VS Code-এ খোলো। আগের `SECRET_KEY`, admin email বা admin password মুছবে না।
2. নিচের SMTP settings নিজের email provider অনুযায়ী যোগ করো। Gmail ব্যবহার করলে Google Account-এ 2-Step Verification চালু করে একটি App Password তৈরি করতে হবে। Normal Gmail password ব্যবহার করবে না।

```ini
SMTP_HOST=smtp.gmail.com
SMTP_PORT=587
SMTP_USERNAME=your-email@gmail.com
SMTP_PASSWORD=your-google-app-password
SMTP_FROM_EMAIL=your-email@gmail.com
SMTP_USE_TLS=true
SMTP_USE_SSL=false
OTP_EXPIRY_MINUTES=10
OTP_RESEND_COOLDOWN_SECONDS=60
```

3. `SMTP_PASSWORD`-এ App Password বসাবে; এই value কাউকে পাঠাবে না এবং GitHub-এ commit করবে না।
4. Backend terminal-এ `Ctrl + C` দিয়ে server বন্ধ করে আবার `uvicorn app.main:app --reload` চালাও।
5. Website reload করে **Forgot password?** চাপো। Email দাও, inbox/spam থেকে ৬ সংখ্যার OTP নাও, verify করো, তারপর নতুন password set করো।

OTP default-ভাবে ১০ মিনিটে expire হয়, সর্বোচ্চ ৫ বার ভুল code দেওয়া যায় এবং code একবারই ব্যবহার করা যায়। Email service configure না থাকলে Forgot Password request সফল হবে না।

## ৫) নতুন feature কীভাবে check করবে

1. **Check backend** চাপো; Connected দেখানো উচিত।
2. **Find a lawyer** section-এ sample profile load হওয়া উচিত।
3. Expertise, district, mode এবং maximum sample fee দিয়ে filter test করো।
4. সর্বোচ্চ তিনটি demo profile compare করো।
5. **My private question history** থেকে disposable account register/sign in করো।
6. Signed-in অবস্থায় legal question submit করলে সেটি নিজের history-তে save হওয়ার কথা।
7. একটি history item delete করো, তারপর test account-এর data দিয়ে Delete all পরীক্ষা করো।
8. Sign out করে অন্য disposable user দিয়ে sign in করে আগের user-এর history দেখা যায় কি না যাচাই করো—দেখা যাওয়ার কথা নয়।
9. Legal issue navigator, glossary এবং consultation checklist ব্যবহার করে দেখো।
10. Legal corpus-এর বাইরে প্রশ্ন করলে insufficient-source response আসা উচিত।

## ৬) API endpoint

- `POST /api/auth/register` — account তৈরি
- `POST /api/auth/login` — login / JWT
- `POST /api/auth/forgot-password` — reset OTP email request
- `POST /api/auth/verify-reset-otp` — verify reset OTP
- `POST /api/auth/reset-password` — set new password with verified reset token
- `GET /api/auth/me` — current user
- `GET /api/lawyers` — lawyer directory search/filter
- `GET /api/lawyers/{lawyer_id}` — একটি profile
- `POST /api/history` — নিজের history save
- `GET /api/history` — নিজের history দেখা
- `DELETE /api/history/{history_id}` — নিজের একটি record delete
- `DELETE /api/history` — নিজের সব history delete
- `POST /api/questions/ask` — English or limited Bangla curated legal-source retrieval
- `POST /api/documents/analyze` — authenticated PDF/DOCX/TXT in-memory text review
- `GET /api/admin/sources` — admin-only list of supplementary sources
- `POST /api/admin/sources` — admin-only add a supplementary source
- `PUT /api/admin/sources/{source_id}` — admin-only edit a supplementary source
- `DELETE /api/admin/sources/{source_id}` — admin-only deactivate a supplementary source

API request/response দেখতে http://127.0.0.1:8000/docs খোলো।

## ৭) গুরুত্বপূর্ণ সতর্কতা

- Lawyer profiles ও fee সম্পূর্ণ fictional demo data; বাস্তব lawyer, credential, market fee বা available appointment হিসেবে দেখাবে না।
- Lawyer booking/payment এখনো implemented নয়।
- Q&A এখন keyword retrieval + curated source summary; সীমিত Bangla term mapping ও stored Bangla notes আছে, কিন্তু LLM-generated answer বা vector RAG নয়।
- Document assistant-এর output extractive ও keyword-based; এটি AI legal review নয়। Scanned PDF OCR নেই।
- Admin Panel শুধু database-এ যোগ করা supplementary source entry manage করে; bundled JSON corpus read-only।
- Legal corpus ছোট; এটি সম্পূর্ণ Bangladesh law database নয়।
- Real client secret, password, OTP, NID বা sensitive legal documents এই academic prototype-এ দেবে না।
- `.env`, `.venv`, `node_modules`, এবং SQLite `.db` file GitHub-এ push করবে না।
- সব feature local machine-এ test করার পরই presentation-এ verified বলবে।

## ৮) Production build check

Frontend terminal থেকে:

```powershell
npm run build
```

Document assistant, Bangla Q&A এবং Admin Panel-এর নতুন flow local machine-এ validate করার পরই presentation-এ verified বলবে। Detailed manual QA checklist ও architecture: [PROJECT_DOCUMENTATION_v0.6.md](./PROJECT_DOCUMENTATION_v0.6.md)
