# 🎯 Pharmazone Voting Platform - Firebase Edition

8 soruluk oylama sistemi ile firmaları değerlendirin ve çekiliş kazanın! Firebase backend ile güvenli ve ölçeklenebilir sistem.

## 🏗️ Sistem Mimarisi

```
┌─────────────────────────────────────────────────────────────┐
│                    KULLANICILAR                              │
│  vote.html (Oylama)    |    admin.html (Sonuçlar)           │
└──────────┬──────────────────────────┬─────────────────────────┘
           │                          │
           ▼                          ▼
    ┌──────────────┐          ┌──────────────┐
    │  Firebase    │          │  Firebase    │
    │  Functions   │          │  Auth        │
    │              │          │  (Google)    │
    └──────┬───────┘          └──────┬───────┘
           │                          │
           ▼                          ▼
    ┌─────────────────────────────────────────┐
    │        Firestore Database               │
    ├─────────────────────────────────────────┤
    │  users/                                 │
    │  votes/                                 │
    │  results/ (question1-8)                 │
    │  raffle_participants/                   │
    │  metadata/                              │
    │  admins/                                │
    └─────────────────────────────────────────┘
           │
           ▼
    ┌──────────────┐
    │  Security    │
    │  Rules       │
    └──────────────┘

Veri Akışı:
1. Kullanıcı oy kullanır → Cloud Function (submitVote)
2. Transaction ile atomik işlem → Firestore'a kayıt
3. Admin panel → Cloud Functions (getResults, getStatistics)
4. Security Rules → Tüm erişimleri kontrol eder
```

## ✨ Özellikler

### Kullanıcı Tarafı

- 🎨 Modern ve kullanıcı dostu arayüz
- 🔒 Her kullanıcı adı sadece 1 kez oy kullanabilir
- 📧 E-posta ile çekiliş katılımı
- 📱 Tam responsive tasarım
- ✅ Gerçek zamanlı validasyon
- 📊 İlerleme göstergesi

### Admin Tarafı

- 🎯 Detaylı sonuç sayfası
- 🏆 Soru bazlı ve genel sıralama
- 🎓 Çekiliş sistemi
- 📊 Gerçek zamanlı istatistikler
- 💾 CSV export
- 🔐 Google Authentication ile güvenli giriş

### Backend (Firebase)

- ☁️ Firestore Database
- ⚡ Cloud Functions
- 🔐 Firebase Authentication
- 🛡️ Security Rules
- 📈 Scalable mimari

## 🚀 Hızlı Başlangıç

### Option 1: Demo Mode (No Setup Required)

The application comes with demo mode enabled by default, which uses browser localStorage instead of Firebase.

1. **Start a local server:**

   ```bash
   # Using Python 3
   python3 -m http.server 8000
   
   # Or using Node.js http-server
   npx http-server -p 8000
   ```

2. **Open in browser:**
   - Navigate to `http://localhost:8000`
   - Click "Vote Now"
   - Enter a username and vote!

3. **Data Storage:**
   - All data stored in browser localStorage
   - Persists across page refreshes
   - Unique to your browser only

4. **Clear Demo Data (Console):**

   ```javascript
   demoMode.clearData()
   ```

### Option 2: Production Mode with Firebase

For production use with real cloud database:

1. **Firebase Setup:**
   - Follow [FIREBASE_SETUP.md](FIREBASE_SETUP.md) for detailed instructions
   - Create Firebase project and Firestore database
   - Configure security rules

2. **Configure Application:**
   - Update `js/firebase-config.js` with your Firebase credentials
   - Set `isEnabled: false` in `js/demo-mode.js`

3. **Deploy:**
   - Upload to any static hosting service
   - Or use Firebase Hosting

## How It Works

### Landing Page

- **Hero Section**: Eye-catching gradient background with main title
- **About Us**: Information about the platform
- **Our Purpose**: Mission and values
- **Contact**: Social media links
- **Fixed Vote Button**: Always accessible in bottom-right corner

### Voting Flow

1. **Username Entry**
   - User enters a unique username (3-20 characters)
   - System checks if username exists
   - System checks if username has already voted
   - Validation prevents duplicate voting

2. **Voting Interface**
   - 5 questions with multiple company options
   - Clean card-based layout
   - Submit button enabled only when all questions answered
   - Visual feedback for selected options

3. **Vote Submission**
   - Firebase transaction ensures atomicity
   - Creates user document with `hasVoted: true`
   - Creates vote document with answers
   - Success confirmation displayed

