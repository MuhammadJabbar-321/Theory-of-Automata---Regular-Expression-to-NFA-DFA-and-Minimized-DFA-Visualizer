import { Link, Route, Routes } from 'react-router-dom'
import Layout from './components/Layout'
import Dashboard from './pages/Dashboard'
import DfaPage from './pages/DfaPage'
import MinimizationPage from './pages/MinimizationPage'
import NfaPage from './pages/NfaPage'
import RegexInput from './pages/RegexInput'
import ReportPage from './pages/ReportPage'
import Simulator from './pages/Simulator'
import TablesPage from './pages/TablesPage'
import TheoryPage from './pages/TheoryPage'
import Visualizer from './pages/Visualizer'

function NotFound() {
  return (
    <div className="card p-10 text-center">
      <h1 className="h2">Page not found</h1>
      <p className="muted mt-1">That address does not exist in Automata Studio.</p>
      <Link to="/" className="btn-primary mt-4">Back to dashboard</Link>
    </div>
  )
}

export default function App() {
  return (
    <Routes>
      <Route element={<Layout />}>
        <Route index element={<Dashboard />} />
        <Route path="regex" element={<RegexInput />} />
        <Route path="nfa" element={<NfaPage />} />
        <Route path="dfa" element={<DfaPage />} />
        <Route path="minimization" element={<MinimizationPage />} />
        <Route path="visualizer" element={<Visualizer />} />
        <Route path="simulator" element={<Simulator />} />
        <Route path="tables" element={<TablesPage />} />
        <Route path="theory" element={<TheoryPage />} />
        <Route path="report" element={<ReportPage />} />
        <Route path="*" element={<NotFound />} />
      </Route>
    </Routes>
  )
}
