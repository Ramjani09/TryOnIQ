"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  accessories,
  bodyTypes,
  clothes,
  samplePhotos,
  skinTones,
  steps,
  styles,
} from "@/lib/data";
import { pinRack } from "@/lib/recommend";
import { generateTryOnImage } from "@/lib/tryonCanvas";
import { AccessoryOverlay, Badge, Choice, GarmentOverlay, Panel, StampButton } from "@/components/ui";

const STEP_ORDER = steps.map((s) => s.id);

const FITTING_LINES = [
  "Checking photo composition & torso alignment",
  "Analyzing undertones & complexion match",
  "Evaluating frame silhouette against trial rack",
  "Calling Gemini AI multi-model recommendation engine",
  "Pinning top-rated looks to your rack",
];

function readFile(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(reader.error);
    reader.readAsDataURL(file);
  });
}

export default function TryOnApp() {
  const [step, setStep] = useState("home");
  const [photo, setPhoto] = useState("");
  const [skinTone, setSkinTone] = useState("warm");
  const [bodyType, setBodyType] = useState("rectangle");
  const [style, setStyle] = useState("casual");
  const [outfitId, setOutfitId] = useState(null);
  const [accessoryId, setAccessoryId] = useState("");
  const [fittingLine, setFittingLine] = useState(0);
  const [dragging, setDragging] = useState(false);
  const [pinnedIds, setPinnedIds] = useState([]);
  const [fitterNote, setFitterNote] = useState("");
  const [fitterError, setFitterError] = useState("");
  const [fitNonce, setFitNonce] = useState(0);
  const [customKey, setCustomKey] = useState("");
  const [showKeyModal, setShowKeyModal] = useState(false);
  const [overlayOpacity, setOverlayOpacity] = useState(0.90);
  const [overlayMode, setOverlayMode] = useState("ai_synth");
  const [offsetY, setOffsetY] = useState(0);
  const [scale, setScale] = useState(1.0);
  const [aiTryOnPhoto, setAiTryOnPhoto] = useState("");
  const [isSynthesizing, setIsSynthesizing] = useState(false);
  const fileRef = useRef(null);

  const stepIndex = STEP_ORDER.indexOf(step);

  const rack = useMemo(
    () =>
      pinRack(clothes, {
        skinTone,
        bodyType,
        style,
        recommendedIds: pinnedIds,
      }),
    [skinTone, bodyType, style, pinnedIds]
  );

  const outfit = clothes.find((item) => item.id === outfitId) || rack[0] || clothes[0];
  const accessory = accessories.find((item) => item.id === accessoryId);

  // Auto-generate photo of person wearing the recommended clothes
  useEffect(() => {
    if (!photo || !outfit) return;

    let isCurrent = true;
    setIsSynthesizing(true);

    generateTryOnImage({
      photo,
      outfit,
      accessory,
      opacity: overlayOpacity,
      offsetY,
      scale,
    }).then((res) => {
      if (isCurrent) {
        setAiTryOnPhoto(res);
        setIsSynthesizing(false);
      }
    });

    return () => {
      isCurrent = false;
    };
  }, [photo, outfit, accessory, overlayOpacity, offsetY, scale]);

  useEffect(() => {
    if (step !== "fitting") return;

    let cancelled = false;
    setFittingLine(0);
    setFitterError("");

    const tick = setInterval(() => {
      setFittingLine((n) => (n + 1) % FITTING_LINES.length);
    }, 700);

    async function runFit() {
      try {
        const headers = { "Content-Type": "application/json" };
        if (customKey.trim()) {
          headers["x-gemini-key"] = customKey.trim();
        }

        const response = await fetch("/api/analyze", {
          method: "POST",
          headers,
          body: JSON.stringify({
            image: photo,
            skinTone,
            bodyType,
            style,
            customApiKey: customKey.trim() || undefined,
          }),
        });

        const data = await response.json();
        if (!response.ok) {
          throw new Error(data.error || "Gemini could not process the photo.");
        }

        if (cancelled) return;
        if (data.skinTone) setSkinTone(data.skinTone);
        if (data.bodyType) setBodyType(data.bodyType);
        if (data.style) setStyle(data.style);
        setPinnedIds(data.recommendedIds || []);
        setFitterNote(
          data.note || "AI analyzed undertone & silhouette for best rack placement."
        );
        setStep("rack");
      } catch (error) {
        if (cancelled) return;
        setFitterError(error.message);
      }
    }

    runFit();

    return () => {
      cancelled = true;
      clearInterval(tick);
    };
  }, [step, fitNonce, photo, customKey]);

  useEffect(() => {
    if (rack.length && !rack.some((item) => item.id === outfitId)) {
      setOutfitId(rack[0].id);
    }
  }, [rack, outfitId]);

  async function takeFile(file) {
    if (!file || !file.type.startsWith("image/")) return;
    const data = await readFile(file);
    setPhoto(data);
  }

  function pickSamplePhoto(sample) {
    setPhoto(sample.data);
    setSkinTone(sample.skinTone);
    setBodyType(sample.bodyType);
    if (sample.style) setStyle(sample.style);
  }

  function resetSession(full) {
    setOutfitId(null);
    setAccessoryId("");
    setPinnedIds([]);
    setFitterNote("");
    setFitterError("");
    setOffsetY(0);
    setScale(1.0);
    setAiTryOnPhoto("");
    setOverlayMode("ai_synth");
    if (full) {
      setPhoto("");
      setSkinTone("warm");
      setBodyType("rectangle");
      setStyle("casual");
      setStep("home");
    } else {
      setStep("rack");
    }
  }

  function goBack() {
    if (stepIndex <= 0) return;
    const prev = STEP_ORDER[stepIndex - 1];
    if (prev === "fitting") {
      setStep("upload");
      return;
    }
    setStep(prev);
  }

  return (
    <div className="min-h-screen">
      <header className="flex items-center justify-between gap-4 border-b-2 border-ink px-5 py-4 md:px-8">
        <div>
          <div className="flex items-center gap-2">
            <p className="text-[11px] uppercase tracking-[0.28em] text-mute">
              Aura · Issue 01
            </p>
            <Badge tone="stamp">MVP Live</Badge>
          </div>
          <p className="font-display text-3xl leading-none tracking-tight">
            TryOn IQ
          </p>
        </div>

        <div className="flex items-center gap-3">
          <button
            type="button"
            onClick={() => setShowKeyModal(true)}
            className="border border-ink/40 bg-card px-3 py-1.5 text-[11px] uppercase tracking-[0.14em] transition-colors hover:border-ink hover:bg-paper"
          >
            ⚙️ {customKey ? "Custom API Key Active" : "API Config"}
          </button>

          <p className="hidden text-right text-[11px] uppercase tracking-[0.18em] text-mute sm:block">
            In-Store Fitting Room
            <br />
            AI Smart Styling
          </p>
        </div>
      </header>

      {showKeyModal && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink/50 p-4 backdrop-blur-xs">
          <Panel className="w-full max-w-md p-6 shadow-2xl">
            <h3 className="font-display text-3xl">Gemini API Key Config</h3>
            <p className="mt-2 text-xs text-mute leading-relaxed">
              By default, requests use the server-side key in <code className="bg-paper px-1 border border-ink/20">.env.local</code>. If you prefer to test with your own Google Gemini API key during the hackathon pitch, paste it below.
            </p>

            <input
              type="password"
              placeholder="Paste Google Gemini API Key (AIzaSy...)"
              value={customKey}
              onChange={(e) => setCustomKey(e.target.value)}
              className="mt-4 w-full border-2 border-ink bg-paper p-3 text-xs tracking-wide focus:outline-none"
            />

            <div className="mt-6 flex justify-end gap-3">
              {customKey && (
                <button
                  type="button"
                  onClick={() => setCustomKey("")}
                  className="border-2 border-ink px-4 py-2 text-xs uppercase tracking-wider bg-paper"
                >
                  Clear Key
                </button>
              )}
              <StampButton onClick={() => setShowKeyModal(false)}>Save & Close</StampButton>
            </div>
          </Panel>
        </div>
      )}

      <nav className="flex gap-0 overflow-x-auto border-b-2 border-ink">
        {steps.map((item, i) => {
          const reached = i <= stepIndex;
          const current = item.id === step;
          return (
            <button
              key={item.id}
              type="button"
              disabled={!reached || item.id === "fitting"}
              onClick={() => {
                if (item.id === "fitting") return;
                if (i <= stepIndex) setStep(item.id);
              }}
              className={`min-w-[4.6rem] flex-1 border-r-2 border-ink px-3 py-2 text-left last:border-r-0 transition-colors ${
                current ? "bg-ink text-paper" : "bg-paper text-ink"
              } ${reached ? "opacity-100 cursor-pointer" : "opacity-35 cursor-not-allowed"}`}
            >
              <span className="block font-display text-lg leading-none">{item.n}</span>
              <span className="text-[10px] uppercase tracking-[0.14em]">{item.label}</span>
            </button>
          );
        })}
      </nav>

      <main className="mx-auto max-w-5xl px-5 py-10 md:px-8 md:py-14">
        {step === "home" && <Home onStart={() => setStep("upload")} />}

        {step === "upload" && (
          <Upload
            photo={photo}
            dragging={dragging}
            fileRef={fileRef}
            skinTone={skinTone}
            bodyType={bodyType}
            onSkin={setSkinTone}
            onBody={setBodyType}
            onPickSample={pickSamplePhoto}
            onPick={() => fileRef.current?.click()}
            onFile={(e) => takeFile(e.target.files?.[0])}
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={(e) => {
              e.preventDefault();
              setDragging(false);
              takeFile(e.dataTransfer.files?.[0]);
            }}
            onBack={goBack}
            onContinue={() => setStep("fitting")}
          />
        )}

        {step === "fitting" && (
          <Fitting
            line={fittingLine}
            error={fitterError}
            onRetry={() => {
              setFitterError("");
              setFitNonce((n) => n + 1);
            }}
            onSkip={() => setStep("rack")}
          />
        )}

        {step === "rack" && (
          <Rack
            rack={rack}
            style={style}
            note={fitterNote}
            outfitId={outfit?.id}
            pinnedIds={pinnedIds}
            onStyle={setStyle}
            onPick={(id) => {
              setOutfitId(id);
              setStep("mirror");
            }}
            onBack={goBack}
          />
        )}

        {step === "mirror" && (
          <Mirror
            photo={photo}
            aiTryOnPhoto={aiTryOnPhoto}
            isSynthesizing={isSynthesizing}
            outfit={outfit}
            accessory={accessory}
            rack={rack}
            overlayOpacity={overlayOpacity}
            onChangeOpacity={setOverlayOpacity}
            overlayMode={overlayMode}
            onChangeMode={setOverlayMode}
            offsetY={offsetY}
            onChangeOffsetY={setOffsetY}
            scale={scale}
            onChangeScale={setScale}
            onPickOutfit={setOutfitId}
            onBack={goBack}
            onNext={() => setStep("finish")}
          />
        )}

        {step === "finish" && (
          <Finish
            accessoryId={accessoryId}
            onPick={setAccessoryId}
            onBack={goBack}
            onNext={() => setStep("look")}
          />
        )}

        {step === "look" && (
          <Look
            photo={photo}
            aiTryOnPhoto={aiTryOnPhoto}
            outfit={outfit}
            accessory={accessory}
            fitterNote={fitterNote}
            skinTone={skinTone}
            bodyType={bodyType}
            overlayOpacity={overlayOpacity}
            overlayMode={overlayMode}
            offsetY={offsetY}
            scale={scale}
            onDelete={() => resetSession(true)}
            onAnother={() => resetSession(false)}
            onBack={goBack}
          />
        )}
      </main>
    </div>
  );
}

