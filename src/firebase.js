import { initializeApp } from "firebase/app";
import { getDatabase } from "firebase/database";

const firebaseConfig = {
  apiKey: "AIzaSyDdFRW_Oj-DHmR1l7Gq96XeJzcZs0AO2n4",
  databaseURL: "https://smartparking123-a1d34-default-rtdb.asia-southeast1.firebasedatabase.app/",
};

const app = initializeApp(firebaseConfig);

export const database = getDatabase(app);