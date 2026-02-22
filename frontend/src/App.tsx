import { Routes, Route } from 'react-router-dom'
import Dashboard from './pages/Dashboard'
import ProductList from './pages/ProductList'
import TemplateList from './pages/TemplateList'
import ScriptGenerate from './pages/ScriptGenerate'
import VideoList from './pages/VideoList'
import BatchProcess from './pages/BatchProcess'
import PublishPage from './pages/PublishPage'
import AnalyticsPage from './pages/AnalyticsPage'
import Notification from './components/Notification'

function App() {
  return (
    <div className="min-h-screen bg-background">
      <Routes>
        <Route path="/" element={<Dashboard />} />
        <Route path="/products" element={<ProductList />} />
        <Route path="/templates" element={<TemplateList />} />
        <Route path="/scripts/generate" element={<ScriptGenerate />} />
        <Route path="/videos" element={<VideoList />} />
        <Route path="/batch" element={<BatchProcess />} />
        <Route path="/publish" element={<PublishPage />} />
        <Route path="/analytics" element={<AnalyticsPage />} />
      </Routes>
      <Notification />
    </div>
  )
}

export default App

