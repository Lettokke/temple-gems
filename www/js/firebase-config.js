(function (global) {
  "use strict";

  // Paste your Firebase Web App config from Firebase Console -> Project settings
  // -> Your apps (Web) -> SDK setup and configuration.
  // Firebase Web config keys are public client identifiers (NOT private secrets);
  // access is enforced by firestore.rules + Anonymous Authentication.
  // Leave apiKey empty to run cleanly in local/offline leaderboard mode.
  global.TEMPLE_GEMS_FIREBASE_CONFIG = {
    enabled: false,
    apiKey: "",
    authDomain: "",
    projectId: "",
    storageBucket: "",
    messagingSenderId: "",
    appId: ""
  };
})(window);
