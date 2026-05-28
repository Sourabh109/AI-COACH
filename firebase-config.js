// ============================================================
//  FitAI — Firebase Configuration
//  If you have Firebase: replace the values below
//  If you don't have Firebase yet: app runs in DEMO MODE automatically
// ============================================================

const _fbValues = {
  apiKey:            "YOUR_API_KEY",
  authDomain:        "YOUR_PROJECT_ID.firebaseapp.com",
  projectId:         "YOUR_PROJECT_ID",
  storageBucket:     "YOUR_PROJECT_ID.appspot.com",
  messagingSenderId: "YOUR_MESSAGING_SENDER_ID",
  appId:             "YOUR_APP_ID"
};

// Auto-detect if placeholders are still present → switch to Demo Mode
const _isConfigured = !Object.values(_fbValues).some(v => v.includes('YOUR_'));

window.FITAI_DEMO_MODE = !_isConfigured;

if (_isConfigured) {
  try {
    firebase.initializeApp(_fbValues);
    console.log('[FitAI] Firebase initialized ✅');
  } catch(e) {
    window.FITAI_DEMO_MODE = true;
    console.warn('[FitAI] Firebase init failed → Demo Mode', e.message);
  }
} else {
  console.log('[FitAI] No Firebase config → Demo Mode ✅');
}
