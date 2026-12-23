"use client";

import { useState, useEffect } from "react";
import PropTypes from "prop-types";
import { Card, Button, Input, ModelSelectModal } from "@/shared/components";

const EMPTY = { id: "", target: "", previousId: null };

// Per-provider virtual model ids: calling `${providerDisplayAlias}/${id}` (or bare `id`)
// routes to `target` (any "provider/model"). Resolved in src/sse/services/model.js.
export default function VirtualModelsSection({ providerStorageAlias, providerDisplayAlias, copied, onCopy }) {
  const [items, setItems] = useState([]);
  const [form, setForm] = useState(null);
  const [error, setError] = useState("");
  const [saving, setSaving] = useState(false);
  const [showPicker, setShowPicker] = useState(false);

  const [version, setVersion] = useState(0);
  const load = () => setVersion((v) => v + 1);

  useEffect(() => {
    let alive = true;
    fetch(`/api/models/virtual?providerAlias=${encodeURIComponent(providerStorageAlias)}`, { cache: "no-store" })
      .then((res) => (res.ok ? res.json() : null))
      .then((data) => { if (alive && data) setItems(data.models || []); })
      .catch((e) => console.log("Error fetching virtual models:", e));
    return () => { alive = false; };
  }, [providerStorageAlias, version]);

  const save = async () => {
    setError("");
    const id = form.id.trim();
    const target = form.target.trim();
    if (!id) return setError("Model ID required");
    if (!target.includes("/")) return setError("Target must be provider/model");
    if (form.previousId !== id && items.some((m) => m.id === id)) return setError("Model ID already exists");
    setSaving(true);
    try {
      const res = await fetch("/api/models/virtual", {
        method: "PUT",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ providerAlias: providerStorageAlias, id, target, previousId: form.previousId }),
      });
      const data = await res.json();
      if (!res.ok) return setError(data.error || "Save failed");
      setForm(null);
      load();
    } catch {
      setError("Network error");
    } finally {
      setSaving(false);
    }
  };

  const remove = async (id) => {
    if (!confirm(`Delete virtual model "${id}"?`)) return;
    await fetch(`/api/models/virtual?providerAlias=${encodeURIComponent(providerStorageAlias)}&id=${encodeURIComponent(id)}`, { method: "DELETE" });
    load();
  };

  return (
    <Card>
      <div className="mb-4 flex flex-col gap-2 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 className="text-lg font-semibold">Virtual Models</h2>
          <p className="text-xs text-text-muted">Alias model ID → real model. Requests to the virtual ID are routed to the target.</p>
        </div>
        {!form && (
          <Button size="sm" variant="secondary" icon="add" onClick={() => { setError(""); setForm(EMPTY); }}>
            Add Virtual Model
          </Button>
        )}
      </div>

      {form && (
        <div className="mb-4 flex flex-col gap-3 rounded-lg border border-border p-3 sm:flex-row sm:items-end">
          <Input
            size="sm"
            className="flex-1"
            label="Virtual model ID"
            placeholder="claude-opus-5"
            value={form.id}
            onChange={(e) => setForm({ ...form, id: e.target.value })}
          />
          <div className="flex flex-1 items-end gap-2">
            <Input
              size="sm"
              className="flex-1"
              label="Target model"
              placeholder="cx/gpt-6.3-astra"
              value={form.target}
              onChange={(e) => setForm({ ...form, target: e.target.value })}
            />
            <Button size="sm" variant="secondary" icon="search" onClick={() => setShowPicker(true)} aria-label="Pick target model" />
          </div>
          <div className="flex gap-2">
            <Button size="sm" onClick={save} disabled={saving}>{saving ? "Saving..." : "Save"}</Button>
            <Button size="sm" variant="ghost" onClick={() => setForm(null)}>Cancel</Button>
          </div>
        </div>
      )}
      {error && <p className="mb-3 text-xs text-red-500">{error}</p>}

      {items.length === 0 && !form ? (
        <p className="text-sm text-text-muted">No virtual models yet.</p>
      ) : (
        <div className="flex flex-col divide-y divide-border">
          {items.map((m) => {
            const full = `${providerDisplayAlias}/${m.id}`;
            return (
              <div key={m.id} className="flex flex-col gap-2 py-2 sm:flex-row sm:items-center">
                <div className="flex min-w-0 flex-1 items-center gap-2 text-sm">
                  <code className="truncate rounded bg-surface-2 px-1.5 py-0.5 font-mono text-xs">{full}</code>
                  <button
                    onClick={() => onCopy(full, `virtual-${m.id}`)}
                    className="rounded p-0.5 text-text-muted hover:text-primary"
                    aria-label={`Copy ${full}`}
                  >
                    <span className="material-symbols-outlined text-sm">{copied === `virtual-${m.id}` ? "check" : "content_copy"}</span>
                  </button>
                  <span className="material-symbols-outlined text-sm text-text-muted" aria-hidden="true">arrow_forward</span>
                  <code className="truncate font-mono text-xs text-text-muted">{m.target}</code>
                </div>
                <div className="flex gap-1">
                  <Button size="xs" variant="ghost" icon="edit" onClick={() => { setError(""); setForm({ id: m.id, target: m.target, previousId: m.id }); }}>Edit</Button>
                  <Button size="xs" variant="ghost" icon="delete" onClick={() => remove(m.id)}>Delete</Button>
                </div>
              </div>
            );
          })}
        </div>
      )}

      <ModelSelectModal
        isOpen={showPicker}
        onClose={() => setShowPicker(false)}
        onSelect={(model) => setForm((f) => ({ ...f, target: model?.value || "" }))}
        title="Select Target Model"
        addedModelValues={form?.target ? [form.target] : []}
      />
    </Card>
  );
}

VirtualModelsSection.propTypes = {
  providerStorageAlias: PropTypes.string.isRequired,
  providerDisplayAlias: PropTypes.string.isRequired,
  copied: PropTypes.string,
  onCopy: PropTypes.func.isRequired,
};
