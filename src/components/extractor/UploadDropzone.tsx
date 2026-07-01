"use client";

import { useState } from "react";
import { cn } from "@/lib/utils";

interface UploadDropzoneProps {
  onFile: (file: File) => void;
  disabled?: boolean;
}

/**
 * Drag-and-drop / click-to-select zone for a single .mbox file.
 *
 * Uses a native <label> associated with the file <input> so clicking opens the
 * OS file dialog with no JavaScript (works even when the input is visually
 * hidden) — more robust than programmatically calling input.click().
 */
export function UploadDropzone({ onFile, disabled }: UploadDropzoneProps) {
  const [dragOver, setDragOver] = useState(false);

  function handleFiles(files: FileList | null) {
    const file = files?.[0];
    if (file) onFile(file);
  }

  return (
    <label
      htmlFor="mbox-file-input"
      onDragOver={(e) => {
        e.preventDefault();
        if (!disabled) setDragOver(true);
      }}
      onDragLeave={() => setDragOver(false)}
      onDrop={(e) => {
        e.preventDefault();
        setDragOver(false);
        if (!disabled) handleFiles(e.dataTransfer.files);
      }}
      className={cn(
        "flex cursor-pointer flex-col items-center justify-center gap-2 rounded-lg border-2 border-dashed p-10 text-center transition-colors",
        dragOver ? "border-primary bg-primary/5" : "border-input hover:border-primary/50",
        disabled && "pointer-events-none opacity-60",
      )}
    >
      <input
        id="mbox-file-input"
        type="file"
        accept=".mbox"
        disabled={disabled}
        className="sr-only"
        onChange={(e) => {
          handleFiles(e.target.files);
          e.target.value = ""; // allow re-selecting the same file after a reset
        }}
      />
      <p className="text-sm font-medium">Drop your .mbox file here, or click to browse</p>
      <p className="text-xs text-muted-foreground">Gmail / Google Takeout export · up to 100 MB</p>
    </label>
  );
}
