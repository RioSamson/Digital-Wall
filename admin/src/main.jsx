// src/main.jsx
import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App.jsx";
import { initializeSession } from "./firebaseConfig";
import "./index.css";

initializeSession().then(() => ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <App />
    </BrowserRouter>
  </React.StrictMode>
)).catch(() => { document.getElementById("root").textContent = "Unable to start the local dashboard. Check that the local Firebase services are running."; });
