import React, { lazy, Suspense } from 'react'
import ReactDOM from 'react-dom/client'
import App from './App'
import './styles.css'

const AdminApp = lazy(() => import('./AdminApp'))

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    {window.location.pathname.includes('/admin') || window.location.hash.replace(/^#/, '').startsWith('/admin')
      ? (
        <Suspense fallback={<main>Loading administrator…</main>}>
          <AdminApp />
        </Suspense>
      )
      : <App />}
  </React.StrictMode>,
)
