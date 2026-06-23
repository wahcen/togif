import { useDropzone } from 'react-dropzone';

interface FileDropzoneProps {
  accept: Record<string, string[]>;
  multiple?: boolean;
  label: string;
  onFiles: (files: File[]) => void;
}

export function FileDropzone({ accept, multiple = false, label, onFiles }: FileDropzoneProps) {
  const { getRootProps, getInputProps, isDragActive } = useDropzone({
    accept,
    multiple,
    onDrop: onFiles
  });

  return (
    <div className={`dropzone ${isDragActive ? 'active' : ''}`} {...getRootProps()}>
      <input {...getInputProps()} />
      <strong>{label}</strong>
      <span>拖拽文件到这里，或点击选择文件</span>
    </div>
  );
}
