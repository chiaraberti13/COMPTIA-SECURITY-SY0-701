import { useEffect, useRef, useState } from "react";

/**
 * First-visit welcome intro, mirroring the sibling apps: a 3-step modal built on
 * the native <dialog>, dismissed to localStorage so it shows once. Content is
 * inlined bilingually so no typed i18n catalog changes are needed.
 */
type Lang = "it" | "en";

const STEPS: Record<Lang, [string, string][]> = {
  it: [
    ["Benvenuto in CompTIA Security+ SY0-701", "Studia la certificazione: manuale per obiettivo d’esame, pratica, verifiche e glossario, tutto in locale nel browser."],
    ["Studia, verifica, ripassa", "Apri il Manuale sull’obiettivo che ti serve, allenati con la Pratica (scenari PBQ) e la Verifica (quiz) e consulta il Glossario."],
    ["Nota", "Materiale di studio personale, non ufficiale CompTIA. Verifica sempre obiettivi e policy sulle fonti ufficiali. Nessun dato lascia il dispositivo."],
  ],
  en: [
    ["Welcome to CompTIA Security+ SY0-701", "Study for the certification: an objective-by-objective manual, practice, assessments and a glossary, all locally in the browser."],
    ["Study, assess, review", "Open the Manual on the objective you need, train with Practice (PBQ scenarios) and Assessment (quizzes) and look things up in the Glossary."],
    ["Note", "Personal study material, not official CompTIA. Always verify objectives and policy against official sources. No data leaves your device."],
  ],
};
const LABELS: Record<Lang, { skip: string; back: string; next: string; done: string; step: (n: number, t: number) => string }> = {
  it: { skip: "Salta", back: "Indietro", next: "Avanti", done: "Inizia", step: (n, t) => `${n} / ${t}` },
  en: { skip: "Skip", back: "Back", next: "Next", done: "Start", step: (n, t) => `${n} / ${t}` },
};

export default function Onboarding({ language, onDone }: { language: Lang; onDone: () => void }) {
  const ref = useRef<HTMLDialogElement>(null);
  const [step, setStep] = useState(0);
  const steps = STEPS[language];
  const l = LABELS[language];
  const total = steps.length;
  useEffect(() => {
    const d = ref.current;
    if (!d || typeof d.showModal !== "function") return; // jsdom has no showModal
    if (!d.open) d.showModal();
    return () => { try { if (d.open) d.close(); } catch { /* already closed */ } };
  }, []);
  return (
    <dialog
      ref={ref}
      className="onb"
      aria-labelledby="onb-title"
      onCancel={(e) => { e.preventDefault(); onDone(); }}
      onClick={(e) => { if (e.target === ref.current) onDone(); }}
    >
      <div className="onb-card">
        <p className="onb-step">{l.step(step + 1, total)}</p>
        <h2 id="onb-title">{steps[step][0]}</h2>
        <p className="onb-body">{steps[step][1]}</p>
        <div className="onb-actions">
          <button type="button" className="ds-btn" onClick={onDone}>{l.skip}</button>
          <span className="onb-spacer" />
          {step > 0 && (
            <button type="button" className="ds-btn" onClick={() => setStep((s) => s - 1)}>{l.back}</button>
          )}
          {step < total - 1 ? (
            <button type="button" className="ds-btn ds-btn-primary" onClick={() => setStep((s) => s + 1)}>{l.next}</button>
          ) : (
            <button type="button" className="ds-btn ds-btn-primary" onClick={onDone}>{l.done}</button>
          )}
        </div>
      </div>
    </dialog>
  );
}
