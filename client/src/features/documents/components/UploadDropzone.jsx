// Document upload ki jagah: file yahan kheench kar chhodein ya "Choose file" dabayen.
// File ki type aur size ka pehla check parent (onFile) karta hai. uploading=true par poora box band aur message.

import { useRef, useState } from 'react';
import { UploadCloud } from 'lucide-react';
import Button from '../../../components/ui/Button.jsx';
import Spinner from '../../../components/ui/Spinner.jsx';
import { cn } from '../../../lib/cn.js';
import { DOCUMENT_ACCEPT, MAX_DOCUMENT_MB } from '../../../lib/files.js';

export default function UploadDropzone({ onFile, uploading }) {
  const inputRef = useRef(null);
  const [dragging, setDragging] = useState(false);

  const handleDrop = (event) => {
    event.preventDefault();
    setDragging(false);
    const file = event.dataTransfer.files?.[0];
    if (file && !uploading) onFile(file);
  };

  return (
    <div
      onDragOver={(event) => {
        event.preventDefault();
        if (!uploading) setDragging(true);
      }}
      onDragLeave={() => setDragging(false)}
      onDrop={handleDrop}
      className={cn(
        'mb-6 flex flex-col items-center rounded-xl border-2 border-dashed bg-white px-4 py-8 text-center transition-colors',
        dragging ? 'border-brand-500 bg-brand-50' : 'border-slate-300',
      )}
    >
      <input
        ref={inputRef}
        type="file"
        accept={DOCUMENT_ACCEPT}
        className="hidden"
        onChange={(event) => {
          const file = event.target.files?.[0];
          event.target.value = ''; // wohi file dobara chunni ho to bhi chale
          if (file) onFile(file);
        }}
      />

      {uploading ? (
        <>
          <Spinner size={28} />
          <p className="mt-3 text-sm font-medium text-slate-700">Reading your file…</p>
          <p className="mt-1 text-xs text-slate-500">This can take up to a minute for large files. Please wait.</p>
        </>
      ) : (
        <>
          <UploadCloud size={28} aria-hidden="true" className="text-slate-400" />
          <p className="mt-3 text-sm font-medium text-slate-700">Drag a PDF or Excel file here</p>
          <p className="mt-1 text-xs text-slate-500">
            .pdf or .xlsx, up to {MAX_DOCUMENT_MB} MB. Scanned (image-only) PDFs are not supported yet.
          </p>
          <Button className="mt-4" variant="secondary" onClick={() => inputRef.current?.click()}>
            Choose file
          </Button>
        </>
      )}
    </div>
  );
}
