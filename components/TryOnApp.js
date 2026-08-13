"use client";

import { useEffect, useMemo, useRef, useState } from "react";
import {
  accessories,
  bodyTypes,
  clothes,
  skinTones,
  steps,
  styles,
} from "@/lib/data";
import { getRecommendations } from "@/lib/recommend";
import { Choice, Panel, StampButton } from "@/components/ui";

const STEP_ORDER = steps.map((s) => s.id);

const FITTING_LINES = [
  "Checking the photo crop",
  "Matching cloth against skin undertone",
  "Pulling pieces that sit on this frame",
  "Pinning looks to the rack",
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
  const fileRef = useRef(null);

  const stepIndex = STEP_ORDER.indexOf(step);

  const rack = useMemo(
    () => getRecommendations(clothes, { skinTone, bodyType, style }),
    [skinTone, bodyType, style]
  );

  const outfit = clothes.find((item) => item.id === outfitId) || rack[0] || clothes[0];
  const accessory = accessories.find((item) => item.id === accessoryId);

  useEffect(() => {
    if (step !== "fitting") return;

    setFittingLine(0);
    const tick = setInterval(() => {
      setFittingLine((n) => (n + 1) % FITTING_LINES.length);
    }, 700);
    const done = setTimeout(() => setStep("rack"), 2400);

    return () => {
      clearInterval(tick);
      clearTimeout(done);
    };
  }, [step]);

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

  function resetSession(full) {
    setOutfitId(null);
    setAccessoryId("");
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
      <header className="flex items-end justify-between gap-4 border-b-2 border-ink px-5 py-4 md:px-8">
        <div>
          <p className="text-[11px] uppercase tracking-[0.28em] text-mute">
            Aura · Issue 01
          </p>
          <p className="font-display text-3xl leading-none tracking-tight">
            TryOn IQ
          </p>
        </div>
        <p className="hidden text-right text-[11px] uppercase tracking-[0.18em] text-mute sm:block">
          Fitting room
          <br />
          Not a filter mill
        </p>
      </header>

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
              className={`min-w-[4.6rem] flex-1 border-r-2 border-ink px-3 py-2 text-left last:border-r-0 ${
                current ? "bg-ink text-paper" : "bg-paper text-ink"
              } ${reached ? "opacity-100" : "opacity-35"}`}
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

        {step === "fitting" && <Fitting line={fittingLine} />}

        {step === "rack" && (
          <Rack
            rack={rack}
            style={style}
            outfitId={outfit?.id}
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
            outfit={outfit}
            rack={rack}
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
            outfit={outfit}
            accessory={accessory}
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
            <p key={copy} className="flex gap-10">
              {clothes.map((item) => (
                <span key={`${copy}-${item.id}`}>{item.name}</span>
              ))}
            </p>
          ))}
        </div>
      </div>

      <div className="mt-12 grid items-end gap-10 md:grid-cols-[1.4fr_1fr]">
        <div>
          <p className="text-[12px] uppercase tracking-[0.3em] text-mute">
            Aura presents
          </p>
          <h1 className="mt-3 font-display text-[clamp(3.4rem,9vw,7rem)] leading-[0.86] tracking-[-0.03em]">
            The trial
            <br />
            room,
            <br />
            on paper.
          </h1>
          <p className="mt-6 max-w-md text-[15px] leading-relaxed text-mute">
            Bring a photo. Pick undertone and frame. We pin a short rack. You
            try the cloth, then the extra. No glow. No filter soup.
          </p>
          <div className="mt-8">
            <StampButton onClick={onStart}>Start try-on</StampButton>
          </div>
        </div>

        <Panel className="p-6">
          <p className="text-[11px] uppercase tracking-[0.2em] text-mute">
            How it runs
          </p>
          <ol className="mt-4 space-y-3 font-display text-2xl leading-tight">
            <li>01  Drop a standing photo</li>
            <li>02  Mark skin + frame</li>
            <li>03  Pull a look</li>
            <li>04  Stamp the finish</li>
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
        <p className="text-[12px] uppercase tracking-[0.22em] text-mute">01 Photo</p>
        <h2 className="mt-2 font-display text-5xl leading-none">Upload a standing shot</h2>
        <p className="mt-4 text-[15px] leading-relaxed text-mute">
          Even light, full torso, no heavy crop. This stays in the browser for
          this sitting only.
        </p>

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
          className={`mt-8 flex min-h-56 w-full flex-col items-center justify-center border-2 border-dashed px-6 py-10 text-center ${
            dragging ? "border-stamp bg-stamp/10" : "border-ink bg-card"
          }`}
        >
          {photo ? (
            <img
              src={photo}
              alt="Uploaded"
              className="max-h-72 w-auto border-2 border-ink object-cover"
            />
          ) : (
            <>
              <span className="font-display text-3xl">Drop the print</span>
              <span className="mt-2 text-[12px] uppercase tracking-[0.16em] text-mute">
                or click to browse
              </span>
            </>
          )}
        </button>
      </div>

      <div>
        <p className="text-[12px] uppercase tracking-[0.22em] text-mute">
          Notes for the rack
        </p>
        <h3 className="mt-2 font-display text-3xl">Undertone</h3>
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

        <h3 className="mt-8 font-display text-3xl">Frame</h3>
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
            Pull the rack
          </StampButton>
        </div>
      </div>
    </div>
  );
}