function Home({ onStart }) {
  return (
    <div>
      <div className="overflow-hidden border-y-2 border-ink py-2">
        <div className="marquee-track flex w-max gap-10 text-[11px] uppercase tracking-[0.22em]">
          {[0, 1].map((copy) => (
            <p key={copy} className="flex gap-10 items-center">
              {clothes.map((item) => (
                <span key={`${copy}-${item.id}`} className="flex items-center gap-2">
                  <span>{item.icon}</span>
                  <span>{item.name}</span>
                </span>
              ))}
            </p>
          ))}
        </div>
      </div>

      <div className="mt-12 grid items-end gap-10 md:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="text-[12px] uppercase tracking-[0.3em] text-mute">
            Aura Presents · In-Store Innovation
          </p>
          <h1 className="mt-3 font-display text-[clamp(3.2rem,8.5vw,6.8rem)] leading-[0.88] tracking-[-0.03em]">
            The trial
            <br />
            room,
            <br />
            re-imagined.
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-mute">
            Upload your photo or select a demo model. Pick undertone and frame. Gemini AI pins custom looks to your rack. Try garments in real time without entering a fitting room line.
          </p>
          <div className="mt-8">
            <StampButton onClick={onStart}>Start Try-On Session →</StampButton>
          </div>
        </div>

        <Panel className="p-6">
          <p className="text-[11px] uppercase tracking-[0.2em] text-mute">
            Trial Room Flow
          </p>
          <ol className="mt-4 space-y-3 font-display text-2xl leading-tight">
            <li>01 Standing Photo / Demo Model</li>
            <li>02 Skin Undertone & Body Frame</li>
            <li>03 Gemini AI Rack Curation</li>
            <li>04 Interactive Visual Try-On</li>
            <li>05 Finish Accessories & Ticket</li>
          </ol>
        </Panel>
      </div>
    </div>
  );
}

