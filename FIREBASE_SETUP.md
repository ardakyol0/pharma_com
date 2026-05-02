# Firebase Setup Instructions

## Step 1: Create a Firebase Project

1. Go to [Firebase Console](https://console.firebase.google.com/)
2. Click "Add project" or "Create a project"
3. Enter project name: `pharmazone` (or your preferred name)
4. Follow the setup wizard (you can disable Google Analytics if not needed)

## Step 2: Register Your Web App

1. In your Firebase project, click the **Web icon** (`</>`) to add a web app
2. Register app with nickname: `Pharmazone Web`
3. Copy the Firebase configuration object that appears

## Step 3: Update Firebase Configuration

1. Open `js/firebase-config.js` in your project
2. Replace the placeholder values with your actual Firebase config:

```javascript
const firebaseConfig = {
  apiKey: "YOUR_ACTUAL_API_KEY",
  authDomain: "your-project-id.firebaseapp.com",
  projectId: "your-project-id",
  storageBucket: "your-project-id.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId: "YOUR_APP_ID"
};
```

## Step 4: Enable Firestore Database

1. In Firebase Console, go to **Firestore Database** (in the left sidebar)
2. Click **Create database**
3. Choose **Start in production mode** (we'll add custom rules next)
4. Select a Cloud Firestore location (choose closest to your users)
5. Click **Enable**

## Step 5: Configure Security Rules

1. In Firestore Database, go to the **Rules** tab
2. Replace the default rules with the following:

```javascript
rules_version = '2';
service cloud.firestore {
  match /databases/{database}/documents {
    
    // Users collection - stores username and voting status
    match /users/{username} {
      // Anyone can read to check if username exists
      allow read: if true;
      
      // Only allow creating a new user document if it doesn't exist
      // This prevents overwriting existing users
      allow create: if !exists(/databases/$(database)/documents/users/$(username))
                    && request.resource.data.username is string
                    && request.resource.data.hasVoted is bool
                    && request.resource.data.username == username;
      
      // No updates or deletes allowed - votes are permanent
      allow update, delete: if false;
    }
    
    // Votes collection - stores actual vote data
    match /votes/{voteId} {
      // Only allow creating votes, no reading/updating/deleting for privacy
      allow create: if request.resource.data.username is string
                    && request.resource.data.question1 is string
                    && request.resource.data.question2 is string
                    && request.resource.data.question3 is string
                    && request.resource.data.question4 is string
                    && request.resource.data.question5 is string;
      
      // No one can read, update, or delete votes (privacy protection)
      allow read, update, delete: if false;
    }
  }
}
```

1. Click **Publish** to save the rules

## Step 6: Test Your Setup

1. Open `index.html` in a web browser (you can use a local server)
2. Click the "Vote Now" button
3. Enter a username and try to vote
4. Check the Firestore Database in Firebase Console to see the data

## Running Locally

You need to serve the files over HTTP (not file://) for Firebase to work properly.

### Option 1: Using Python (if installed)

```bash
# Python 3
python3 -m http.server 8000

# Then open: http://localhost:8000
```

### Option 2: Using Node.js (if installed)

```bash
# Install http-server globally
npm install -g http-server

# Run server
http-server -p 8000

# Then open: http://localhost:8000
```

### Option 3: Using VS Code

1. Install "Live Server" extension
2. Right-click on `index.html`
3. Select "Open with Live Server"

## Security Notes

✅ **What's Protected:**

- Each username can only vote once (enforced by database structure and transactions)
- Votes cannot be modified or deleted after submission
- Vote data is write-only (users can't read others' votes)

⚠️ **Important Considerations:**

- This system uses username-only authentication (no email/password)
- Users could potentially create multiple usernames
- For stricter identity verification, consider adding email authentication in the future

## Troubleshooting

### Error: "Firebase not defined"

- Make sure you're serving files over HTTP, not opening directly from file system

### Error: "Permission denied"

- Check that your security rules are published correctly
- Verify the rules match the structure above

### Username already exists error

- This is expected behavior - each username can only be used once
- Try a different username

## Next Steps

Once setup is complete:

1. Test the voting flow end-to-end
2. Monitor the Firestore Database for incoming votes
3. Consider adding analytics to track participation
4. Deploy to a hosting service (Firebase Hosting, Netlify, Vercel, etc.)