function Fitting({ line }) {
  return (
    <div className="mx-auto max-w-lg py-16 text-center">
      <p className="text-[12px] uppercase tracking-[0.22em] text-mute">02 Rack</p>
      <h2 className="mt-3 font-display text-5xl">At the rail</h2>
      <div className="mx-auto mt-8 h-1 w-24 bg-ink fitting-tick" />
      <p className="mt-8 font-display text-2xl">{FITTING_LINES[line]}</p>
      <p className="mt-3 text-[13px] uppercase tracking-[0.16em] text-mute">
        Hold still — this is a short pull, not a scan
      </p>
    </div>
  );
}

function Rack({ rack, style, outfitId, onStyle, onPick, onBack }) {
  return (
    <div>
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <p className="text-[12px] uppercase tracking-[0.22em] text-mute">03 Looks</p>
          <h2 className="mt-2 font-display text-5xl leading-none">Pinned for you</h2>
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
        {rack.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onPick(item.id)}
            className={`border-2 bg-card p-0 text-left transition-transform hover:-translate-y-1 ${
              outfitId === item.id ? "border-stamp" : "border-ink"
            }`}
          >
            <div className="flex h-36 items-end justify-between border-b-2 border-ink px-4 py-3">
              <span
                className="h-20 w-16 border-2 border-ink"
                style={{ backgroundColor: item.hex }}
              />
              <span className="text-[11px] uppercase tracking-[0.16em]">
                {item.style}
              </span>
            </div>
            <div className="p-4">
              <h3 className="font-display text-2xl leading-tight">{item.name}</h3>
              <p className="mt-1 text-sm text-mute">{item.pair}</p>
              <p className="mt-4 text-[11px] uppercase tracking-[0.16em]">
                Try this look →
              </p>
            </div>
          </button>
        ))}
      </div>

      {rack.length === 0 && (
        <p className="mt-8 text-mute">Nothing on this rail. Flip the style tabs.</p>
      )}

      <div className="mt-8">
        <StampButton tone="paper" onClick={onBack}>
          Back
        </StampButton>
      </div>
    </div>
  );
}

function Mirror({ photo, outfit, rack, onPickOutfit, onBack, onNext }) {
  return (
    <div className="grid gap-8 md:grid-cols-2">
      <div>
        <p className="text-[12px] uppercase tracking-[0.22em] text-mute">04 Mirror</p>
        <h2 className="mt-2 font-display text-5xl leading-none">On the body</h2>
        <p className="mt-4 text-[15px] text-mute">
          Cloth color sits over the torso as a standing check. Switch looks from
          the strip.
        </p>

        <Panel className="relative mt-6 overflow-hidden">
          {photo ? (
            <img src={photo} alt="Your photo" className="block w-full object-cover" />
          ) : (
            <div className="flex h-80 items-center justify-center text-mute">
              No photo
            </div>
          )}
          {photo && (
            <div
              className="pointer-events-none absolute left-[18%] right-[18%] top-[30%] bottom-[14%] border border-ink/40 mix-blend-multiply opacity-60"
              style={{ backgroundColor: outfit.hex }}
            />
          )}
          <p className="absolute bottom-3 left-3 border-2 border-ink bg-paper px-2 py-1 text-[11px] uppercase tracking-[0.14em]">
            {outfit.name}
          </p>
        </Panel>
      </div>

      <div>
        <h3 className="font-display text-3xl">This look</h3>
        <p className="mt-2 text-mute">
          {outfit.name} · {outfit.pair}
        </p>
        <p className="mt-6 text-[11px] uppercase tracking-[0.16em] text-mute">
          Swap from the rack
        </p>
        <div className="mt-3 flex flex-col gap-2">
          {rack.map((item) => (
            <button
              key={item.id}
              type="button"
              onClick={() => onPickOutfit(item.id)}
              className={`flex items-center gap-3 border-2 px-3 py-2 text-left ${
                item.id === outfit.id ? "border-ink bg-ink text-paper" : "border-ink bg-card"
              }`}
            >
              <span
                className="h-8 w-8 border border-current"
                style={{ backgroundColor: item.hex }}
              />
              <span className="font-display text-xl leading-none">{item.name}</span>
            </button>
          ))}
        </div>
        <div className="mt-8 flex flex-wrap gap-3">
          <StampButton tone="paper" onClick={onBack}>
            Back
          </StampButton>
          <StampButton onClick={onNext}>Add finishing</StampButton>
        </div>
      </div>
    </div>
  );
}