function Upload({
  photo,
  dragging,
  fileRef,
  skinTone,
  bodyType,
  onSkin,
  onBody,
  onPickSample,
  onPick,
  onFile,
  onDragOver,
  onDragLeave,
  onDrop,
  onBack,
  onContinue,
}) {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <p className="text-[12px] uppercase tracking-[0.22em] text-mute">01 Photo Selection</p>
        <h2 className="mt-2 font-display text-5xl leading-none">Upload standing photo</h2>
        <p className="mt-4 text-[15px] leading-relaxed text-mute">
          Upload a full-length or upper-body photo, or tap a sample model below for instant hackathon testing.
        </p>

        <div className="mt-6">
          <p className="text-[11px] uppercase tracking-[0.16em] text-mute mb-3 font-semibold">
            ⚡ Quick Hackathon Demo Models:
          </p>
          <div className="grid grid-cols-3 gap-2">
            {samplePhotos.map((sample) => {
              const isSelected = photo === sample.data;
              return (
                <button
                  key={sample.id}
                  type="button"
                  onClick={() => onPickSample(sample)}
                  className={`border-2 p-2 text-center transition-all ${
                    isSelected ? "border-stamp bg-ink text-paper" : "border-ink bg-card hover:border-ink/60"
                  }`}
                >
                  <div className="h-16 w-full overflow-hidden border border-ink/20 bg-paper">
                    <img src={sample.data} alt={sample.name} className="h-full w-full object-cover" />
                  </div>
                  <p className="mt-2 font-display text-sm leading-tight">{sample.name}</p>
                  <p className="text-[9px] uppercase tracking-wider opacity-70">{sample.label}</p>
                </button>
              );
            })}
          </div>
        </div>

        <input
          ref={fileRef}
          type="file"
          accept="image/*"
          className="hidden"
          onChange={onFile}
        />

        <button
          type="button"
          onClick={onPick}
          onDragOver={onDragOver}
          onDragLeave={onDragLeave}
          onDrop={onDrop}
          className={`mt-6 flex min-h-48 w-full flex-col items-center justify-center border-2 border-dashed px-6 py-8 text-center transition-colors ${
            dragging ? "border-stamp bg-stamp/10" : "border-ink bg-card hover:bg-paper"
          }`}
        >
          {photo ? (
            <div className="flex flex-col items-center">
              <img
                src={photo}
                alt="Selected photo"
                className="max-h-60 w-auto border-2 border-ink object-contain shadow-md"
              />
              <span className="mt-3 text-xs uppercase tracking-wider underline text-mute">
                Click to change photo
              </span>
            </div>
          ) : (
            <>
              <span className="font-display text-3xl">Drop photo file here</span>
              <span className="mt-2 text-[12px] uppercase tracking-[0.16em] text-mute">
                or click to browse your computer
              </span>
            </>
          )}
        </button>
      </div>

      <div>
        <p className="text-[12px] uppercase tracking-[0.22em] text-mute">
          Shopper Preferences
        </p>
        <h3 className="mt-2 font-display text-3xl">Skin Undertone</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {skinTones.map((item) => (
            <Choice
              key={item.id}
              selected={skinTone === item.id}
              onClick={() => onSkin(item.id)}
            >
              {item.label}
            </Choice>
          ))}
        </div>

        <h3 className="mt-8 font-display text-3xl">Body Frame</h3>
        <div className="mt-3 flex flex-wrap gap-2">
          {bodyTypes.map((item) => (
            <Choice
              key={item.id}
              selected={bodyType === item.id}
              onClick={() => onBody(item.id)}
            >
              {item.label}
            </Choice>
          ))}
        </div>

        <div className="mt-10 flex flex-wrap gap-3">
          <StampButton tone="paper" onClick={onBack}>
            Back
          </StampButton>
          <StampButton onClick={onContinue} disabled={!photo}>
            Pull The Rack with Gemini AI →
          </StampButton>
        </div>
      </div>
    </div>
  );
}

