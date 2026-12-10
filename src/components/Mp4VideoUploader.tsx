import React, { useState, useRef } from 'react';
import { 
  FileVideo, 
  Upload, 
  Link2, 
  CheckCircle2, 
  Trash2, 
  Play, 
  ExternalLink, 
  AlertCircle,
  Sparkles,
  RefreshCw
} from 'lucide-react';

interface Mp4VideoUploaderProps {
  videoUrl: string;
  onVideoChange: (url: string, fileName?: string, fileSize?: string) => void;
  label?: string;
  subtitle?: string;
  compact?: boolean;
}

export const Mp4VideoUploader: React.FC<Mp4VideoUploaderProps> = ({
  videoUrl,
  onVideoChange,
  label = 'Contenido Multimedia de la Clase',
  subtitle = 'Sube tu video en formato MP4 o vincula un enlace externo.',
  compact = false,
}) => {
  const isCurrentMp4 = 
    videoUrl?.startsWith('data:video/') || 
    videoUrl?.startsWith('blob:') || 
    videoUrl?.toLowerCase().includes('.mp4');

  const [activeMode, setActiveMode] = useState<'upload' | 'url'>(isCurrentMp4 ? 'upload' : 'upload');
  const [isDragging, setIsDragging] = useState(false);
  const [fileName, setFileName] = useState<string>('');
  const [fileSize, setFileSize] = useState<string>('');
  const [errorMessage, setErrorMessage] = useState<string | null>(null);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const sampleDemoMp4 = 'https://commondatastorage.googleapis.com/gtv-videos-bucket/sample/ForBiggerBlazes.mp4';

  const handleFile = (file: File) => {
    setErrorMessage(null);

    // Validate format
    const isMp4 = file.type === 'video/mp4' || file.name.toLowerCase().endsWith('.mp4');
    if (!isMp4) {
      setErrorMessage('Formato no válido. Debe ser un archivo de video con formato o extensión MP4 (.mp4).');
      return;
    }

    const sizeInMb = (file.size / (1024 * 1024)).toFixed(1);
    const sizeStr = `${sizeInMb} MB`;
    setFileName(file.name);
    setFileSize(sizeStr);

    // If file is under 45MB, read as data URL for persistent inline storage
    if (file.size <= 45 * 1024 * 1024) {
      const reader = new FileReader();
      reader.onload = () => {
        if (typeof reader.result === 'string') {
          onVideoChange(reader.result, file.name, sizeStr);
        } else {
          const blobUrl = URL.createObjectURL(file);
          onVideoChange(blobUrl, file.name, sizeStr);
        }
      };
      reader.onerror = () => {
        const blobUrl = URL.createObjectURL(file);
        onVideoChange(blobUrl, file.name, sizeStr);
      };
      reader.readAsDataURL(file);
    } else {
      const blobUrl = URL.createObjectURL(file);
      onVideoChange(blobUrl, file.name, sizeStr);
    }
  };

  const handleDrop = (e: React.DragEvent) => {
    e.preventDefault();
    setIsDragging(false);
    if (e.dataTransfer.files && e.dataTransfer.files.length > 0) {
      handleFile(e.dataTransfer.files[0]);
    }
  };

  const handleUseDemo = () => {
    setErrorMessage(null);
    setFileName('TalentUp_Academy_Capacitacion_Demo.mp4');
    setFileSize('15.2 MB');
    onVideoChange(sampleDemoMp4, 'TalentUp_Academy_Capacitacion_Demo.mp4', '15.2 MB');
  };

  const handleClear = () => {
    setFileName('');
    setFileSize('');
    setErrorMessage(null);
    onVideoChange('');
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-2.5">
      {/* Header & Mode Switcher */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2">
        <div>
          {label && (
            <label className="block text-xs font-bold text-slate-800">
              {label}
            </label>
          )}
          {subtitle && (
            <p className="text-[11px] text-slate-500">
              {subtitle}
            </p>
          )}
        </div>

        {/* Tab switch between MP4 upload and Web URL */}
        <div className="flex items-center p-1 bg-slate-100 rounded-xl border border-slate-200 self-start sm:self-auto shrink-0">
          <button
            type="button"
            onClick={() => setActiveMode('upload')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeMode === 'upload'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <FileVideo className="w-3.5 h-3.5" />
            <span>Subir Video MP4</span>
          </button>
          <button
            type="button"
            onClick={() => setActiveMode('url')}
            className={`px-3 py-1 rounded-lg text-xs font-bold transition-all flex items-center gap-1.5 cursor-pointer ${
              activeMode === 'url'
                ? 'bg-indigo-600 text-white shadow-xs'
                : 'text-slate-600 hover:text-slate-900'
            }`}
          >
            <Link2 className="w-3.5 h-3.5" />
            <span>Enlace URL / Embed</span>
          </button>
        </div>
      </div>

      {/* MODE 1: UPLOAD MP4 */}
      {activeMode === 'upload' && (
        <div className="space-y-2.5">
          <input
            ref={fileInputRef}
            type="file"
            accept="video/mp4,video/*"
            className="hidden"
            onChange={(e) => {
              if (e.target.files && e.target.files[0]) {
                handleFile(e.target.files[0]);
              }
            }}
          />

          {videoUrl && isCurrentMp4 ? (
            /* Video Loaded State & Preview */
            <div className="bg-slate-900 border border-slate-800 rounded-2xl p-4 text-white space-y-3">
              <div className="flex items-center justify-between gap-3 flex-wrap">
                <div className="flex items-center gap-2.5">
                  <div className="w-9 h-9 rounded-xl bg-indigo-500/20 border border-indigo-400/30 flex items-center justify-center text-indigo-400">
                    <FileVideo className="w-5 h-5" />
                  </div>
                  <div>
                    <div className="flex items-center gap-2">
                      <span className="font-bold text-xs text-white truncate max-w-xs sm:max-w-md">
                        {fileName || 'Video_Leccion_TalentUp_Academy.mp4'}
                      </span>
                      <span className="text-[10px] font-extrabold uppercase px-2 py-0.5 rounded-full bg-emerald-500/20 text-emerald-400 border border-emerald-500/30 flex items-center gap-1">
                        <CheckCircle2 className="w-3 h-3" /> MP4 Listo
                      </span>
                    </div>
                    {fileSize && (
                      <span className="text-[11px] text-slate-400">Tamaño: {fileSize}</span>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2">
                  <button
                    type="button"
                    onClick={() => fileInputRef.current?.click()}
                    className="px-3 py-1.5 bg-slate-800 hover:bg-slate-700 text-slate-200 text-xs font-semibold rounded-xl border border-slate-700 transition-all flex items-center gap-1.5 cursor-pointer"
                  >
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Reemplazar MP4</span>
                  </button>
                  <button
                    type="button"
                    onClick={handleClear}
                    className="p-1.5 text-slate-400 hover:text-rose-400 hover:bg-rose-500/10 rounded-xl transition-all cursor-pointer"
                    title="Quitar video"
                  >
                    <Trash2 className="w-4 h-4" />
                  </button>
                </div>
              </div>

              {/* Native HTML5 Video Player Preview */}
              <div className="rounded-xl overflow-hidden bg-black border border-slate-800 aspect-video max-h-56 w-full flex items-center justify-center">
                <video
                  src={videoUrl}
                  controls
                  playsInline
                  className="w-full h-full object-contain"
                >
                  Tu navegador no soporta reproducción directa de video MP4.
                </video>
              </div>
            </div>
          ) : (
            /* Upload Dropzone */
            <div
              onDragOver={(e) => {
                e.preventDefault();
                setIsDragging(true);
              }}
              onDragLeave={() => setIsDragging(false)}
              onDrop={handleDrop}
              onClick={() => fileInputRef.current?.click()}
              className={`p-6 sm:p-8 rounded-2xl border-2 border-dashed transition-all cursor-pointer flex flex-col items-center justify-center text-center group ${
                isDragging
                  ? 'border-indigo-600 bg-indigo-50/60 scale-[1.01]'
                  : 'border-slate-300 hover:border-indigo-500 bg-slate-50/70 hover:bg-indigo-50/20'
              }`}
            >
              <div className="w-12 h-12 rounded-2xl bg-indigo-100 group-hover:bg-indigo-200 text-indigo-700 flex items-center justify-center mb-3 transition-colors shadow-sm">
                <Upload className="w-6 h-6 animate-pulse" />
              </div>
              <p className="text-xs sm:text-sm font-bold text-slate-800 group-hover:text-indigo-950">
                Arrastra y suelta tu archivo de video MP4 aquí
              </p>
              <p className="text-[11px] text-slate-500 mt-1">
                o haz <span className="text-indigo-600 font-bold underline">clic para explorar en tu equipo</span>
              </p>
              
              <div className="mt-3 flex items-center gap-2 flex-wrap justify-center">
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-indigo-50 text-indigo-700 border border-indigo-200">
                  Formato: .MP4
                </span>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200">
                  Codec: H.264 / AAC
                </span>
                <span className="text-[10px] font-bold px-2.5 py-0.5 rounded-full bg-slate-200 text-slate-700">
                  Compatible 100% Móvil y Web
                </span>
              </div>
            </div>
          )}

          {/* Quick Demo MP4 Option */}
          <div className="flex items-center justify-between text-[11px] text-slate-500 px-1 pt-0.5">
            <span>¿No tienes un video a mano?</span>
            <button
              type="button"
              onClick={handleUseDemo}
              className="text-indigo-600 hover:text-indigo-800 font-bold inline-flex items-center gap-1 hover:underline cursor-pointer"
            >
              <Sparkles className="w-3.5 h-3.5 text-amber-500" />
              <span>Usar video MP4 de prueba (Demo)</span>
            </button>
          </div>
        </div>
      )}

      {/* MODE 2: WEB URL / EMBED */}
      {activeMode === 'url' && (
        <div className="space-y-2 p-3 bg-slate-50 border border-slate-200 rounded-2xl">
          <label className="block text-[11px] font-semibold text-slate-700">
            Enlace Externo o Código Embed (YouTube, Vimeo, CDN):
          </label>
          <div className="flex gap-2">
            <input
              type="text"
              placeholder="https://www.youtube.com/embed/... o https://.../video.mp4"
              value={videoUrl}
              onChange={(e) => onVideoChange(e.target.value)}
              className="w-full px-3 py-2 bg-white border border-slate-300 rounded-xl text-xs font-mono text-slate-800 focus:outline-none focus:ring-2 focus:ring-indigo-500"
            />
            {videoUrl && (
              <a
                href={videoUrl}
                target="_blank"
                rel="noreferrer"
                className="px-3 py-2 bg-slate-200 hover:bg-slate-300 text-slate-700 rounded-xl text-xs font-bold flex items-center gap-1 shrink-0 transition-colors"
                title="Probar enlace"
              >
                <ExternalLink className="w-3.5 h-3.5" />
                <span>Probar</span>
              </a>
            )}
          </div>
          <p className="text-[11px] text-slate-500">
            Acepta enlaces embebidos de YouTube (`/embed/`), Vimeo o URLs directas a archivos .mp4 alojados en la nube.
          </p>
        </div>
      )}

      {/* Error message banner */}
      {errorMessage && (
        <div className="p-2.5 bg-rose-50 border border-rose-200 rounded-xl flex items-center gap-2 text-rose-700 text-xs">
          <AlertCircle className="w-4 h-4 shrink-0 text-rose-600" />
          <span>{errorMessage}</span>
        </div>
      )}
    </div>
  );
};
