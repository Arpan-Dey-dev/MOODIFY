import { BrowserRouter as Router, Routes, Route, Navigate } from 'react-router-dom';
import Login from './pages/Login';
import Dashboard from './pages/Dashboard';
import MoodAnalytics from './pages/MoodAnalytics';

function App() {
  return (
    <Router>
      <div className="min-h-screen bg-dark-200 text-slate-100 flex flex-col font-sans selection:bg-primary/30 relative overflow-hidden">
        {/* Abstract background ambient elements */}
        <div className="absolute top-[-10%] left-[-10%] w-[40%] h-[40%] rounded-full bg-primary/20 blur-[120px] pointer-events-none" />
        <div className="absolute bottom-[-10%] right-[-10%] w-[50%] h-[50%] rounded-full bg-accent/10 blur-[150px] pointer-events-none" />
        
        <Routes>
          <Route path="/" element={<Navigate to="/login" replace />} />
          <Route path="/login" element={<Login />} />
          <Route path="/chat" element={<Dashboard />} />
          <Route path="/analytics" element={<MoodAnalytics />} />
        </Routes>
      </div>
    </Router>
  );
}

export default App;