function Fitting({ line, error, onRetry, onSkip }) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <p className="text-[12px] uppercase tracking-[0.22em] text-mute">02 Rack Curation</p>
      <h2 className="mt-3 font-display text-5xl">Gemini AI At The Rail</h2>
      <div className="mx-auto mt-8 h-1.5 w-32 bg-ink fitting-tick" />
      {error ? (
        <Panel className="mt-8 p-6 text-left border-stamp">
          <Badge tone="stamp">AI Service Notice</Badge>
          <p className="mt-3 font-display text-2xl leading-snug">{error}</p>
          <p className="mt-3 text-[13px] text-mute leading-relaxed">
            You can retry calling Google Gemini API or fall back to our built-in smart rack matching matrix for seamless pitch evaluation.
          </p>
          <div className="mt-6 flex flex-wrap gap-3">
            <StampButton tone="paper" onClick={onSkip}>
              Use Smart Local Rack
            </StampButton>
            <StampButton onClick={onRetry}>Retry Gemini AI</StampButton>
          </div>
        </Panel>
      ) : (
        <>
          <p className="mt-8 font-display text-2xl min-h-[3rem] transition-all">
            {FITTING_LINES[line]}
          </p>
          <p className="mt-3 text-[13px] uppercase tracking-[0.16em] text-mute">
            Analyzing photo against store catalog inventory
          </p>
        </>
      )}
    </div>
  );
}

