import { NavLink, Route, Routes } from 'react-router'
import { CardioPage } from './pages/CardioPage.tsx'
import { ExercisesPage } from './pages/ExercisesPage.tsx'
import { HistoryPage } from './pages/HistoryPage.tsx'
import { MaxesPage } from './pages/MaxesPage.tsx'
import { NewBlockPage } from './pages/NewBlockPage.tsx'
import { NewProgramPage } from './pages/NewProgramPage.tsx'
import { ProgramPage } from './pages/ProgramPage.tsx'
import { ProgramsPage } from './pages/ProgramsPage.tsx'
import { WorkoutPage } from './pages/WorkoutPage.tsx'

export function App() {
  return (
    <>
      <header className="site-header">
        <nav aria-label="Main">
          <NavLink to="/" end>
            Programs
          </NavLink>
          <NavLink to="/cardio">Cardio</NavLink>
          <NavLink to="/maxes">Maxes</NavLink>
          <NavLink to="/history">History</NavLink>
          <NavLink to="/exercises">Exercises</NavLink>
        </nav>
      </header>
      <main>
        <Routes>
          <Route index element={<ProgramsPage />} />
          <Route path="programs/new" element={<NewProgramPage />} />
          <Route path="programs/:id/new-block" element={<NewBlockPage />} />
          <Route path="programs/:id" element={<ProgramPage />} />
          <Route path="programs/:id/weeks/:week/:day" element={<WorkoutPage />} />
          <Route path="cardio" element={<CardioPage />} />
          <Route path="maxes" element={<MaxesPage />} />
          <Route path="history" element={<HistoryPage />} />
          <Route path="exercises" element={<ExercisesPage />} />
          <Route path="*" element={<h1>Page not found</h1>} />
        </Routes>
      </main>
    </>
  )
}
