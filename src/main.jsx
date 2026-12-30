import React from "react";
import ReactDOM from "react-dom/client";
import { BrowserRouter } from "react-router-dom";
import App from "./App";
import { AppProvider } from "./context/AppContext";
import { AcademicProvider } from "./context/AcademicContext";
import "./index.css";

ReactDOM.createRoot(document.getElementById("root")).render(
  <React.StrictMode>
    <BrowserRouter>
      <AppProvider>
        <AcademicProvider>
          <App />
        </AcademicProvider>
      </AppProvider>
    </BrowserRouter>
  </React.StrictMode>
);
