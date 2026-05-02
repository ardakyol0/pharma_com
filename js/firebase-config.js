// Firebase Configuration
// Pharma Zone Firebase Project Configuration

import { initializeApp } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-app.js';
import { getFirestore } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-firestore.js';
import { getFunctions } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-functions.js';
import { getAnalytics } from 'https://www.gstatic.com/firebasejs/10.7.1/firebase-analytics.js';

// Firebase configuration
const firebaseConfig = {
  apiKey: "AIzaSyCRNcEhVkX-FN1vfb39ZeTNHKQYQKmi0Z8",
  authDomain: "pharma-zone-362e6.firebaseapp.com",
  projectId: "pharma-zone-362e6",
  storageBucket: "pharma-zone-362e6.firebasestorage.app",
  messagingSenderId: "549751305743",
  appId: "1:549751305743:web:55c6dce371368e3189d57a",
  measurementId: "G-19YPR9RQJV"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);

// Initialize Firestore
export const db = getFirestore(app);

// Initialize Cloud Functions (europe-west3 region)
export const functions = getFunctions(app, 'europe-west3');

// Initialize Analytics (optional)
export const analytics = getAnalytics(app);

// Optionally use emulator for local development
// Uncomment the line below to use local emulator
// connectFunctionsEmulator(functions, "localhost", 5001);
