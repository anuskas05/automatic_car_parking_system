import { FormEvent, useEffect, useRef, useState } from "react";
import { useNavigate } from "react-router-dom";
import { supabase } from "@/integrations/supabase/client";
import { useAuth } from "@/contexts/AuthContext";
import { Card } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { useToast } from "@/hooks/use-toast";
import { PLATE_REGEX } from "@/lib/format";
import { CheckCircle2, Camera, IdCard, Car, Sparkles } from "lucide-react";

const steps = ["License", "Vehicle", "Face capture", "Done"] as const;

export default function Onboarding() {
  const { user, loading } = useAuth();
  const nav = useNavigate();
  const { toast } = useToast();
  const [step, setStep] = useState(0);

  // license
  const [licNumber, setLicNumber] = useState("");
  const [licName, setLicName] = useState("");
  const [licExpiry, setLicExpiry] = useState("");

  // vehicle
  const [plate, setPlate] = useState("");
  const [make, setMake] = useState("");
  const [model, setModel] = useState("");
  const [color, setColor] = useState("");
  const [vehicleType, setVehicleType] = useState("Sedan");

  // face
  const videoRef = useRef<HTMLVideoElement>(null);
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [faceDataUrl, setFaceDataUrl] = useState<string | null>(null);
  const [streamOn, setStreamOn] = useState(false);
  const [systemUserId, setSystemUserId] = useState<string | null>(null);

  useEffect(() => {
    if (!loading && !user) nav("/auth");
    if (user) {
      supabase
        .from("profiles")
        .select("system_user_id, onboarding_complete")
        .eq("id", user.id)
        .single()
        .then(({ data }) => {
          if (data?.system_user_id) setSystemUserId(data.system_user_id);
          if (data?.onboarding_complete) nav("/app");
        });
    }
  }, [user, loading, nav]);

  const startCam = async () => {
    try {
      const stream = await navigator.mediaDevices.getUserMedia({ video: true });
      if (videoRef.current) {
        videoRef.current.srcObject = stream;
        await videoRef.current.play();
        setStreamOn(true);
      }
    } catch (e) {
      toast({ title: "Camera unavailable", description: "Skip is fine for demo", variant: "destructive" });
    }
  };

  const capture = () => {
    if (!videoRef.current || !canvasRef.current) return;
    const v = videoRef.current;
    const c = canvasRef.current;
    c.width = v.videoWidth;
    c.height = v.videoHeight;
    c.getContext("2d")?.drawImage(v, 0, 0);
    setFaceDataUrl(c.toDataURL("image/jpeg", 0.7));
    (v.srcObject as MediaStream | null)?.getTracks().forEach((t) => t.stop());
    setStreamOn(false);
  };

  const saveLicense = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    const { error } = await supabase
      .from("driving_licenses")
      .upsert(
        {
          user_id: user.id,
          license_number: licNumber.trim(),
          name_on_license: licName.trim(),
          expiry_date: licExpiry || null,
          verified: true, // mocked
        },
        { onConflict: "user_id" },
      );
    if (error) return toast({ title: "Save failed", description: error.message, variant: "destructive" });
    setStep(1);
  };

  const saveVehicle = async (e: FormEvent) => {
    e.preventDefault();
    if (!user) return;
    if (!PLATE_REGEX.test(plate.trim().toUpperCase())) {
      return toast({ title: "Invalid plate format", description: "Expected MH-12-AB-1234", variant: "destructive" });
    }
    const { error } = await supabase.from("vehicles").insert({
      user_id: user.id,
      number_plate: plate.trim().toUpperCase(),
      make: make.trim() || null,
      model: model.trim() || null,
      color: color.trim() || null,
      vehicle_type: vehicleType,
      is_primary: true,
    });
    if (error) return toast({ title: "Save failed", description: error.message, variant: "destructive" });
    setStep(2);
  };

  const finish = async () => {
    if (!user) return;
    await supabase
      .from("profiles")
      .update({ face_photo_url: faceDataUrl, onboarding_complete: true })
      .eq("id", user.id);
    setStep(3);
    setTimeout(() => nav("/app"), 1500);
  };

  return (
    <div className="min-h-screen bg-background">
      <div className="container max-w-3xl py-12">
        <div className="mb-8">
          <div className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">
            Profile setup · {systemUserId ?? "—"}
          </div>
          <h1 className="mt-2 font-display text-3xl font-bold">Complete your driver profile</h1>
        </div>

        {/* steps */}
        <ol className="mb-8 grid grid-cols-4 gap-2 text-xs">
          {steps.map((s, i) => (
            <li
              key={s}
              className={`rounded border px-3 py-2 text-center ${
                i === step
                  ? "border-primary bg-primary text-primary-foreground"
                  : i < step
                    ? "border-status-free bg-status-free-bg text-status-free"
                    : "border-border bg-card text-muted-foreground"
              }`}
            >
              {i + 1}. {s}
            </li>
          ))}
        </ol>

        {step === 0 && (
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <IdCard className="h-5 w-5 text-accent" />
              <h2 className="font-display text-xl font-semibold">Driving license</h2>
              <span className="ml-auto rounded border border-status-reserved/30 bg-status-reserved-bg px-2 py-0.5 text-[10px] font-medium text-status-reserved">
                AI Vision: Simulated
              </span>
            </div>
            <form onSubmit={saveLicense} className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="lic">License number</Label>
                <Input id="lic" required value={licNumber} onChange={(e) => setLicNumber(e.target.value)} placeholder="MH-1420180012345" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="ln">Name on license</Label>
                <Input id="ln" required value={licName} onChange={(e) => setLicName(e.target.value)} />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="exp">Expiry date</Label>
                <Input id="exp" type="date" value={licExpiry} onChange={(e) => setLicExpiry(e.target.value)} />
              </div>
              <div className="md:col-span-2 flex justify-end">
                <Button type="submit">Continue</Button>
              </div>
            </form>
          </Card>
        )}

        {step === 1 && (
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <Car className="h-5 w-5 text-accent" />
              <h2 className="font-display text-xl font-semibold">Primary vehicle</h2>
            </div>
            <form onSubmit={saveVehicle} className="grid gap-4 md:grid-cols-2">
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="plate">Number plate</Label>
                <Input
                  id="plate"
                  required
                  value={plate}
                  onChange={(e) => setPlate(e.target.value.toUpperCase())}
                  placeholder="MH-12-AB-1234"
                  className="font-mono uppercase"
                />
                <p className="text-xs text-muted-foreground">Format: SS-DD-LL-NNNN (state-district-letters-number)</p>
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="make">Make</Label>
                <Input id="make" value={make} onChange={(e) => setMake(e.target.value)} placeholder="Maruti" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="model">Model</Label>
                <Input id="model" value={model} onChange={(e) => setModel(e.target.value)} placeholder="Swift" />
              </div>
              <div className="space-y-1.5">
                <Label htmlFor="color">Color</Label>
                <Input id="color" value={color} onChange={(e) => setColor(e.target.value)} placeholder="White" />
              </div>
              <div className="space-y-1.5 md:col-span-2">
                <Label htmlFor="vtype">Vehicle type</Label>
                <select
                  id="vtype"
                  value={vehicleType}
                  onChange={(e) => setVehicleType(e.target.value)}
                  className="flex h-10 w-full rounded-md border border-input bg-background px-3 text-sm"
                >
                  {["Hatchback", "Sedan", "SUV", "MUV", "Coupe", "Pickup", "Van", "Bike", "Other"].map((t) => (
                    <option key={t} value={t}>{t}</option>
                  ))}
                </select>
              </div>
              <div className="md:col-span-2 flex justify-between">
                <Button type="button" variant="ghost" onClick={() => setStep(0)}>Back</Button>
                <Button type="submit">Continue</Button>
              </div>
            </form>
          </Card>
        )}

        {step === 2 && (
          <Card className="p-6">
            <div className="mb-4 flex items-center gap-2">
              <Camera className="h-5 w-5 text-accent" />
              <h2 className="font-display text-xl font-semibold">Face enrollment</h2>
              <span className="ml-auto rounded border border-status-reserved/30 bg-status-reserved-bg px-2 py-0.5 text-[10px] font-medium text-status-reserved">
                AI Vision: Simulated
              </span>
            </div>

            <div className="grid place-items-center gap-4">
              <div className="aspect-video w-full max-w-md overflow-hidden rounded-md border border-border bg-surface-2">
                {faceDataUrl ? (
                  <img src={faceDataUrl} alt="Captured face" className="h-full w-full object-cover" />
                ) : (
                  <video ref={videoRef} className="h-full w-full object-cover" muted playsInline />
                )}
              </div>
              <canvas ref={canvasRef} className="hidden" />
              <div className="flex gap-2">
                {!streamOn && !faceDataUrl && <Button onClick={startCam}>Start camera</Button>}
                {streamOn && <Button onClick={capture}>Capture</Button>}
                {faceDataUrl && (
                  <Button variant="outline" onClick={() => { setFaceDataUrl(null); startCam(); }}>
                    Retake
                  </Button>
                )}
              </div>
            </div>

            <div className="mt-6 flex justify-between">
              <Button variant="ghost" onClick={() => setStep(1)}>Back</Button>
              <Button onClick={finish}>{faceDataUrl ? "Finish setup" : "Skip & finish"}</Button>
            </div>
          </Card>
        )}

        {step === 3 && (
          <Card className="p-10 text-center">
            <CheckCircle2 className="mx-auto h-12 w-12 text-status-free" />
            <h2 className="mt-4 font-display text-2xl font-bold">You're all set</h2>
            <p className="mt-2 text-muted-foreground">
              Redirecting to your dashboard… <Sparkles className="inline h-4 w-4" />
            </p>
          </Card>
        )}
      </div>
    </div>
  );
}