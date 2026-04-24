import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { useEffect, useState } from 'react'
import { supabase } from './lib/supabase'
import ViewerPage from './pages/ViewerPage'
import DashboardPage from './pages/DashboardPage'
import LoginPage from './pages/LoginPage'
import OverlayPage from './pages/OverlayPage'
import StreamerPage from './pages/StreamerPage'
import AdminPage from './pages/AdminPage'

function ProtectedRoute({ children }) {
  const [session, setSession] = useState(undefined)

  useEffect(() => {
    supabase.auth.getSession().then(({ data: { session } }) => setSession(session))
    const { data: { subscription } } = supabase.auth.onAuthStateChange((_event, session) => {
      setSession(session)
    })
    return () => subscription.unsubscribe()
  }, [])

  if (session === undefined) {
    return (
      <div className="min-h-screen flex items-center justify-center" style={{ background: 'var(--bg-base)' }}>
        <div style={{ color: 'var(--text-3)', fontSize: 14 }}>Loading...</div>
      </div>
    )
  }
  if (!session) return <Navigate to="/login" replace />
  return children
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        {/* Static routes — must come before the dynamic /:username catch */}
        <Route path="/login"     element={<LoginPage />} />
        <Route path="/admin"     element={<AdminPage />} />
        <Route path="/dashboard" element={<ProtectedRoute><DashboardPage /></ProtectedRoute>} />
        <Route path="/streamer" element={<ProtectedRoute><StreamerPage /></ProtectedRoute>} />
        <Route path="/overlay"   element={<OverlayPage />} />

        {/* Viewer page: one URL per streamer  e.g. /john_streamer */}
        <Route path="/:username" element={<ViewerPage />} />

        {/* Root → login */}
        <Route path="/" element={<Navigate to="/login" replace />} />
      </Routes>
    </BrowserRouter>
  )
}
