"use client";

import { useRef, useState } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Camera, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Notice } from "@/components/outfit-card";
import { AREA_NAMES } from "@/lib/constants";
import { CATEGORIES, OCCASIONS, SIZES, label } from "@/lib/types";
import { listingSchema, type Description } from "./schema";
import { publishListing, uploadAndDescribe } from "./actions";

const MAX_INPUT = 10 * 1024 * 1024;
const MAX_EDGE = 1280;
const TARGET_BYTES = 900 * 1024; // stays under next's 1mb server action body cap with multipart overhead

type Form = {
  title: string;
  category: string;
  size: string;
  occasions: string[];
  price_per_day: string;
  deposit: string;
  style_tags: string[];
  care_notes: string;
  area: string;
};

const emptyForm = (area: string): Form => ({
  title: "", category: "", size: "", occasions: [], price_per_day: "", deposit: "", style_tags: ["", "", ""], care_notes: "", area,
});

const fromAi = (d: Description, area: string): Form => ({
  title: d.title, category: d.category, size: d.size_guess, occasions: d.occasions,
  price_per_day: String(d.price_per_day), deposit: String(d.deposit), style_tags: d.style_tags, care_notes: d.care_notes, area,
});

/** decode any image the browser can (incl. heic on safari), shrink to 1280px long edge, re-encode as jpeg */
async function toJpeg(file: File): Promise<Blob | null> {
  let bmp: ImageBitmap;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    return null;
  }
  const scale = Math.min(1, MAX_EDGE / Math.max(bmp.width, bmp.height));
  const canvas = document.createElement("canvas");
  canvas.width = Math.round(bmp.width * scale);
  canvas.height = Math.round(bmp.height * scale);
  const ctx = canvas.getContext("2d");
  if (!ctx) return null;
  ctx.fillStyle = "#fff"; // transparent pngs → white, not black
  ctx.fillRect(0, 0, canvas.width, canvas.height);
  ctx.drawImage(bmp, 0, 0, canvas.width, canvas.height);
  bmp.close();
  let blob: Blob | null = null;
  for (const q of [0.85, 0.72, 0.6, 0.45]) {
    blob = await new Promise<Blob | null>((r) => canvas.toBlob(r, "image/jpeg", q));
    if (!blob || blob.size <= TARGET_BYTES) break;
  }
  return blob && blob.size <= TARGET_BYTES ? blob : null;
}

type Stage = "pick" | "reading" | "not_outfit" | "review";

