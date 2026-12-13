import { HashRouter, Routes, Route, Navigate } from 'react-router-dom';
import { ProgressProvider } from './lib/store.jsx';
import { Layout } from './components/Layout.jsx';
import { Home } from './pages/Home.jsx';
import { Diagnostic } from './pages/Diagnostic.jsx';
import { Roadmap } from './pages/Roadmap.jsx';
import { Courses, Chapter } from './pages/Courses.jsx';
import { Practice } from './pages/Practice.jsx';
import { Flashcards } from './pages/Flashcards.jsx';
import { Mistakes } from './pages/Mistakes.jsx';
import { Exam } from './pages/Exam.jsx';
import { Stats } from './pages/Stats.jsx';
import { Settings } from './pages/Settings.jsx';

export function App() {
  return (
    <ProgressProvider>
      <HashRouter>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="diagnostic" element={<Diagnostic />} />
            <Route path="parcours" element={<Roadmap />} />
            <Route path="cours" element={<Courses />} />
            <Route path="cours/:id" element={<Chapter />} />
            <Route path="entrainement" element={<Practice />} />
            <Route path="flashcards" element={<Flashcards />} />
            <Route path="erreurs" element={<Mistakes />} />
            <Route path="examen" element={<Exam />} />
            <Route path="progres" element={<Stats />} />
            <Route path="reglages" element={<Settings />} />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </HashRouter>
    </ProgressProvider>
  );
}
