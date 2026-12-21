import React from 'react';
import { AlertTriangle } from 'lucide-react';

/**
 * Catches a crash inside one page so the app shell (navigation, back button) keeps working.
 * The error clears on Try again or when `resetKey` changes (the member moves to another page).
 */
class ErrorBoundary extends React.Component {
    constructor(props) {
        super(props);
        this.state = { error: null };
    }

    static getDerivedStateFromError(error) {
        return { error };
    }

    componentDidUpdate(prev) {
        if (this.state.error && prev.resetKey !== this.props.resetKey) this.setState({ error: null });
    }

    componentDidCatch(error, info) {
        console.error('Page crashed', error, info?.componentStack);
    }

    render() {
        const { error } = this.state;
        if (!error) return this.props.children;
        const reload = this.props.onReload || (() => window.location.reload());
        return (
            <div className="page">
                <section className="card" role="alert">
                    <div className="empty">
                        <AlertTriangle size={28} aria-hidden="true" />
                        <b>Something went wrong on this page</b>
                        <span>{String(error.message || error)}</span>
                        <div className="empty__acts">
                            <button type="button" className="btn pri sm" onClick={() => this.setState({ error: null })}>Try again</button>
                            <button type="button" className="btn sec sm" onClick={reload}>Reload app</button>
                        </div>
                    </div>
                </section>
            </div>
        );
    }
}

export default ErrorBoundary;