function Rack({ rack, style, note, outfitId, pinnedIds, onStyle, onPick, onBack }) {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.22em] text-mute">03 Curated Rack</p>
          <h2 className="mt-2 font-display text-5xl leading-none">Pinned for your frame</h2>
          {note ? (
            <div className="mt-3 max-w-xl border-l-2 border-stamp pl-3 py-1">
              <p className="text-[11px] uppercase font-bold text-stamp tracking-wider">AI Fitter Note</p>
              <p className="text-[14px] leading-relaxed text-mute">{note}</p>
            </div>
          ) : null}
        </div>
        <div className="flex flex-wrap gap-2">
          {styles.map((item) => (
            <Choice
              key={item.id}
              selected={style === item.id}
              onClick={() => onStyle(item.id)}
            >
              {item.label}
            </Choice>
          ))}
        </div>
      </div>

      <div className="mt-8 grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {rack.map((item) => {
          const isPinned = pinnedIds.includes(item.id);
          const isSelected = outfitId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onPick(item.id)}
              className={`group border-2 bg-card p-0 text-left transition-all hover:-translate-y-1 hover:shadow-lg ${
                isSelected ? "border-stamp ring-2 ring-stamp" : "border-ink"
              }`}
            >
              <div className="relative flex h-40 items-center justify-center border-b-2 border-ink bg-paper p-4">
                {isPinned && (
                  <Badge tone="stamp" className="absolute top-3 left-3">
                    ★ Gemini Pick
                  </Badge>
                )}
                <span className="absolute top-3 right-3 text-2xl">{item.icon}</span>

                <div
                  className="h-24 w-20 border-2 border-ink flex items-center justify-center shadow-md transition-transform group-hover:scale-105"
                  style={{ backgroundColor: item.hex }}
                >
                  <span className="text-3xl drop-shadow">{item.icon}</span>
                </div>
              </div>

              <div className="p-4">
                <div className="flex items-center justify-between">
                  <h3 className="font-display text-2xl leading-tight">{item.name}</h3>
                  <span className="text-[11px] uppercase tracking-wider text-mute border border-ink/20 px-1.5 py-0.5">
                    {item.style}
                  </span>
                </div>
                <p className="mt-1 text-sm font-medium text-mute">{item.pair}</p>
                <p className="mt-2 text-xs text-mute/80 line-clamp-2">{item.desc}</p>
                <p className="mt-4 text-[11px] uppercase tracking-[0.16em] font-semibold text-ink group-hover:underline">
                  Try On This Look →
                </p>
              </div>
            </button>
          );
        })}
      </div>

      {rack.length === 0 && (
        <p className="mt-8 text-mute">No garments found for this style filter. Try switching tabs.</p>
      )}

      <div className="mt-8">
        <StampButton tone="paper" onClick={onBack}>
          Back
        </StampButton>
      </div>
    </div>
  );
}

