import React from "react";
import ReactDOM from "react-dom/client";
import {
  BrowserRouter as Router,
  Routes,
  Route,
  Navigate,
} from "react-router-dom";
import "./index.css";
import App from "./App";
import RouteGuard from "./components/RouteGuard";
import reportWebVitals from "./reportWebVitals";
import LoginPage from "./pages/LoginPage";
import DrawingPage from "./pages/DrawingPage";
import ReviewPage from "./pages/ReviewPage";
import GalleryPage from "./pages/GalleryPage";
import RegisterPage from "./pages/RegisterPage";
import { AuthProvider } from "./contexts/authContext";
import SceneSelectorPage from "./pages/SceneSelectorPage";
import SceneAreaSelector from "./pages/SceneAreaSelectorPage";
import DrawOrGalleryPage from "./pages/DrawOrGalleryPage";
import DisplayPage from "./pages/DisplayPage";
import EmailVerification from "./pages/EmailVerificationPage";
import MyDrawingPage from "./pages/MyDrawingPage";
import AcknowledgePage from "./pages/AcknowledgePage";

const root = ReactDOM.createRoot(document.getElementById("root"));
root.render(
  <React.StrictMode>
    <AuthProvider>
      <Router>
        <Routes>
          <Route path="/" element={<App />} />
          <Route path="login" element={<LoginPage />} />
          <Route
            path="drawing"
            element={
              <RouteGuard>
                <DrawingPage />
              </RouteGuard>
            }
          />
          <Route
            path="review"
            element={
              <RouteGuard>
                <ReviewPage />
              </RouteGuard>
            }
          />
          <Route
            path="gallery"
            element={
              <RouteGuard>
                <GalleryPage />
              </RouteGuard>
            }
          />
          <Route path="register" element={<RegisterPage />} />
          <Route
            path="SceneSelect"
            element={
              <RouteGuard>
                <SceneSelectorPage />
              </RouteGuard>
            }
          />
          <Route
            path="SceneAreaSelect"
            element={
              <RouteGuard>
                <SceneAreaSelector />
              </RouteGuard>
            }
          />
          <Route
            path="selection"
            element={
              <RouteGuard>
                <DrawOrGalleryPage />
              </RouteGuard>
            }
          />
          <Route
            path="display"
            element={
              <RouteGuard>
                <DisplayPage />
              </RouteGuard>
            }
          />
          <Route path="verification" element={<EmailVerification />} />
          <Route
            path="myDrawing"
            element={
              <RouteGuard>
                <MyDrawingPage />
              </RouteGuard>
            }
          />
          <Route path="acknowledge" element={<AcknowledgePage />} />
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </Router>
    </AuthProvider>
  </React.StrictMode>,
);

// If you want to start measuring performance in your app, pass a function
// to log results (for example: reportWebVitals(console.log))
// or send to an analytics endpoint. Learn more: https://bit.ly/CRA-vitals
reportWebVitals();
