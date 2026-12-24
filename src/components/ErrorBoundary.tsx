import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
}

interface ErrorBoundaryState {
  hasError: boolean;
}

export class ErrorBoundary extends Component<ErrorBoundaryProps, ErrorBoundaryState> {
  constructor(props: ErrorBoundaryProps) {
    super(props);
    this.state = { hasError: false };
  }

  static getDerivedStateFromError(): ErrorBoundaryState {
    return { hasError: true };
  }

  componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('Application boundary caught error:', error.message, info.componentStack);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#0e0d0b] p-6 text-center text-[#f4f1ec]">
          <div className="max-w-md space-y-4 rounded-3xl bg-[#181613] border border-white/12 p-6 shadow-2xl">
            <h1 className="font-display text-xl font-bold text-white">
              تعذّر عرض الخريطة مؤقتاً
            </h1>
            <p className="text-sm text-[#a8a096] leading-relaxed">
              حدث خطأ غير متوقع أثناء تحميل الخريطة. يرجى إعادة تحميل الصفحة للمتابعة.
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex h-10 items-center justify-center gap-2 rounded-full bg-white text-[#141210] px-5 text-sm font-semibold hover:bg-stone-100 transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>إعادة التحميل</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