function Mirror({
  photo,
  aiTryOnPhoto,
  isSynthesizing,
  outfit,
  accessory,
  rack,
  overlayOpacity,
  onChangeOpacity,
  overlayMode,
  onChangeMode,
  offsetY,
  onChangeOffsetY,
  scale,
  onChangeScale,
  onPickOutfit,
  onBack,
  onNext,
}) {
  const displayPhoto = (overlayMode === "ai_synth" && aiTryOnPhoto) ? aiTryOnPhoto : photo;

  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <p className="text-[12px] uppercase tracking-[0.22em] text-mute">04 Virtual Mirror</p>
        <h2 className="mt-2 font-display text-5xl leading-none">On-body preview</h2>
        <p className="mt-4 text-[15px] text-mute">
          Real-time try-on preview. The person in your photo is fitted with the recommended look below.
        </p>

        <Panel className="relative mt-6 overflow-hidden shadow-2xl">
          {isSynthesizing && (
            <div className="absolute inset-0 z-20 flex flex-col items-center justify-center bg-ink/60 p-4 backdrop-blur-xs text-paper">
              <div className="h-8 w-8 animate-spin rounded-full border-4 border-paper border-t-transparent mb-3" />
              <p className="font-display text-xl text-center">Fitting recommended garment onto person...</p>
            </div>
          )}

          {displayPhoto ? (
            <img src={displayPhoto} alt="On-body try-on photo" className="block w-full object-cover min-h-[380px]" />
          ) : (
            <div className="flex h-80 items-center justify-center text-mute">
              No photo loaded
            </div>
          )}

          <div className="absolute bottom-3 left-3 right-3 flex items-center justify-between border-2 border-ink bg-paper px-3 py-2 text-[11px] uppercase tracking-[0.14em] shadow-md">
            <span className="font-bold flex items-center gap-1.5">
              <span>{outfit.icon}</span>
              <span>{outfit.name}</span>
            </span>
            <span className="font-bold text-stamp">
              {accessory ? `+ ${accessory.name}` : outfit.pair}
            </span>
          </div>
        </Panel>

        {/* Micro-Fit Position Adjustments */}
        <div className="mt-4 border-2 border-ink bg-card p-4 space-y-3">
          <p className="text-[11px] uppercase font-bold tracking-wider text-mute border-b border-ink/20 pb-2">
            🎛️ Fit & Position Controls
          </p>

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="block text-[11px] uppercase tracking-wider text-mute font-semibold mb-1">
                Vertical Height Shift: {offsetY}px
              </label>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => onChangeOffsetY(Math.max(-50, offsetY - 5))}
                  className="flex-1 border border-ink bg-paper py-1 text-xs font-bold hover:bg-ink hover:text-paper"
                >
                  ▲ Up
                </button>
                <button
                  type="button"
                  onClick={() => onChangeOffsetY(Math.min(50, offsetY + 5))}
                  className="flex-1 border border-ink bg-paper py-1 text-xs font-bold hover:bg-ink hover:text-paper"
                >
                  ▼ Down
                </button>
              </div>
            </div>

            <div>
              <label className="block text-[11px] uppercase tracking-wider text-mute font-semibold mb-1">
                Fit Scale: {Math.round(scale * 100)}%
              </label>
              <div className="flex gap-1">
                <button
                  type="button"
                  onClick={() => onChangeScale(Math.max(0.6, scale - 0.05))}
                  className="flex-1 border border-ink bg-paper py-1 text-xs font-bold hover:bg-ink hover:text-paper"
                >
                  - Narrow
                </button>
                <button
                  type="button"
                  onClick={() => onChangeScale(Math.min(1.4, scale + 0.05))}
                  className="flex-1 border border-ink bg-paper py-1 text-xs font-bold hover:bg-ink hover:text-paper"
                >
                  + Wide
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>

      <div>
        <h3 className="font-display text-3xl">Selected Garment</h3>
        <p className="mt-2 text-mute">
          {outfit.name} · {outfit.pair}
        </p>
        <p className="mt-6 text-[11px] uppercase tracking-[0.16em] text-mute font-semibold">
          Swap looks from rack
        </p>
        <div className="mt-3 flex flex-col gap-2 max-h-80 overflow-y-auto pr-1">
          {rack.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onPickOutfit(item.id)}
              className={`flex items-center justify-between border-2 p-3 text-left transition-colors ${
                item.id === outfit.id ? "border-stamp bg-ink text-paper" : "border-ink bg-card hover:bg-paper"
              }`}
            >
              <div className="flex items-center gap-3">
                <span className="text-xl">{item.icon}</span>
                <span
                  className="h-6 w-6 border border-current"
                  style={{ backgroundColor: item.hex }}
                />
                <span className="font-display text-xl leading-none">{item.name}</span>
              </div>
              <span className="text-xs uppercase tracking-wider opacity-80">{item.style}</span>
            </button>
          ))}
        </div>

        <div className="mt-8 flex flex-wrap gap-3">
          <StampButton tone="paper" onClick={onBack}>
            Back
          </StampButton>
          <StampButton onClick={onNext}>Add Finishing Accessories →</StampButton>
        </div>
      </div>
    </div>
  );
}

