"use client";

import { ChevronLeft, ChevronRight } from "lucide-react";
import { useEffect, useRef, useState } from "react";
import { Document, Page, pdfjs } from "react-pdf";
import { Button } from "@/components/ui/button";
import { Skeleton } from "@/components/ui/skeleton";

// The worker must be set in the same module that renders the PDF components
pdfjs.GlobalWorkerOptions.workerSrc = new URL(
  "pdfjs-dist/build/pdf.worker.min.mjs",
  import.meta.url,
).toString();

// A read-only viewer: one page at a time on a canvas, with no download or
// print button and no text selection. It does not stop someone who really
// wants the file (the PDF is public on Pinata for now)
export default function PdfViewer({ url }: { url: string }) {
  const containerRef = useRef<HTMLDivElement>(null);
  const [width, setWidth] = useState(0);
  const [pageCount, setPageCount] = useState(0);
  const [pageNumber, setPageNumber] = useState(1);

  // The page fills the width of its container
  useEffect(() => {
    const container = containerRef.current;
    if (!container) return;
    const observer = new ResizeObserver(([entry]) =>
      setWidth(entry.contentRect.width),
    );
    observer.observe(container);
    return () => observer.disconnect();
  }, []);

  return (
    // print:hidden, so printing the page (and saving it as PDF) prints nothing
    <div className="flex flex-col gap-3 print:hidden">
      <div className="flex items-center justify-center gap-3">
        <Button
          variant="outline"
          size="icon"
          aria-label="Previous page"
          disabled={pageNumber <= 1}
          onClick={() => setPageNumber((n) => n - 1)}
        >
          <ChevronLeft />
        </Button>
        <span className="min-w-24 text-center text-sm tabular-nums text-muted-foreground">
          {pageCount ? `Page ${pageNumber} of ${pageCount}` : "Loading..."}
        </span>
        <Button
          variant="outline"
          size="icon"
          aria-label="Next page"
          disabled={pageNumber >= pageCount}
          onClick={() => setPageNumber((n) => n + 1)}
        >
          <ChevronRight />
        </Button>
      </div>
      <div
        ref={containerRef}
        className="overflow-hidden rounded-xl border bg-muted/40 select-none"
        onContextMenu={(e) => e.preventDefault()}
      >
        <Document
          file={url}
          onLoadSuccess={({ numPages }) => setPageCount(numPages)}
          loading={<Skeleton className="h-[70vh] w-full" />}
          error={
            <p role="alert" className="p-6 text-sm text-destructive">
              Could not load the paper.
            </p>
          }
        >
          {width > 0 && (
            <Page
              pageNumber={pageNumber}
              width={width}
              renderTextLayer={false}
              renderAnnotationLayer={false}
            />
          )}
        </Document>
      </div>
    </div>
  );
}
