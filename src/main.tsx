import React from 'react'
import ReactDOM from 'react-dom/client'
import App from './app/App'
import { setupPWA } from './lib/pwa'
import './styles/globals.css'

ReactDOM.createRoot(document.getElementById('root')!).render(
  <React.StrictMode>
    <App />
  </React.StrictMode>,
)

setupPWA()