function Finish({ accessoryId, onPick, onBack, onNext }) {
  return (
    <div>
      <p className="text-[12px] uppercase tracking-[0.22em] text-mute">05 Accessories</p>
      <h2 className="mt-2 font-display text-5xl leading-none">Add finishing touches</h2>
      <p className="mt-4 max-w-lg text-[15px] text-mute">
        Select an accessory piece to complement your trial look. The accessory will render directly on your try-on photo.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {accessories.map((item) => {
          const isSelected = accessoryId === item.id;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => onPick(isSelected ? "" : item.id)}
              className={`border-2 p-5 text-left transition-all ${
                isSelected ? "border-stamp bg-ink text-paper shadow-md scale-102" : "border-ink bg-card hover:border-ink/70"
              }`}
            >
              <div className="flex justify-between items-center">
                <span className="text-3xl">{item.icon}</span>
                <Badge tone={isSelected ? "stamp" : "paper"}>
                  {isSelected ? "Selected ✓" : "Add"}
                </Badge>
              </div>
              <h3 className="mt-3 font-display text-3xl">{item.name}</h3>
              <p className={`mt-2 text-sm ${isSelected ? "text-paper/80" : "text-mute"}`}>{item.note}</p>
            </button>
          );
        })}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <StampButton tone="paper" onClick={onBack}>
          Back
        </StampButton>
        <StampButton onClick={onNext}>Generate Final Fitting Ticket →</StampButton>
      </div>
    </div>
  );
}

