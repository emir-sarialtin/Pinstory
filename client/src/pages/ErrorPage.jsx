import Navbar from '../components/layout/Navbar.jsx'
import ErrorNote from '../components/errors/ErrorNote.jsx'

// a whole page for an error: unknown address, no permission, a crash ...
function ErrorPage({ kind = 'notFound', onRetry }) {
  return (
    <div className="er-page">
      {/* after a crash we do not know what still works, so the page stays as simple as it can */}
      {kind !== 'crash' && <Navbar />}
      <main className="er-main">
        <ErrorNote kind={kind} onRetry={onRetry} page />
      </main>
    </div>
  )
}

export default ErrorPage
