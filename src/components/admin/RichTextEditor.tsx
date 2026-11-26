"use client";

import React from "react";
import dynamic from "next/dynamic";
import "react-quill-new/dist/quill.snow.css";

const ReactQuill = dynamic(() => import("react-quill-new"), {
  ssr: false,
  loading: () => <div className="h-[240px] animate-pulse rounded-xl border border-input bg-muted/40" />,
});

const MODULES = {
  toolbar: [
    [{ header: [2, 3, false] }],
    ["bold", "italic", "underline", "strike"],
    [{ list: "ordered" }, { list: "bullet" }],
    ["blockquote", "link"],
    ["clean"],
  ],
};
const FORMATS = ["header", "bold", "italic", "underline", "strike", "list", "blockquote", "link"];

/** Quill rich-text editor for every "description" field (styled by .rte rules in globals.css). */
export default function RichTextEditor({ value, onChange, placeholder, className, minHeight }: {
  value: string; onChange: (html: string) => void; placeholder?: string; className?: string; minHeight?: number;
}) {
  return (
    <div className={`rte ${className ?? ""}`} style={minHeight ? ({ "--rte-min": `${minHeight}px` } as React.CSSProperties) : undefined}>
      <ReactQuill theme="snow" value={value} onChange={onChange} modules={MODULES} formats={FORMATS} placeholder={placeholder} />
    </div>
  );
}
