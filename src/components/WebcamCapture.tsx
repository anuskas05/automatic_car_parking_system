import { useEffect, useRef, useState } from "react";
import { Button } from "@/components/ui/button";
import { Camera, RefreshCw } from "lucide-react";
import { useToast } from "@/hooks/use-toast";

interface WebcamCaptureProps {
  label: string;
  onCapture: (dataUrl: string) => void;
  captured: string | null;
  hint?: string;
}

export function WebcamCapture({ label, onCapture, captured, hint }: WebcamCaptureProps) {
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const streamRef = useRef<MediaStream | null>(null);
  const [streaming, setStreaming] = useState(false);
  const { toast } = useToast();

  const stop = () => {
    streamRef.current?.getTracks().forEach((t) => t.stop());
    streamRef.current = null;
    setStreaming(false);
  };

  useEffect(() => () => stop(), []);

  const start = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: { facingMode: "user" } });
      streamRef.current = stream;
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setStreaming(true);
      }
    } catch {
      toast({
        title: "Camera unavailable",
        description: "Allow camera access in your browser to continue.",
        variant: "destructive",
      });
    }
  };

  const snap = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const v = videoRef.current;
    const c = canvasRef.current;
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    onCapture(c.toDataURL("image/jpeg", 0.7));
    stop();
  };

  return (
    <div className="space-y-2">
      <div className="flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">{label}</span>
        <span className="rounded border border-status-reserved/30 bg-status-reserved-bg px-2 py-0.5 text-[10px] font-medium text-status-reserved">
          AI Vision: Simulated
        </span>
      </div>
      <div className="relative aspect-video overflow-hidden rounded-md border border-border bg-surface-2">
        {captured ? (
          <img src={captured} alt={label} className="h-full w-full object-cover" />
        ) : (
          <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
        )}
        {!captured && !streaming && (
          <div className="absolute inset-0 flex items-center justify-center text-xs text-muted-foreground">
            Camera off
          </div>
        )}
      </div>
      <canvas ref={canvasRef} className="hidden" />
      {hint && <p className="text-[11px] text-muted-foreground">{hint}</p>}
      <div className="flex gap-2">
        {!captured && !streaming && (
          <Button type="button" size="sm" variant="outline" onClick={start}>
            <Camera className="mr-1.5 h-3.5 w-3.5" /> Start camera
          </Button>
        )}
        {streaming && (
          <Button type="button" size="sm" onClick={snap}>
            <Camera className="mr-1.5 h-3.5 w-3.5" /> Capture
          </Button>
        )}
        {captured && (
          <Button
            type="button"
            size="sm"
            variant="outline"
            onClick={() => {
              onCapture("");
              start();
            }}
          >
            <RefreshCw className="mr-1.5 h-3.5 w-3.5" /> Retake
          </Button>
        )}
      </div>
    </div>
  );
}