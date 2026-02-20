import { BrowserRouter, Routes, Route } from 'react-router-dom';
import Landing from './pages/Landing';
import Onboard from './pages/Onboard';
import Polls from './pages/Polls';
import Election from './pages/Election';
import Results from './pages/Results';
import Audit from './pages/Audit';
import EnrollmentTracker from './pages/EnrollmentTracker';
import Navbar from './components/Navbar';

function App() {
  return (
    <BrowserRouter>
      <Navbar />
      <Routes>
        <Route path="/" element={<Landing />} />
        <Route path="/onboard" element={<Onboard />} />
        <Route path="/polls" element={<Polls />} />
        <Route path="/election/:id" element={<Election />} />
        <Route path="/election/:id/results" element={<Results />} />
        <Route path="/audit/:id" element={<Audit />} />
        <Route path="/enrollment" element={<EnrollmentTracker />} />
      </Routes>
    </BrowserRouter>
  );
}

export default App;