function Look({
  photo,
  aiTryOnPhoto,
  outfit,
  accessory,
  fitterNote,
  skinTone,
  bodyType,
  overlayOpacity,
  overlayMode,
  offsetY,
  scale,
  onDelete,
  onAnother,
  onBack,
}) {
  const displayPhoto = (overlayMode === "ai_synth" && aiTryOnPhoto) ? aiTryOnPhoto : photo;

  return (
    <div className="grid gap-8 md:grid-cols-[1.1fr_0.9fr]">
      <Panel className="relative overflow-hidden shadow-2xl">
        {displayPhoto ? (
          <img src={displayPhoto} alt="Final look" className="block w-full object-cover min-h-[420px]" />
        ) : null}
      </Panel>

      <div>
        <p className="text-[12px] uppercase tracking-[0.22em] text-mute">06 Trial Completed</p>
        <h2 className="mt-2 font-display text-5xl leading-none">Your Complete Look</h2>

        <Panel className="mt-6 p-6 shadow-md border-2 border-ink">
          <div className="flex justify-between items-center border-b-2 border-ink pb-3">
            <p className="text-[11px] uppercase tracking-[0.2em] font-bold text-stamp">
              Store Fitting Ticket
            </p>
            <span className="text-xs uppercase tracking-wider text-mute">Trial Room #04</span>
          </div>

          <dl className="mt-4 space-y-3">
            <div className="flex justify-between gap-4 border-b border-ink/20 pb-2">
              <dt className="text-mute text-xs uppercase tracking-wider">Garment Look</dt>
              <dd className="font-display text-xl leading-none flex items-center gap-2">
                <span>{outfit.icon}</span>
                <span>{outfit.name}</span>
              </dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-ink/20 pb-2">
              <dt className="text-mute text-xs uppercase tracking-wider">Pairing Pants</dt>
              <dd className="font-medium text-sm">{outfit.pair}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-ink/20 pb-2">
              <dt className="text-mute text-xs uppercase tracking-wider">Shopper Frame</dt>
              <dd className="text-sm capitalize">{skinTone} Undertone · {bodyType} Frame</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mute text-xs uppercase tracking-wider">Finishing Extra</dt>
              <dd className="text-sm font-medium flex items-center gap-1.5">
                {accessory ? (
                  <>
                    <span>{accessory.icon}</span>
                    <span>{accessory.name} ({accessory.note})</span>
                  </>
                ) : (
                  "None"
                )}
              </dd>
            </div>
          </dl>

          {fitterNote && (
            <div className="mt-6 border-t-2 border-dashed border-ink/30 pt-4">
              <p className="text-[11px] uppercase font-bold tracking-wider text-mute">AI Stylist Summary</p>
              <p className="mt-1 text-xs text-ink italic leading-relaxed">"{fitterNote}"</p>
            </div>
          )}
        </Panel>

        <div className="mt-8 flex flex-wrap gap-3">
          <StampButton tone="paper" onClick={onBack}>
            Back
          </StampButton>
          <StampButton tone="paper" onClick={onAnother}>
            Try Another Look
          </StampButton>
          <StampButton tone="stamp" onClick={onDelete}>
            Start Over / Reset Session
          </StampButton>
        </div>
      </div>
    </div>
  );
}
