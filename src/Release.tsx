import { useState, useEffect, useRef } from "react";
import {
  foods,
  dishes,
  nutrients,
  localDate,
  planSchema,
  type Plan,
} from "./domain.ts";
import { topics } from "./articles.ts";
import { browserStore } from "./store.ts";

function download(body: string, name: string) {
  const link = document.createElement("a");
  link.href = URL.createObjectURL(
    new Blob([body], { type: "application/json" }),
  );
  link.download = "nourish-" + name + localDate() + ".json";
  link.click();
  setTimeout(() => URL.revokeObjectURL(link.href), 10000);
}

function counts(p: Plan) {
  return [
    p.entries.length + " planned portions",
    p.eaten.length + " eaten portions",
    p.labels.filter((l) => !l.recipe).length + " food labels",
    p.labels.filter((l) => l.recipe).length + " recipes",
    (p.products?.length ?? 0) + " product labels",
    (p.doses?.length ?? 0) + " doses",
  ].join(" · ");
}

export function DataPage({
  plan,
  revision,
  ready,
  raw,
  error,
  restore,
}: {
  plan: Plan;
  revision: string | null;
  ready: boolean;
  raw?: string;
  error: string;
  restore: (p: Plan) => Promise<unknown>;
}) {
  const [preview, show] = useState<Plan>();
  const [message, notify] = useState("");
  const [phrase, type] = useState("");
  const [busy, setBusy] = useState(false);
  const [saved, setSaved] = useState(false);
  const sequence = useRef(0);
  const damaged = raw !== undefined;
  async function previewFile(file?: File) {
    const token = ++sequence.current;
    show(undefined);
    notify("");
    if (!file) return;
    try {
      if (file.size > 10000000) throw Error();
      const data = planSchema.parse(JSON.parse(await file.text()));
      if (token === sequence.current) show(data);
    } catch {
      if (token === sequence.current)
        notify(
          "Invalid or incompatible backup. No changes made. Choose an exported JSON file up to 10 MB.",
        );
    }
  }
  async function clear() {
    if (!ready || phrase !== "DELETE" || busy) return;
    setBusy(true);
    try {
      await browserStore.clear(revision);
      location.reload();
    } catch {
      notify(
        "Could not clear data. Reload to check for changes in another tab.",
      );
      setBusy(false);
    }
  }
  return (
    <>
      <h1>My data</h1>
      {error && <p role="alert">{error}</p>}
      {ready && <p>{counts(plan)}</p>}
      <p>
        Records stay in this browser profile. Anyone with access to it can read
        them. Backups include private notes and are unencrypted. Store them
        privately. Export before clearing site data, changing browsers or moving
        the portable file.
      </p>
      {damaged ? (
        <div className="warnings">
          <h2>Recover your plan</h2>
          <p>
            Keep a copy of the unreadable record before replacing it. It may
            belong to a newer version. Recovery requires a separate valid
            backup.
          </p>
          <button onClick={() => download(raw, "unreadable-")}>
            Download original record
          </button>
          <label className="complete">
            <input
              type="checkbox"
              checked={saved}
              onChange={(e) => setSaved(e.target.checked)}
            />
            I saved the original record
          </label>
        </div>
      ) : (
        <button
          className="primary"
          disabled={!ready}
          onClick={() => download(JSON.stringify(plan), "")}
        >
          Export backup
        </button>
      )}
      <h2>Restore a backup</h2>
      <input
        aria-label="Backup file"
        type="file"
        accept=".json"
        disabled={busy}
        onChange={(e) => previewFile(e.target.files?.[0])}
      />
      {preview && (
        <div className="batch">
          <strong>Backup contents</strong>
          <p>{counts(preview)}</p>
          <p>
            Replacing your plan removes all current records, including archived
            labels. Save a copy first.
          </p>
          <button
            className="primary"
            disabled={busy || (!ready && !(damaged && saved))}
            onClick={async () => {
              setBusy(true);
              try {
                await restore(preview);
              } finally {
                setBusy(false);
              }
            }}
          >
            Replace plan
          </button>
        </div>
      )}
      <p role="status">{message}</p>
      {ready && revision && (
        <details>
          <summary>Delete data from this browser</summary>
          <p>
            This permanently clears your Nourish records and undo history here.
            Downloaded backups remain on your device.
          </p>
          <label>
            Type DELETE to confirm
            <input
              value={phrase}
              autoComplete="off"
              onChange={(e) => type(e.target.value)}
            />
          </label>
          <button disabled={busy || phrase !== "DELETE"} onClick={clear}>
            Delete local data
          </button>
        </details>
      )}
      <p>
        <a href="#/release">Release notes and offline access</a>
      </p>
    </>
  );
}

