'use client';

import { useRef, useState, useCallback } from 'react';
import { Loader2, ZoomIn, ZoomOut, RotateCcw, Download, Maximize2 } from 'lucide-react';
import { Button } from '@/components/ui/button';
import { Tooltip, TooltipContent, TooltipProvider, TooltipTrigger } from '@/components/ui/tooltip';

interface PdfPreviewProps {
  pdfUrl?: string;
  isCompiling?: boolean;
  error?: string;
}

export function PdfPreview({ pdfUrl, isCompiling, error }: PdfPreviewProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [scale, setScale] = useState(1);

  const handleZoomIn = useCallback(() => {
    setScale((s) => Math.min(3, s + 0.25));
  }, []);

  const handleZoomOut = useCallback(() => {
    setScale((s) => Math.max(0.25, s - 0.25));
  }, []);

  const handleResetZoom = useCallback(() => {
    setScale(1);
  }, []);

  const handleDownload = useCallback(() => {
    if (pdfUrl) {
      const link = document.createElement('a');
      link.href = pdfUrl;
      link.download = 'document.pdf';
      link.click();
    }
  }, [pdfUrl]);

  const handleFullscreen = useCallback(() => {
    if (pdfUrl) {
      window.open(pdfUrl, '_blank');
    }
  }, [pdfUrl]);

  if (isCompiling) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="text-center">
          <div className="relative">
            <Loader2 className="w-12 h-12 animate-spin mx-auto text-primary" />
            <div className="absolute inset-0 w-12 h-12 mx-auto rounded-full border-2 border-primary/20" />
          </div>
          <p className="mt-4 text-muted-foreground font-medium">Compiling LaTeX...</p>
          <p className="mt-1 text-xs text-muted-foreground/70">This may take a few seconds</p>
        </div>
      </div>
    );
  }

  if (error) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30 p-4">
        <div className="text-center max-w-lg w-full">
          <div className="w-14 h-14 rounded-full bg-destructive/10 flex items-center justify-center mx-auto mb-4">
            <span className="text-destructive text-2xl font-bold">!</span>
          </div>
          <h3 className="font-semibold text-destructive mb-2 text-lg">Compilation Failed</h3>
          <p className="text-sm text-muted-foreground mb-4">
            There was an error compiling your LaTeX document. Check the error log below:
          </p>
          <div className="bg-destructive/5 border border-destructive/20 rounded-lg overflow-hidden">
            <div className="bg-destructive/10 px-3 py-2 border-b border-destructive/20">
              <span className="text-xs font-medium text-destructive">Error Log</span>
            </div>
            <pre className="text-sm text-left p-4 overflow-auto max-h-60 text-foreground/80 font-mono">
              {error}
            </pre>
          </div>
        </div>
      </div>
    );
  }

  if (!pdfUrl) {
    return (
      <div className="h-full flex items-center justify-center bg-muted/30">
        <div className="text-center">
          <div className="w-16 h-20 mx-auto mb-4 bg-muted rounded-lg flex items-center justify-center border-2 border-dashed border-muted-foreground/30">
            <span className="text-2xl text-muted-foreground/50">PDF</span>
          </div>
          <p className="text-muted-foreground font-medium">No PDF Preview</p>
          <p className="mt-1 text-xs text-muted-foreground/70">
            Click &quot;Compile&quot; to generate the PDF
          </p>
        </div>
      </div>
    );
  }

  return (
    <div ref={containerRef} className="h-full flex flex-col bg-zinc-900">
      {/* Toolbar */}
      <div className="flex-none border-b border-border bg-background/95 backdrop-blur supports-[backdrop-filter]:bg-background/60 px-2 py-1.5 flex items-center justify-between gap-2">
        <div className="flex items-center gap-1">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleZoomOut}
                  disabled={scale <= 0.25}
                >
                  <ZoomOut className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Zoom Out</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <span className="text-sm text-muted-foreground min-w-[4rem] text-center font-mono">
            {Math.round(scale * 100)}%
          </span>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleZoomIn}
                  disabled={scale >= 3}
                >
                  <ZoomIn className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Zoom In</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleResetZoom}
                >
                  <RotateCcw className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Reset Zoom</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>

        <div className="flex items-center gap-1">
          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleDownload}
                >
                  <Download className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Download PDF</TooltipContent>
            </Tooltip>
          </TooltipProvider>

          <TooltipProvider>
            <Tooltip>
              <TooltipTrigger asChild>
                <Button
                  variant="ghost"
                  size="icon"
                  className="h-8 w-8"
                  onClick={handleFullscreen}
                >
                  <Maximize2 className="h-4 w-4" />
                </Button>
              </TooltipTrigger>
              <TooltipContent>Open in New Tab</TooltipContent>
            </Tooltip>
          </TooltipProvider>
        </div>
      </div>

      {/* PDF Container */}
      <div className="flex-1 overflow-auto p-4">
        <div className="flex justify-center min-h-full">
          <iframe
            src={`${pdfUrl}#view=FitH`}
            className="bg-white shadow-2xl rounded-sm"
            style={{
              width: `${210 * scale * 3}px`,
              height: `${297 * scale * 3}px`,
              maxWidth: '100%',
              border: 'none',
            }}
            title="PDF Preview"
          />
        </div>
      </div>
    </div>
  );
}