export function ListFlow({ defaultArea }: { defaultArea: string }) {
  const router = useRouter();
  const fileRef = useRef<HTMLInputElement>(null);
  const [stage, setStage] = useState<Stage>("pick");
  const [preview, setPreview] = useState<string | null>(null);
  const [photoUrl, setPhotoUrl] = useState("");
  const [banner, setBanner] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [form, setForm] = useState<Form>(emptyForm(defaultArea));
  const [aiForm, setAiForm] = useState<Form | null>(null);
  const [publishing, setPublishing] = useState(false);

  const set = <K extends keyof Form>(k: K, v: Form[K]) => setForm((f) => ({ ...f, [k]: v }));

  async function onPick(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = ""; // let the same file be picked again
    if (!file) return;
    setError(null);
    const looksImage = file.type.startsWith("image/") || /\.(heic|heif)$/i.test(file.name);
    if (!looksImage) return setError("that's not an image — pick a jpeg or png");
    if (file.size > MAX_INPUT) return setError("that photo's over 10mb — pick a smaller one");

    const jpeg = await toJpeg(file);
    if (!jpeg) return setError("couldn't read that photo — pick a jpeg or png");
    if (preview) URL.revokeObjectURL(preview);
    setPreview(URL.createObjectURL(jpeg));
    setStage("reading");

    const fd = new FormData();
    fd.append("photo", new File([jpeg], "photo.jpg", { type: "image/jpeg" }));
    let res;
    try {
      res = await uploadAndDescribe(fd);
    } catch {
      res = { ok: false as const, error: "upload failed — check your connection and try again" };
    }
    if (!res.ok) {
      setStage("pick");
      return setError(res.error);
    }
    setPhotoUrl(res.photo_url);
    if (!res.ai.ok) {
      setBanner(res.ai.reason === "rate_limit" ? res.ai.message : "ai is taking a breather — fill it in yourself, takes 30s");
      setForm(emptyForm(defaultArea));
      return setStage("review");
    }
    setBanner(null);
    const filled = fromAi(res.ai.data, defaultArea);
    if (!res.ai.data.is_outfit) {
      setAiForm(filled);
      return setStage("not_outfit");
    }
    setForm(filled);
    setStage("review");
  }

  async function onPublish(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    const payload = {
      ...form,
      title: form.title.trim(),
      price_per_day: form.price_per_day === "" ? NaN : Number(form.price_per_day),
      deposit: form.deposit === "" ? NaN : Number(form.deposit),
      style_tags: form.style_tags.map((t) => t.trim().toLowerCase()),
      care_notes: form.care_notes.trim(),
      photo_url: photoUrl,
    };
    const check = listingSchema.safeParse(payload);
    if (!check.success) {
      const issue = check.error.issues[0];
      return setError(`${label(String(issue.path[0] ?? "form"))}: ${issue.message.toLowerCase()}`);
    }
    setPublishing(true);
    let res;
    try {
      res = await publishListing(check.data);
    } catch {
      res = { ok: false as const, error: "couldn't publish — try again in a sec" };
    }
    if (!res.ok) {
      setPublishing(false);
      return setError(res.error);
    }
    toast("live on the map ✨");
    router.push(`/outfit/${res.id}`);
  }

  const retake = () => fileRef.current?.click();

  const picker = (
    <input ref={fileRef} type="file" accept="image/*" capture="environment" className="sr-only" onChange={onPick} aria-label="upload a photo" />
  );

  if (stage === "pick") {
    return (
      <div className="mx-auto max-w-md space-y-4">
        {picker}
        <button type="button" onClick={retake} className="brutal press flex aspect-[4/5] w-full flex-col items-center justify-center gap-3 rounded-2xl bg-lime p-6 text-center">
          <Camera className="size-12" strokeWidth={2.5} />
          <span className="text-xl font-bold">upload a photo</span>
          <span className="text-sm font-medium">full-length shot, good light. ai fills in the rest.</span>
        </button>
        {error && <Notice>{error}</Notice>}
      </div>
    );
  }

  const photo = preview && (
    <div className="brutal relative overflow-hidden rounded-2xl bg-muted">
      {/* eslint-disable-next-line @next/next/no-img-element -- local blob preview */}
      <img src={preview} alt="your outfit" className="aspect-[4/5] w-full object-cover" />
      {stage === "reading" && (
        <div className="absolute inset-0 flex items-end justify-center bg-white/40 p-4">
          <div className="absolute inset-0 animate-pulse bg-gradient-to-b from-transparent via-lime/50 to-transparent" />
          <span className="chip relative" data-on="true">reading the fit…</span>
        </div>
      )}
    </div>
  );

  if (stage === "reading") return <div className="mx-auto max-w-md">{photo}</div>;

  if (stage === "not_outfit") {
    return (
      <div className="mx-auto max-w-md space-y-4">
        {picker}
        {photo}
        <Notice tone="lime">that doesn&apos;t look like an outfit 👀 try a full-length shot</Notice>
        {error && <Notice>{error}</Notice>}
        <div className="flex flex-wrap gap-3">
          <Button onClick={retake}><RotateCcw /> retake</Button>
          <Button variant="outline" onClick={() => { setForm(aiForm ?? emptyForm(defaultArea)); setStage("review"); }}>
            it is an outfit, list it
          </Button>
        </div>
      </div>
    );
  }

  return (
    <div className="grid gap-6 md:grid-cols-[minmax(0,2fr)_minmax(0,3fr)] md:items-start">
      {picker}
      <div className="space-y-3 md:sticky md:top-24">
        {photo}
        <Button variant="outline" size="sm" onClick={retake}><RotateCcw /> retake photo</Button>
      </div>

      <form onSubmit={onPublish} className="brutal space-y-5 rounded-2xl p-4 md:p-6" noValidate>
        {banner && <Notice tone="lime">{banner}</Notice>}

        <Field id="title" label="title">
          <Input id="title" className={box} maxLength={60} value={form.title} onChange={(e) => set("title", e.target.value)} placeholder="mint chikankari kurta set" />
        </Field>

        <div className="grid grid-cols-2 gap-3">
          <Field id="category" label="category">
            <select id="category" className={box} value={form.category} onChange={(e) => set("category", e.target.value)}>
              <option value="" disabled>pick one</option>
              {CATEGORIES.map((c) => <option key={c} value={c}>{label(c)}</option>)}
            </select>
          </Field>
          <Field id="size" label="size">
            <select id="size" className={box} value={form.size} onChange={(e) => set("size", e.target.value)}>
              <option value="" disabled>pick one</option>
              {SIZES.map((s) => <option key={s} value={s}>{label(s)}</option>)}
            </select>
          </Field>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-bold">occasions <span className="font-medium text-muted-foreground">(up to 3)</span></legend>
          <div className="flex flex-wrap gap-2">
            {OCCASIONS.map((o) => {
              const on = form.occasions.includes(o);
              const full = !on && form.occasions.length >= 3;
              return (
                <button key={o} type="button" className="chip disabled:opacity-40" data-on={on} aria-pressed={on} disabled={full}
                  onClick={() => set("occasions", on ? form.occasions.filter((x) => x !== o) : [...form.occasions, o])}>
                  {label(o)}
                </button>
              );
            })}
          </div>
        </fieldset>

        <div className="grid grid-cols-2 gap-3">
          <Field id="price" label="price / day">
            <Rupee id="price" value={form.price_per_day} onChange={(v) => set("price_per_day", v)} placeholder="350" />
          </Field>
          <Field id="deposit" label="deposit">
            <Rupee id="deposit" value={form.deposit} onChange={(v) => set("deposit", v)} placeholder="1500" />
          </Field>
        </div>

        <fieldset className="space-y-2">
          <legend className="text-sm font-bold">style tags <span className="font-medium text-muted-foreground">(3)</span></legend>
          <div className="flex flex-wrap gap-2">
            {form.style_tags.map((t, i) => (
              <span key={i} className="chip px-2 focus-within:bg-lime">
                #
                <input aria-label={`style tag ${i + 1}`} className="w-24 bg-transparent outline-none" maxLength={20} value={t}
                  onChange={(e) => set("style_tags", form.style_tags.map((x, j) => (j === i ? e.target.value.toLowerCase() : x)))} />
              </span>
            ))}
          </div>
        </fieldset>

        <Field id="care" label="care notes">
          <Textarea id="care" className={box} maxLength={200} value={form.care_notes} onChange={(e) => set("care_notes", e.target.value)} placeholder="dry clean only" />
        </Field>

        <Field id="area" label="area">
          <select id="area" className={box} value={form.area} onChange={(e) => set("area", e.target.value)}>
            {AREA_NAMES.map((a) => <option key={a} value={a}>{a.toLowerCase()}</option>)}
          </select>
          <p className="text-xs font-medium text-muted-foreground">we only show a ~600m circle, never your address</p>
        </Field>

        {error && <Notice>{error}</Notice>}
        <Button type="submit" variant="secondary" size="lg" className="w-full" disabled={publishing}>
          {publishing ? "publishing…" : "publish ✨"}
        </Button>
      </form>
    </div>
  );
}

const box = "h-11 w-full rounded-lg border-2 border-black bg-white px-3 text-base font-medium";

function Field({ id, label: text, children }: { id: string; label: string; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label htmlFor={id} className="font-bold">{text}</Label>
      {children}
    </div>
  );
}

function Rupee({ id, value, onChange, placeholder }: { id: string; value: string; onChange: (v: string) => void; placeholder: string }) {
  return (
    <div className="flex h-11 items-center overflow-hidden rounded-lg border-2 border-black bg-white focus-within:ring-3 focus-within:ring-ring/50">
      <span className="flex h-full items-center border-r-2 border-black bg-lime px-3 font-mono font-bold">₹</span>
      <input id={id} type="number" inputMode="numeric" min={0} step={1} className="h-full w-full min-w-0 bg-transparent px-3 font-mono text-base outline-none"
        value={value} onChange={(e) => onChange(e.target.value)} placeholder={placeholder} />
    </div>
  );
}
