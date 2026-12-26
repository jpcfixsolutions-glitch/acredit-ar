import { createRoot } from 'react-dom/client'
import { QueryClient, QueryClientProvider } from '@tanstack/react-query'
import { BrowserRouter } from 'react-router'
import App, { Pages } from './app/App'
import './styles/theme.css'
const content = import.meta.env.LOCAL_REVIEW ? (
  <QueryClientProvider client={new QueryClient()}>
    <App />
  </QueryClientProvider>
) : (
  <Pages catalog={{ events: [] }} />
)
createRoot(document.getElementById('root')!).render(<BrowserRouter>{content}</BrowserRouter>)
