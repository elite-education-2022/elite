// Firebase Configuration & Initialization Module
import { initializeApp } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-app.js";
import { getDatabase, ref, set, get, remove, onValue, push } from "https://www.gstatic.com/firebasejs/10.12.0/firebase-database.js";

const firebaseConfig = {
  apiKey: "AIzaSyBOp8vSZggO4uiQ-yspQ8WcHRT4mgNUdoE",
  authDomain: "elite-education-3203e.firebaseapp.com",
  databaseURL: "https://elite-education-3203e-default-rtdb.firebaseio.com",
  projectId: "elite-education-3203e",
  storageBucket: "elite-education-3203e.firebasestorage.app",
  messagingSenderId: "187237924446",
  appId: "1:187237924446:web:d3841e6f1191df8f1a7ecf"
};

// Initialize Firebase
const app = initializeApp(firebaseConfig);
const db = getDatabase(app);

export {
  db,
  ref,
  set,
  get,
  remove,
  onValue,
  push
};
