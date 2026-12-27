import { StrictMode } from 'react'
import { createRoot } from 'react-dom/client'
import { BrowserRouter } from 'react-router-dom'
import { App } from './App'
import { repositoryFor } from './data/httpRepository'
import './index.css'
import { ReportsProvider } from './state/ReportsProvider'

const repository = repositoryFor(window.location.search)

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <ReportsProvider repository={repository}>
      <BrowserRouter>
        <App />
      </BrowserRouter>
    </ReportsProvider>
  </StrictMode>,
)