function Finish({ accessoryId, onPick, onBack, onNext }) {
  return (
    <div>
      <p className="text-[12px] uppercase tracking-[0.22em] text-mute">05 Finish</p>
      <h2 className="mt-2 font-display text-5xl leading-none">One extra</h2>
      <p className="mt-4 max-w-lg text-[15px] text-mute">
        Pick a piece or skip. The look still prints without it.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {accessories.map((item) => (
          <button
            key={item.id}
            type="button"
            onClick={() => onPick(accessoryId === item.id ? "" : item.id)}
            className={`border-2 p-5 text-left ${
              accessoryId === item.id ? "border-stamp bg-card" : "border-ink bg-card"
            }`}
          >
            <p className="text-[11px] uppercase tracking-[0.16em] text-mute">
              {accessoryId === item.id ? "On" : "Off"}
            </p>
            <h3 className="mt-2 font-display text-3xl">{item.name}</h3>
            <p className="mt-2 text-sm text-mute">{item.note}</p>
          </button>
        ))}
      </div>

      <div className="mt-8 flex flex-wrap gap-3">
        <StampButton tone="paper" onClick={onBack}>
          Back
        </StampButton>
        <StampButton onClick={onNext}>View complete look</StampButton>
      </div>
    </div>
  );
}

function Look({ photo, outfit, accessory, onDelete, onAnother, onBack }) {
  return (
    <div className="grid gap-8 md:grid-cols-[1.1fr_0.9fr]">
      <Panel className="relative overflow-hidden">
        {photo ? (
          <img src={photo} alt="Final look" className="block w-full object-cover" />
        ) : null}
        {photo && (
          <div
            className="pointer-events-none absolute left-[18%] right-[18%] top-[30%] bottom-[14%] mix-blend-multiply opacity-60"
            style={{ backgroundColor: outfit.hex }}
          />
        )}
      </Panel>

      <div>
        <p className="text-[12px] uppercase tracking-[0.22em] text-mute">06 Look</p>
        <h2 className="mt-2 font-display text-5xl leading-none">Your complete look</h2>

        <Panel className="mt-6 p-5">
          <p className="text-[11px] uppercase tracking-[0.2em] text-mute">
            Fitting ticket
          </p>
          <dl className="mt-4 space-y-3">
            <div className="flex justify-between gap-4 border-b border-ink/20 pb-2">
              <dt className="text-mute">Cloth</dt>
              <dd className="font-display text-xl leading-none">{outfit.name}</dd>
            </div>
            <div className="flex justify-between gap-4 border-b border-ink/20 pb-2">
              <dt className="text-mute">With</dt>
              <dd>{outfit.pair}</dd>
            </div>
            <div className="flex justify-between gap-4">
              <dt className="text-mute">Finish</dt>
              <dd>{accessory ? accessory.name : "None"}</dd>
            </div>
          </dl>
        </Panel>

        <div className="mt-8 flex flex-wrap gap-3">
          <StampButton tone="paper" onClick={onBack}>
            Back
          </StampButton>
          <StampButton tone="paper" onClick={onAnother}>
            Try another look
          </StampButton>
          <StampButton tone="stamp" onClick={onDelete}>
            Delete photo
          </StampButton>
        </div>
      </div>
    </div>
  );
}
