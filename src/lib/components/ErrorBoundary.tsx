import { Component, type ErrorInfo, type ReactNode } from 'react';
import { RotateCcw } from 'lucide-react';

interface ErrorBoundaryProps {
  children: ReactNode;
  title?: string;
  description?: string;
  reloadLabel?: string;
  onError?: (error: Error, info: ErrorInfo) => void;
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

  override componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ClinicMap boundary caught error:', error.message, info.componentStack);
    this.props.onError?.(error, info);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="flex h-full w-full items-center justify-center bg-[#0e0d0b] p-6 text-center text-[#16233a]">
          <div className="max-w-md space-y-4 rounded-3xl bg-[#181613] border border-[#16233a]/12 p-6 shadow-2xl">
            <h1 className="font-display text-xl font-bold text-[#16233a]">
              {this.props.title ?? 'تعذّر عرض الخريطة مؤقتاً'}
            </h1>
            <p className="text-sm text-[#5b6b82] leading-relaxed">
              {this.props.description ?? 'حدث خطأ غير متوقع أثناء تحميل الخريطة. يرجى إعادة تحميل الصفحة للمتابعة.'}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex min-h-11 items-center justify-center gap-2 rounded-full bg-white text-[#16233a] px-5 text-sm font-semibold hover:bg-[#e8e4f2] transition-colors cursor-pointer"
            >
              <RotateCcw className="h-4 w-4" />
              <span>{this.props.reloadLabel ?? 'إعادة التحميل'}</span>
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
