import React from 'react';
import { Routes, Route } from 'react-router-dom';
import Navbar from './components/Navbar';
import Footer from './components/Footer';
import ToastContainer from './components/ToastContainer';
import ProtectedRoute from './components/ProtectedRoute';

import LandingPage from './pages/landing/LandingPage';
import NotesExplorer from './pages/notes/NotesExplorer';
import NoteDetail from './pages/notes/NoteDetail';
import NoteUpload from './pages/notes/NoteUpload';
import CoursesCatalog from './pages/courses/CoursesCatalog';
import StudyHub from './pages/tools/StudyHub';
import Dashboard from './pages/dashboard/Dashboard';
import Login from './pages/auth/Login';
import Register from './pages/auth/Register';

export const App = () => {
  return (
    <div style={{ display: 'flex', flexDirection: 'column', minHeight: '100vh' }}>
      <Navbar />
      <main style={{ flex: 1 }}>
        <Routes>
          <Route path="/" element={<LandingPage />} />
          <Route path="/notes" element={<NotesExplorer />} />
          <Route path="/notes/:id" element={<NoteDetail />} />
          <Route path="/courses" element={<CoursesCatalog />} />
          <Route path="/study-hub" element={<StudyHub />} />
          <Route path="/login" element={<Login />} />
          <Route path="/register" element={<Register />} />

          {/* Protected Routes */}
          <Route
            path="/upload"
            element={
              <ProtectedRoute>
                <NoteUpload />
              </ProtectedRoute>
            }
          />
          <Route
            path="/dashboard"
            element={
              <ProtectedRoute>
                <Dashboard />
              </ProtectedRoute>
            }
          />
        </Routes>
      </main>
      <Footer />
      <ToastContainer />
    </div>
  );
};

export default App;