### Security

**Strict Username Enforcement:**

- Each username represents one unique user
- Once a username votes, it cannot vote again
- Firebase security rules prevent data manipulation
- Transactions prevent race conditions

**Database Structure:**

## 📁 Project Structure

pharmazone_web/
├── index.html              # Landing page
├── vote.html               # Voting interface
├── css/
│   └── styles.css          # Design system and styles
├── js/
│   ├── firebase-config.js  # Firebase initialization
│   ├── demo-mode.js        # Demo mode (localStorage)
│   ├── landing.js          # Landing page animations
│   └── voting.js           # Voting logic
├── FIREBASE_SETUP.md       # Firebase configuration guide
└── README.md               # This file

## 🎯 How It Works

### Demo Mode vs Production Mode

**Demo Mode (Default):**

- Uses browser localStorage
- No Firebase required
- Perfect for testing and development
- Data persists only in your browser
- Toggle: `demoMode.isEnabled = true` in `js/demo-mode.js`

**Production Mode:**

- Uses Firebase Firestore
- Real-time cloud database
- Accessible from anywhere
- Professional data persistence
- Toggle: `demoMode.isEnabled = false` in `js/demo-mode.js`

### Landing Page Features

- **Hero Section**: Eye-catching gradient background
- **About Us**: Platform information
- **Our Purpose**: Mission and values
- **Contact**: Social media links
- **Fixed Vote Button**: Always accessible in bottom-right corner

### Voting Process

1. **Username Entry**
   - Enter unique username (3-20 characters, alphanumeric + _ -)
   - System checks if username has already voted
   - Validation prevents duplicate voting

2. **Voting Interface**
   - 5 questions with multiple company options
   - Clean card-based layout
   - Submit button enabled only when all questions answered
   - Visual feedback for selected options
   - Back button to return to home

3. **Vote Submission**
   - Atomic transaction ensures data integrity
   - Creates user document with `hasVoted: true`
   - Creates vote document with answers
   - Success confirmation displayed

### Security Features

**Strict Username Enforcement:**

- Each username can vote only once
- Duplicate voting prevented at multiple levels
- Firebase security rules (production mode)
- Local validation (demo mode)

**Database Structure (Production Mode):**

**Users Collection:**

```javascript
{
  username: "john_doe",
  hasVoted: true,
  votedAt: Timestamp,
  createdAt: Timestamp
}
```

**Votes Collection:**

```javascript
{
  username: "john_doe",
  question1: "Company A",
  question2: "Company B",
  question3: "Company C",
  question4: "Company A",
  question5: "Company B",
  submittedAt: Timestamp
}
```

## 🛠️ Technologies Used

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES6 Modules)
- **Backend**: Firebase Firestore (optional)
- **Local Storage**: Demo mode fallback
- **Fonts**: Google Fonts (Inter)
- **Icons**: Font Awesome, Custom SVG
- **Design**: CSS Variables, Gradients, Animations

## 🌐 Browser Support

- ✅ Chrome (latest)
- ✅ Firefox (latest)
- ✅ Safari (latest)
- ✅ Edge (latest)
- ✅ Mobile browsers

## 🚀 Deployment

Deploy to any static hosting service:

- **Firebase Hosting**: `firebase deploy`
- **Netlify**: Drag and drop
- **Vercel**: Connect Git repository
- **GitHub Pages**: Enable in repository settings

## 🎨 Customization

### Update Questions

Edit [vote.html](vote.html) and modify the question cards:

1. Update question text
2. Update company options  
3. Keep `name` attribute consistent (question1-5)
4. Update validation in `voting.js` if adding/removing questions

### Change Colors

Edit [css/styles.css](css/styles.css) CSS variables:

```css
:root {
  --primary-start: #4F46E5;
  --primary-end: #7C3AED;
  --accent: #A78BFA;
  --success: #10B981;
  --error: #EF4444;
}
```

### Update Social Links

Edit [index.html](index.html) Contact section `href` attributes.

## 🐛 Troubleshooting

**Vote not submitting:**

- Check if demo mode banner is visible
- Open browser console for error messages
- Verify all questions are answered
- Try clearing demo data: `demoMode.clearData()`

**Firebase errors:**

- Ensure `demoMode.isEnabled = false`
- Verify Firebase config in `firebase-config.js`
- Check Firebase console for project status
- Review security rules in Firestore

## 📝 License

This project is open source and available for use.

## 💬 Support

For questions or issues, reach out via social media links on the landing page.
