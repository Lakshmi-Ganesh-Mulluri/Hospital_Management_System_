// src/main.jsx
import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './App.jsx'
import { initFrontendSentry } from './config/sentry.js'
import { loadPlausibleScript } from './utils/analytics.js'
import './index.css'

initFrontendSentry()
loadPlausibleScript()

ReactDOM.createRoot(document.getElementById('root')).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)
