import React from "react";
import ReactDOM from "react-dom/client";
import { HashRouter, Navigate, Outlet, Route, Routes } from "react-router-dom";
import { getSession } from "./api";
import Navbar from "./pages/Navbar";
import { Login, Signup } from "./pages/Auth";
import Dashboard from "./pages/Dashboard";
import Repo from "./pages/Repo";
import Profile from "./pages/Profile";
import "./index.css";

const Private = () =>
  getSession() ? (
    <>
      <Navbar />
      <Outlet />
    </>
  ) : (
    <Navigate to="/login" replace />
  );

ReactDOM.createRoot(document.getElementById("root")).render(
  <HashRouter>
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/signup" element={<Signup />} />
      <Route element={<Private />}>
        <Route path="/" element={<Dashboard />} />
        <Route path="/repo/:id" element={<Repo />} />
        <Route path="/u/:username" element={<Profile />} />
      </Route>
      <Route path="*" element={<Navigate to="/" replace />} />
    </Routes>
  </HashRouter>
);
