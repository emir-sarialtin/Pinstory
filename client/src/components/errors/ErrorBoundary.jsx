import { Component } from 'react'
import ErrorPage from '../../pages/ErrorPage.jsx'

// catches a crash in any page, so the user sees our note instead of a white screen.
// react only allows this as a class component
class ErrorBoundary extends Component {
  state = { crashed: false }

  static getDerivedStateFromError() {
    return { crashed: true }
  }

  componentDidCatch(error) {
    console.error(error)
  }

  render() {
    if (this.state.crashed) return <ErrorPage kind="crash" />
    return this.props.children
  }
}

export default ErrorBoundary
