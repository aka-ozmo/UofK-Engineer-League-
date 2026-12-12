// Shared Firebase app, with Analytics.
import { initializeApp } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-app.js';
import { getAnalytics, isSupported } from 'https://www.gstatic.com/firebasejs/13.4.0/firebase-analytics.js';

// These values identify the project and are not secrets.
const firebaseConfig = {
    apiKey: 'AIzaSyBWeY2JvEz_4xEozoeC_AQMYyg_PunWq04',
    authDomain: 'handasa-daouri.firebaseapp.com',
    projectId: 'handasa-daouri',
    storageBucket: 'handasa-daouri.firebasestorage.app',
    messagingSenderId: '912108284651',
    appId: '1:912108284651:web:f5f30d69ba263321e06cae',
    measurementId: 'G-KQHC5BL3VB'
};

export const app = initializeApp(firebaseConfig);
isSupported().then(ok => { if (ok) getAnalytics(app); });
