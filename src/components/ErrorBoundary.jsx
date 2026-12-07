import React from 'react';
import { AlertCircle, RefreshCw, Home } from 'lucide-react';

class ErrorBoundary extends React.Component {
  constructor(props) {
    super(props);
    this.state = { hasError: false, error: null };
  }

  static getDerivedStateFromError(error) {
    return { hasError: true, error };
  }

  componentDidCatch(error, errorInfo) {
    console.error('ErrorBoundary caught an error:', error, errorInfo);
  }

  handleReload = () => {
    window.location.reload();
  };

  handleGoHome = () => {
    window.location.hash = '#/';
    this.setState({ hasError: false, error: null });
  };

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-gray-50 dark:bg-navy-950 flex items-center justify-center p-6 text-center">
          <div className="max-w-md w-full bg-white dark:bg-navy-900 border border-gray-100 dark:border-gray-800 rounded-3xl p-8 shadow-2xl space-y-5">
            <div className="w-16 h-16 rounded-2xl bg-rose-50 dark:bg-rose-950/60 text-rose-600 flex items-center justify-center mx-auto shadow-inner">
              <AlertCircle className="w-8 h-8" />
            </div>
            <div>
              <h2 className="text-xl font-black text-gray-900 dark:text-white">
                Something went wrong
              </h2>
              <p className="text-xs text-gray-500 dark:text-gray-400 mt-2">
                An unexpected error occurred while loading this view. You can reload or navigate back to the home page.
              </p>
              {this.state.error?.message && (
                <div className="mt-3 p-3 bg-gray-50 dark:bg-navy-950 rounded-xl text-left font-mono text-[11px] text-gray-600 dark:text-gray-400 overflow-x-auto">
                  {this.state.error.message}
                </div>
              )}
            </div>
            <div className="flex items-center gap-3 justify-center">
              <button
                onClick={this.handleReload}
                className="px-5 py-2.5 bg-purple-600 hover:bg-purple-700 text-white font-bold text-xs rounded-xl shadow-md flex items-center gap-2 cursor-pointer transition"
              >
                <RefreshCw className="w-4 h-4" />
                <span>Reload Page</span>
              </button>
              <button
                onClick={this.handleGoHome}
                className="px-5 py-2.5 bg-gray-100 hover:bg-gray-200 dark:bg-navy-800 text-gray-800 dark:text-gray-200 font-bold text-xs rounded-xl flex items-center gap-2 cursor-pointer transition"
              >
                <Home className="w-4 h-4" />
                <span>Go to Home</span>
              </button>
            </div>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}

export default ErrorBoundary;
