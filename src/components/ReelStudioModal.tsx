import React, { useRef, useState } from 'react';
import {
  Camera,
  Clapperboard,
  Download,
  Loader2,
  Upload,
  X,
} from 'lucide-react';

interface ReelStudioModalProps {
  currentLandmark: string;
  onCaptureCanvas: () => string;
  onClose: () => void;
}

export const ReelStudioModal: React.FC<ReelStudioModalProps> = ({
  currentLandmark,
  onCaptureCanvas,
  onClose,
}) => {
  const [imagePreview, setImagePreview] = useState<string | null>(null);
  const [imageMime, setImageMime] = useState<string>('image/png');
  const [aspectRatio, setAspectRatio] = useState<'16:9' | '9:16'>('16:9');
  const [prompt, setPrompt] = useState(
    `Cinematic low-angle tracking shot orbiting this slammed Mzansi ride near ${currentLandmark}, warm Pretoria golden-hour sunlight, subtle air-ride suspension bounce and heat shimmer.`,
  );
  const [generating, setGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [videoUrl, setVideoUrl] = useState<string | null>(null);
  const fileRef = useRef<HTMLInputElement>(null);

  const handleUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    setImageMime(file.type || 'image/png');
    const reader = new FileReader();
    reader.onload = () => {
      if (typeof reader.result === 'string') {
        setImagePreview(reader.result);
        setVideoUrl(null);
        setError(null);
      }
    };
    reader.readAsDataURL(file);
    e.target.value = '';
  };

  const handleSnap3DRide = () => {
    const dataUrl = onCaptureCanvas();
    setImageMime('image/png');
    setImagePreview(dataUrl);
    setVideoUrl(null);
    setError(null);
  };

  const handleAnimate = async () => {
    if (!imagePreview) {
      setError('Upload a photo or snap your 3D ride first.');
      return;
    }
    setGenerating(true);
    setError(null);
    setVideoUrl(null);
    try {
      const res = await fetch('/api/video/animate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: imagePreview,
          mimeType: imageMime,
          prompt,
          aspectRatio,
        }),
      });
      const data = (await res.json()) as {
        videoBase64?: string | null;
        videoUri?: string | null;
        mimeType?: string;
        error?: string;
      };
      if (!res.ok) {
        throw new Error(data.error || 'Video animation failed.');
      }
      if (data.videoBase64) {
        setVideoUrl(`data:${data.mimeType || 'video/mp4'};base64,${data.videoBase64}`);
      } else if (data.videoUri) {
        setVideoUrl(data.videoUri);
      } else {
        throw new Error('No video output returned by server.');
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to generate video.');
    } finally {
      setGenerating(false);
    }
  };

  return (
    <div className="fixed inset-0 z-40 flex items-center justify-center p-4 bg-black/70">
      <div className="w-full max-w-3xl bg-[#0d1017] border border-cyan-500/30 rounded-2xl shadow-2xl overflow-hidden flex flex-col max-h-[90vh]">
        <div className="px-5 py-3.5 border-b border-white/10 flex items-center justify-between">
          <div className="flex items-center gap-2">
            <Clapperboard className="w-5 h-5 text-cyan-400" />
            <div>
              <h2 className="text-sm font-extrabold uppercase tracking-wider text-white">
                Mzansi Reel Studio — Photo to Video
              </h2>
              <p className="text-[11px] text-slate-400">
                Upload a photo or snap your customized 3D car to animate into a 16:9 or 9:16 video reel.
              </p>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="p-1.5 rounded-lg bg-slate-800 hover:bg-slate-700 text-slate-300 cursor-pointer"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto grid grid-cols-1 md:grid-cols-2 gap-5 text-xs">
          {/* Left: Source Photo & Controls */}
          <div className="space-y-3.5">
            <div className="grid grid-cols-2 gap-2">
              <button
                type="button"
                onClick={() => fileRef.current?.click()}
                className="py-2.5 px-3 rounded-xl bg-slate-800 hover:bg-slate-700 text-white font-bold border border-white/15 flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5 text-cyan-400" />
                Upload Photo
              </button>
              <button
                type="button"
                onClick={handleSnap3DRide}
                className="py-2.5 px-3 rounded-xl bg-amber-500 hover:bg-amber-400 text-slate-950 font-extrabold flex items-center justify-center gap-1.5 cursor-pointer"
              >
                <Camera className="w-3.5 h-3.5" />
                Snap My 3D Ride
              </button>
              <input
                ref={fileRef}
                type="file"
                accept="image/*"
                onChange={handleUpload}
                className="hidden"
              />
            </div>

            <div className="aspect-video w-full rounded-xl bg-slate-950 border border-white/10 overflow-hidden flex items-center justify-center">
              {imagePreview ? (
                <img
                  src={imagePreview}
                  alt="Selected source frame"
                  className="w-full h-full object-contain"
                />
              ) : (
                <span className="text-slate-500 px-4 text-center">
                  Upload any photo or snap your live 3D car to preview the starting frame.
                </span>
              )}
            </div>

            {/* Aspect Ratio Selector: 16:9 or 9:16 */}
            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Video Aspect Ratio
              </label>
              <div className="grid grid-cols-2 gap-2">
                {(['16:9', '9:16'] as const).map((ratio) => (
                  <button
                    key={ratio}
                    type="button"
                    onClick={() => setAspectRatio(ratio)}
                    className={`py-2 rounded-lg font-bold border cursor-pointer ${
                      aspectRatio === ratio
                        ? 'bg-cyan-500 text-slate-950 border-cyan-400'
                        : 'bg-slate-900 text-slate-300 border-white/10'
                    }`}
                  >
                    {ratio === '16:9' ? '16:9 Landscape' : '9:16 Portrait'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <label className="block text-[11px] font-bold uppercase tracking-wider text-slate-400 mb-1.5">
                Motion Prompt
              </label>
              <textarea
                rows={3}
                value={prompt}
                onChange={(e) => setPrompt(e.target.value)}
                className="w-full px-3 py-2 rounded-xl bg-slate-900 border border-white/15 text-white focus:outline-none focus:border-cyan-400"
              />
            </div>

            <button
              type="button"
              disabled={generating || !imagePreview}
              onClick={handleAnimate}
              className="w-full py-3 rounded-xl bg-cyan-500 hover:bg-cyan-400 disabled:opacity-45 text-slate-950 font-extrabold uppercase tracking-wider flex items-center justify-center gap-2 cursor-pointer"
            >
              {generating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" />
                  Animating Video...
                </>
              ) : (
                <>
                  <Clapperboard className="w-4 h-4" />
                  Animate into Video
                </>
              )}
            </button>
          </div>

          {/* Right: Generated Video Output */}
          <div className="flex flex-col justify-between bg-slate-900/70 border border-white/10 rounded-xl p-4">
            <div className="space-y-3 flex-1 flex flex-col">
              <div className="text-[11px] font-bold uppercase tracking-wider text-cyan-400">
                Generated Video Preview ({aspectRatio})
              </div>

              {error && (
                <div className="p-3 rounded-xl bg-rose-950/85 border border-rose-500/40 text-rose-200 text-xs">
                  {error}
                </div>
              )}

              <div className="flex-1 min-h-[220px] rounded-xl bg-slate-950 border border-white/10 flex items-center justify-center overflow-hidden">
                {generating ? (
                  <div className="text-center p-4 space-y-2">
                    <Loader2 className="w-7 h-7 animate-spin text-cyan-400 mx-auto" />
                    <p className="text-slate-300 font-semibold">
                      Rendering motion with Gemini Omni Flash...
                    </p>
                    <p className="text-[11px] text-slate-500">This may take up to a minute.</p>
                  </div>
                ) : videoUrl ? (
                  <video
                    src={videoUrl}
                    controls
                    autoPlay
                    loop
                    playsInline
                    className="w-full h-full max-h-[340px] object-contain"
                  />
                ) : (
                  <span className="text-slate-500 px-6 text-center">
                    Your generated {aspectRatio} video clip will appear here.
                  </span>
                )}
              </div>
            </div>

            {videoUrl && (
              <a
                href={videoUrl}
                download={`mzansi-reel-${aspectRatio.replace(':', 'x')}.mp4`}
                className="mt-3 py-2.5 px-4 rounded-xl bg-emerald-500 hover:bg-emerald-400 text-slate-950 font-extrabold flex items-center justify-center gap-2"
              >
                <Download className="w-4 h-4" /> Download MP4 Reel
              </a>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
