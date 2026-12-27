import { Route, Routes } from 'react-router-dom'
import { Layout } from './components/Layout'
import { CommodityPage } from './pages/CommodityPage'
import { ComparePage } from './pages/ComparePage'
import { DashboardPage } from './pages/DashboardPage'
import { GuidePage } from './pages/GuidePage'
import { MapPage } from './pages/MapPage'
import { NotFoundPage } from './pages/NotFoundPage'
import { ReportPage } from './pages/ReportPage'

export function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<DashboardPage />} />
        <Route path="compare" element={<ComparePage />} />
        <Route path="commodities/:commodityId" element={<CommodityPage />} />
        <Route path="map" element={<MapPage />} />
        <Route path="report" element={<ReportPage />} />
        <Route path="guide" element={<GuidePage />} />
        <Route path="*" element={<NotFoundPage />} />
      </Route>
    </Routes>
  )
}
