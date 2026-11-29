"use client";

import dynamic from "next/dynamic";
import { Skeleton } from "@/components/ui/skeleton";

// react-pdf needs the browser, so the viewer is not rendered on the server
const PdfViewer = dynamic(() => import("./PdfViewer"), {
  ssr: false,
  loading: () => <Skeleton className="h-[70vh] w-full" />,
});

export const PdfReader = ({ url }: { url: string }) => <PdfViewer url={url} />;
