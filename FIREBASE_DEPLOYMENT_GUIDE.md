# Firebase Kurulum ve Deployment Rehberi

## Pharmazone Voting System - Detaylı Kurulum Adımları

Bu rehber, Pharmazone Voting System için Firebase'i nasıl kuracağınızı ve deploy edeceğinizi adım adım açıklar.

## 📋 İçindekiler

1. [Ön Gereksinimler](#ön-gereksinimler)
2. [Firebase Projesi Oluşturma](#firebase-projesi-oluşturma)
3. [Firestore Database Kurulumu](#firestore-database-kurulumu)
4. [Cloud Functions Kurulumu](#cloud-functions-kurulumu)
5. [Firebase Authentication Kurulumu](#firebase-authentication-kurulumu)
6. [Security Rules Kurulumu](#security-rules-kurulumu)
7. [Web Uygulamasını Yapılandırma](#web-uygulamasını-yapılandırma)
8. [Deployment](#deployment)
9. [Admin Kullanıcısı Ekleme](#admin-kullanıcısı-ekleme)
10. [Test ve Doğrulama](#test-ve-doğrulama)

---

## 🔧 Ön Gereksinimler

### Gerekli Yazılımlar

- **Node.js** (v18 veya üzeri) - [İndir](https://nodejs.org/)
- **npm** (Node.js ile birlikte gelir)
- **Firebase CLI** - Kurulum için: `npm install -g firebase-tools`
- **Git** (opsiyonel) - [İndir](https://git-scm.com/)

### Hesaplar

- **Google Hesabı** - Firebase için gerekli
- **Firebase Hesabı** - [console.firebase.google.com](https://console.firebase.google.com)

### Kurulum Kontrolü

Terminalde şu komutları çalıştırarak kurulumları kontrol edin:

```bash
node --version    # v18.0.0 veya üzeri olmalı
npm --version     # 9.0.0 veya üzeri olmalı
firebase --version # 12.0.0 veya üzeri olmalı
```

---

## 🚀 Firebase Projesi Oluşturma

### Adım 1: Firebase Console'a Giriş

1. [Firebase Console](https://console.firebase.google.com) adresine gidin
2. Google hesabınızla giriş yapın
3. "Add project" veya "Proje ekle" butonuna tıklayın

### Adım 2: Proje Ayarları

1. **Proje Adı**: `pharmazone-voting` (veya tercih ettiğiniz bir isim)
2. **Google Analytics**: İsteğe bağlı (önerilir)
3. **Analytics Hesabı**: Varsayılan veya yeni bir hesap oluşturun
4. "Create project" butonuna tıklayın (2-3 dakika sürebilir)

### Adım 3: Proje ID'sini Kaydedin

- Proje oluşturulduktan sonra, Project ID'yi not edin
- Örnek: `pharmazone-voting-a1b2c`
- Bu ID, yapılandırma dosyalarında kullanılacak

---

## 📊 Firestore Database Kurulumu

### Adım 1: Firestore'u Etkinleştir

1. Firebase Console'da projenizi açın
2. Sol menüden **"Build" > "Firestore Database"** seçin
3. **"Create database"** butonuna tıklayın

### Adım 2: Database Modu Seçimi

1. **Production mode** seçin (güvenlik için)
2. **"Next"** butonuna tıklayın

### Adım 3: Database Konumu

1. **Cloud Firestore location** seçin:
   - Türkiye için önerilen: `europe-west3 (Frankfurt)` veya `europe-west1 (Belgium)`
2. **"Enable"** butonuna tıklayın

### Adım 4: İlk Collection'ları Oluştur

Database oluşturulduktan sonra, ilk collection'ı oluşturun:

1. **"Start collection"** butonuna tıklayın
2. Collection ID: `metadata`
3. İlk dokümanı oluşturun:
   - Document ID: `system`
   - Fields:

     ```javascript
     totalVotes: 0 (number)
     totalUsers: 0 (number)
     totalRaffleParticipants: 0 (number)
     isVotingActive: true (boolean)
     votingStartDate: [timestamp - şimdiki zaman]
     lastUpdated: [timestamp - şimdiki zaman]
     ```

---

## ☁️ Cloud Functions Kurulumu

### Adım 1: Firebase CLI ile Giriş Yap

```bash
firebase login
```

Tarayıcıda açılan pencereden Google hesabınızla giriş yapın.

### Adım 2: Firebase Projesini Bağla

```bash
cd /path/to/pharmazone_web
firebase init
```

### Adım 3: Firebase Init Seçimleri

1. **Which Firebase features?**
   - ✅ Firestore
   - ✅ Functions
   - ✅ Hosting

2. **Select a default Firebase project:**
   - Oluşturduğunuz projeyi seçin (`pharmazone-voting`)

3. **Firestore Setup:**
   - Rules file: `firestore.rules` (enter)
   - Indexes file: `firestore.indexes.json` (enter)

4. **Functions Setup:**
   - Language: `JavaScript`
   - ESLint: `No` (isterseniz Yes)
   - Install dependencies: `Yes`

5. **Hosting Setup:**
   - Public directory: `.` (tüm dosyalar)
   - Single-page app: `No`
   - GitHub deployment: `No`

### Adım 4: Functions Bağımlılıklarını Yükle

```bash
cd functions
npm install
cd ..
```

### Adım 5: Functions'ı Deploy Et

```bash
firebase deploy --only functions
```

Bu komut şu fonksiyonları deploy eder:

- `submitVote` - Oy kaydetme
- `getResults` - Sonuçları alma
- `selectRaffleWinner` - Çekiliş yapma
- `getStatistics` - İstatistikler
- `exportVotes` - Oyları dışa aktarma

---

## 🔐 Firebase Authentication Kurulumu

### Adım 1: Authentication'ı Etkinleştir

1. Firebase Console'da **"Build" > "Authentication"** seçin
2. **"Get started"** butonuna tıklayın

### Adım 2: Sign-in Methodları

1. **"Sign-in method"** sekmesine geçin
2. **"Google"** provider'ı seçin
3. **"Enable"** toggle'ını açın
4. **Project support email** seçin
5. **"Save"** butonuna tıklayın

### Adım 3: Authorized Domains

1. **"Settings"** sekmesine geçin
2. **"Authorized domains"** bölümüne:
   - `localhost` (otomatik eklenir)
   - Kendi domain'inizi ekleyin (örn: `pharmazone.com`)

---

## 🔒 Security Rules Kurulumu

### Adım 1: Firestore Rules'u Deploy Et

Proje dizininde `firestore.rules` dosyası zaten mevcut. Deploy edin:

```bash
firebase deploy --only firestore:rules
```

### Adım 2: Rules'u Doğrula

Firebase Console'da **"Firestore Database" > "Rules"** sekmesine giderek rules'un doğru deploy edildiğini kontrol edin.

---

## 🌐 Web Uygulamasını Yapılandırma

### Adım 1: Firebase Config Bilgilerini Al

1. Firebase Console'da **"Project Overview"** (sol üst, dişli simgesi yanında)
2. **"Project settings"** seçin
3. Aşağı kaydırın, **"Your apps"** bölümünde **Web** ikonu (`</>`) tıklayın
4. **App nickname**: `Pharmazone Voting Web`
5. **"Register app"** tıklayın
6. **Firebase SDK snippet** bölümünde **"Config"** seçin
7. Config objesini kopyalayın

### Adım 2: Config Dosyasını Güncelle

`js/firebase-config.js` dosyasını açın ve placeholder değerleri kendi config'inizle değiştirin:

```javascript
const firebaseConfig = {
  apiKey: "AIzaSyXXXXXXXXXXXXXXXXXXXXXXXXXXXXXX",
  authDomain: "pharmazone-voting.firebaseapp.com",
  projectId: "pharmazone-voting",
  storageBucket: "pharmazone-voting.appspot.com",
  messagingSenderId: "123456789012",
  appId: "1:123456789012:web:abcdef123456"
};
```

### Adım 3: Değişiklikleri Kaydet

Dosyayı kaydedin ve git ile commit edin (opsiyonel):

```bash
git add js/firebase-config.js
git commit -m "Add Firebase configuration"
```

---

## 🚢 Deployment

### Option 1: Firebase Hosting (Önerilen)

#### Adım 1: Hosting'i Hazırla

```bash
firebase deploy --only hosting
```

#### Adım 2: URL'yi Al

Deploy tamamlandığında, şöyle bir çıktı göreceksiniz:

```text
Hosting URL: https://pharmazone-voting.web.app
```

#### Adım 3: Custom Domain (Opsiyonel)

Kendi domain'inizi eklemek için:

1. Firebase Console'da **"Hosting"** sekmesine gidin
2. **"Add custom domain"** tıklayın
3. Domain'inizi girin ve yönergeleri izleyin

### Option 2: Kendi Sunucunuzda Hosting

#### Gereksinimler

- Web sunucu (Apache, Nginx, vb.)
- HTTPS desteği (Let's Encrypt ile ücretsiz)

#### Adım 1: Dosyaları Kopyala

Tüm proje dosyalarını sunucunuza kopyalayın:

```bash
scp -r pharmazone_web/ user@yourserver.com:/var/www/pharmazone/
```

#### Adım 2: Web Server Yapılandırması

**Nginx Örneği:**

```nginx
server {
    listen 80;
    server_name pharmazone.com www.pharmazone.com;
    root /var/www/pharmazone;
    index index.html;

    location / {
        try_files $uri $uri/ =404;
    }

    # HTTPS redirect
    return 301 https://$server_name$request_uri;
}

server {
    listen 443 ssl http2;
    server_name pharmazone.com www.pharmazone.com;
    root /var/www/pharmazone;
    index index.html;

    ssl_certificate /etc/letsencrypt/live/pharmazone.com/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/pharmazone.com/privkey.pem;

    location / {
        try_files $uri $uri/ =404;
    }
}
```

---

## 👤 Admin Kullanıcısı Ekleme

Admin paneline erişim için kullanıcıları admin olarak işaretlemeniz gerekir.

### Adım 1: İlk Girişi Yap

1. `admin.html` sayfasına gidin
2. Google ile giriş yapın
3. UID'nizi not edin (Console'da görünecek veya Firebase Authentication'dan bakabilirsiniz)

### Adım 2: Firestore'da Admin Koleksiyonu Oluştur

1. Firebase Console > **Firestore Database**
2. **"Start collection"** > Collection ID: `admins`
3. İlk doküman:
   - **Document ID**: [Kendi User UID'niz]
   - **Fields**:

     ```javascript
     isAdmin: true (boolean)
     email: "yourmail@gmail.com" (string)
     addedAt: [timestamp - şimdiki zaman]
     ```

### Adım 3: Admin Erişimini Test Et

1. `admin.html` sayfasını yenileyin
2. Artık admin panelini görebilmeniz gerekir

### Başka Admin Eklemek İçin

Aynı şekilde `admins` koleksiyonuna yeni dokümanlar ekleyin.

---

## ✅ Test ve Doğrulama

### 1. Oy Kullanma Testi

1. `vote.html` sayfasına gidin
2. Kullanıcı adı ve email girin
3. Tüm soruları cevaplayın
4. "Oyu Gönder" butonuna tıklayın
5. Başarı mesajını kontrol edin

### 2. Database Kontrolü

Firebase Console'da:

1. **Firestore Database** açın
2. Şu koleksiyonların oluştuğunu kontrol edin:
   - `users` - Kullanıcı kaydı olmalı
   - `votes` - Oy kaydı olmalı
   - `results` - question1-8 dokümanları olmalı
   - `raffle_participants` - Email girilmişse kayıt olmalı
   - `metadata` - `system` dokümanında sayaçlar güncellenmiş olmalı

### 3. Admin Panel Testi

1. `admin.html` sayfasına gidin
2. Google ile giriş yapın
3. Sonuçların göründüğünü kontrol edin
4. "Çekiliş Yap" butonunu test edin
5. "Oyları Dışa Aktar" butonunu test edin

### 4. Cloud Functions Testi

Firebase Console'da **"Functions"** sekmesine gidin ve tüm fonksiyonların başarıyla deploy edildiğini kontrol edin:

- ✅ submitVote
- ✅ getResults
- ✅ selectRaffleWinner
- ✅ getStatistics
- ✅ exportVotes

### 5. Security Rules Testi

1. Firebase Console > **Firestore Database** > **Rules**
2. **"Rules playground"** sekmesine gidin
3. Test senaryoları:
   - `users/{username}` - read: ✅ allowed
   - `users/{username}` - write: ❌ denied
   - `votes/{voteId}` - read (without auth): ❌ denied
   - `results/{questionId}` - read: ✅ allowed

---

## 🔍 Sorun Giderme

### Cloud Functions Çalışmıyor

**Çözüm:**

```bash
firebase deploy --only functions
firebase functions:log
```

Logları kontrol edin ve hataları düzeltin.

### Admin Paneli Açılmıyor

**Kontrol Listesi:**

1. Firebase Authentication'da Google provider aktif mi?
2. `admins` koleksiyonunda kullanıcınız var mı?
3. Browser console'da hata var mı? (F12 > Console)

### Oy Gönderilemiyor

**Kontrol Listesi:**

1. Firebase config doğru mu? (`js/firebase-config.js`)
2. Cloud Functions deploy edildi mi?
3. Browser console'da hata mesajı var mı?

### CORS Hatası

**Çözüm:**
Firebase Hosting kullanın veya sunucunuzda CORS headers ekleyin.

---

## 📊 Database Yapısı Özeti

### Collections

#### `users`

Her kullanıcının bilgileri

```javascript
{
  username: "kullaniciadi",
  email: "email@example.com",
  hasVoted: true,
  votedAt: Timestamp,
  createdAt: Timestamp,
  ipAddress: "123.123.123.123"
}
```

#### `votes`

Her oy kaydı

```javascript
{
  username: "kullaniciadi",
  email: "email@example.com",
  question1: "Firma Adı",
  question2: "Firma Adı",
  // ... question3-8
  submittedAt: Timestamp,
  ipAddress: "123.123.123.123"
}
```

#### `results`

Her soru için sonuçlar (question1, question2, ... question8)

```javascript
{
  totalVotes: 150,
  firms: {
    "Firma A": 50,
    "Firma B": 30,
    // ...
  },
  lastUpdated: Timestamp
}
```

#### `raffle_participants`

Çekiliş katılımcıları

```javascript
{
  username: "kullaniciadi",
  email: "email@example.com",
  votedAt: Timestamp,
  isWinner: false,
  selectedAt: null
}
```

#### `metadata`

Sistem bilgileri (system dokümanı)

```javascript
{
  totalVotes: 150,
  totalUsers: 150,
  totalRaffleParticipants: 100,
  isVotingActive: true,
  votingStartDate: Timestamp,
  lastUpdated: Timestamp
}
```

#### `admins`

Admin kullanıcıları

```javascript
{
  isAdmin: true,
  email: "admin@example.com",
  addedAt: Timestamp
}
```

---

## 🎯 Sonraki Adımlar

### 1. Oylama Başlatma

- `metadata/system` dokümanında `isVotingActive: true` ayarlayın
- Voting URL'sini paylaşın

### 2. İzleme ve Analitik

- Firebase Console'dan günlük istatistikleri takip edin
- Admin panelden detaylı sonuçlara bakın

### 3. Oylama Kapatma

- `metadata/system` dokümanında `isVotingActive: false` ayarlayın
- `votingEndDate` alanını güncelleyin

### 4. Çekiliş Yapma

- Admin panelden "Çekiliş Yap" butonuna tıklayın
- Kazananı duyurun

### 5. Sonuçları Dışa Aktar

- Admin panelden "Oyları Dışa Aktar" ile CSV indir
- Analiz için kullanın

---

## 📞 Destek

### Dokümantasyon

- [Firebase Docs](https://firebase.google.com/docs)
- [Firestore Docs](https://firebase.google.com/docs/firestore)
- [Cloud Functions Docs](https://firebase.google.com/docs/functions)

### Proje Dosyaları

- `FIRESTORE_DATABASE_DESIGN.md` - Database yapısı detayları
- `firestore.rules` - Security rules
- `functions/index.js` - Cloud Functions kodları

---

## ✨ Tamamlandı

Firebase kurulumunuz başarıyla tamamlandı. Artık oylama sisteminiz kullanıma hazır!

🎉 **Başarılar!**