export function Release() {
  const [offline, setOffline] = useState(
    location.protocol === "file:"
      ? "Standalone file · all reading material is included."
      : "Offline availability unconfirmed. Stay online until setup completes.",
  );
  useEffect(() => {
    if (location.protocol === "file:" || !("serviceWorker" in navigator))
      return;
    let live = true;
    navigator.serviceWorker.ready
      .then(async (registration) => {
        const index = new URL("index.html", registration.scope);
        if (
          (await caches.match(index)) &&
          live &&
          navigator.serviceWorker.controller
        )
          setOffline("Offline copy ready in this browser.");
      })
      .catch(() => {});
    return () => {
      live = false;
    };
  }, []);
  const incomplete = foods.filter((f) =>
    nutrients.some((k) => f.per100[k] === undefined),
  );
  return (
    <>
      <h1>About this release</h1>
      <p className="eyebrow">M7 · Review edition · 21 December 2026</p>
      <p>
        Independent nutrition review is pending. This is an educational planner.
        It cannot diagnose a deficiency, confirm toxicity or screen medications.
      </p>
      <div className="batch">
        <strong>{offline}</strong>
        <p>
          External citations need internet access. Clearing browser storage can
          remove the offline copy and personal records.
        </p>
        <a href="#/data">Manage data and backups</a>
      </div>
      <h2>Coverage</h2>
      <p>
        {topics.length} guides · {foods.length} foods · {dishes.length} example
        dishes · {nutrients.length} tracked measures
      </p>
      <p>
        Food values and portion weights use the April 2018 USDA SR Legacy
        release, with exceptions identified on food pages. A regional substitute
        or estimated recipe yield can differ from your preparation.
      </p>
      <details>
        <summary>{incomplete.length} foods have missing values</summary>
        <p>
          Missing values are unknown. Partial sums are marked with an asterisk.
          Select a food to see its measures and source.
        </p>
        {incomplete.map((f) => (
          <a key={f.id} className="ingredient" href={"#/food/" + f.id}>
            {f.name} ·{" "}
            {nutrients.filter((k) => f.per100[k] === undefined).length} missing
          </a>
        ))}
      </details>
      <h2>What changed</h2>
      <p>
        <strong>M7</strong> adds recovery for unreadable storage, local
        deletion, keyboard navigation and this coverage report.
      </p>
      <p>
        <strong>M6</strong> added supplement labels and overlap alerts. Only
        magnesium, vitamin D and iron have adult upper-limit checks. Medication
        intake and unlisted ingredients are missing.
      </p>
      <p>
        <strong>M5</strong> introduced individual reference pages and editable
        recipes. Cooking adjustments cover selected raw spinach methods only.
      </p>
      <h2>How to check a value</h2>
      <p>
        Open a food, check its preparation and serving weight, then open Source
        &amp; calculation. Check the recorded food ID against{" "}
        <a href="https://fdc.nal.usda.gov/">USDA FoodData Central</a>. Nutrient
        guides link to evidence by section.
      </p>
      <p>Next scheduled editorial review target · 21 March 2027</p>
    </>
  );
}
