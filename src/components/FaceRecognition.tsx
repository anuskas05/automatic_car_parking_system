import { useEffect, useRef, useState } from "react";
import * as faceapi from "face-api.js";
import { ref, set } from "firebase/database";
import { database } from "@/firebase";

export default function FaceRecognition() {

  const videoRef = useRef<HTMLVideoElement>(null);

  const [loading, setLoading] = useState(true);
  const [result, setResult] = useState("");

  useEffect(() => {

    loadModels();

  }, []);

  // =========================
  // LOAD FACE API MODELS
  // =========================

  const loadModels = async () => {

    const MODEL_URL = "/models/";

    try {

      // FACE API MODELS

      await faceapi.nets.tinyFaceDetector.loadFromUri(MODEL_URL);

      await faceapi.nets.faceLandmark68Net.loadFromUri(MODEL_URL);

      await faceapi.nets.faceRecognitionNet.loadFromUri(MODEL_URL);

      console.log("✅ Face API Models Loaded");

      startVideo();

      setLoading(false);

    } catch (error) {

      console.log("Model Loading Error:", error);

    }

  };

  // =========================
  // START CAMERA
  // =========================

  const startVideo = async () => {

    try {

      const stream = await navigator.mediaDevices.getUserMedia({
        video: true
      });

      if (videoRef.current) {

        videoRef.current.srcObject = stream;

      }

    } catch (err) {

      console.log(err);

    }

  };

  // =========================
  // VERIFY FACE
  // =========================

  const verifyFace = async () => {

    if (!videoRef.current) return;

    // DETECT FACE

    const detection = await faceapi
      .detectSingleFace(
        videoRef.current,
        new faceapi.TinyFaceDetectorOptions({
          inputSize: 320,
          scoreThreshold: 0.8,
        })
      )
      .withFaceLandmarks()
      .withFaceDescriptor();

    // =========================
    // FACE CHECK
    // =========================

    if (detection && detection.detection.score > 0.85) {

      setResult("✅ Authorized Face Detected");

      // OPEN GATE

      await set(ref(database, "gate"), "OPEN");

      // AUTO CLOSE AFTER 5 SEC

      setTimeout(async () => {

        await set(ref(database, "gate"), "CLOSED");

      }, 5000);

    } else {

      setResult("❌ No Face Detected");

      await set(ref(database, "gate"), "CLOSED");

    }

  };

  return (

    <div className="space-y-4">

      <video
        ref={videoRef}
        autoPlay
        muted
        width="400"
        height="300"
        className="rounded-xl border"
      />

      {loading ? (

        <p>Loading AI Models...</p>

      ) : (

        <button
          onClick={verifyFace}
          className="rounded-lg bg-black px-4 py-2 text-white"
        >
          Verify Face
        </button>

      )}

      {result && (

        <p className="text-lg font-semibold">
          {result}
        </p>

      )}

    </div>

  );

}
