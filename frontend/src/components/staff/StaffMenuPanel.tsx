"use client";

import { useCallback, useEffect, useState } from "react";
import {
  createStaffMenuItem,
  deleteStaffMenuItem,
  fetchStaffMenu,
  updateStaffMenuItem,
  type MenuItem,
} from "@/lib/api";

type Props = {
  staffEmail: string;
};

export function StaffMenuPanel({ staffEmail }: Props) {
  const [items, setItems] = useState<MenuItem[] | null>(null);
  const [err, setErr] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [editingId, setEditingId] = useState<number | null>(null);
  const [name, setName] = useState("");
  const [description, setDescription] = useState("");
  const [category, setCategory] = useState("");
  const [price, setPrice] = useState("");
  const [chefSpecial, setChefSpecial] = useState(false);

  const load = useCallback(async () => {
    if (!staffEmail) return;
    setErr(null);
    setBusy(true);
    try {
      const list = await fetchStaffMenu();
      setItems(list);
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Could not load menu");
    } finally {
      setBusy(false);
    }
  }, [staffEmail]);

  useEffect(() => {
    let cancelled = false;
    (async () => {
      if (!staffEmail) return;
      setErr(null);
      setBusy(true);
      try {
        const list = await fetchStaffMenu();
        if (!cancelled) setItems(list);
      } catch (e: unknown) {
        if (!cancelled) setErr(e instanceof Error ? e.message : "Could not load menu");
      } finally {
        if (!cancelled) setBusy(false);
      }
    })();
    return () => {
      cancelled = true;
    };
  }, [staffEmail]);

  function resetForm() {
    setEditingId(null);
    setName("");
    setDescription("");
    setCategory("");
    setPrice("");
    setChefSpecial(false);
  }

  const editingItem = editingId != null ? (items?.find((i) => i.id === editingId) ?? null) : null;
  const chefSpecialCount = items?.filter((i) => i.chefSpecial).length ?? 0;
  const maxChefSpecials = 3;
  const chefSpecialCheckboxDisabled =
    editingItem != null &&
    !editingItem.chefSpecial &&
    chefSpecialCount >= maxChefSpecials;

  function startEdit(item: MenuItem) {
    setEditingId(item.id);
    setName(item.name);
    setDescription(item.description);
    setCategory(item.category);
    setPrice(String(item.price));
    setChefSpecial(Boolean(item.chefSpecial));
  }

  async function handleSubmit(e: React.FormEvent) {
    e.preventDefault();
    if (!staffEmail) return;
    const p = Number.parseFloat(price);
    if (!Number.isFinite(p) || p <= 0) {
      setErr("Enter a valid price greater than zero.");
      return;
    }
    setErr(null);
    setBusy(true);
    try {
      const body = { name: name.trim(), description: description.trim(), category: category.trim(), price: p };
      if (editingId == null) {
        await createStaffMenuItem(body);
      } else {
        await updateStaffMenuItem(editingId, { ...body, chefSpecial });
      }
      resetForm();
      await load();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Save failed");
    } finally {
      setBusy(false);
    }
  }

  async function handleDelete(id: number) {
    if (!staffEmail) return;
    if (!window.confirm("Remove this item from the menu? Past orders keep their line snapshots.")) return;
    setErr(null);
    setBusy(true);
    try {
      await deleteStaffMenuItem(id);
      if (editingId === id) resetForm();
      await load();
    } catch (e: unknown) {
      setErr(e instanceof Error ? e.message : "Delete failed");
    } finally {
      setBusy(false);
    }
  }

  return (
    <div className="space-y-6">
      {err && (
        <p className="rounded-xl border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">{err}</p>
      )}

      <form
        onSubmit={(e) => void handleSubmit(e)}
        className="space-y-4 rounded-2xl border border-stone-200 bg-white p-4 shadow-sm sm:p-6"
      >
        <h3 className="font-serif text-lg font-semibold text-stone-900">
          {editingId == null ? "Add menu item" : `Edit item #${editingId}`}
        </h3>
        <div className="grid gap-4 sm:grid-cols-2">
          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Name
            <input
              value={name}
              onChange={(e) => setName(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
            />
          </label>
          <label className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
            Category
            <input
              value={category}
              onChange={(e) => setCategory(e.target.value)}
              required
              className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
            />
          </label>
        </div>
        <label className="block text-xs font-semibold uppercase tracking-wide text-stone-500">
          Description
          <textarea
            value={description}
            onChange={(e) => setDescription(e.target.value)}
            required
            rows={2}
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
          />
        </label>
        <label className="block max-w-xs text-xs font-semibold uppercase tracking-wide text-stone-500">
          Price (USD)
          <input
            type="number"
            min={0.01}
            step={0.01}
            value={price}
            onChange={(e) => setPrice(e.target.value)}
            required
            className="mt-1 w-full rounded-lg border border-stone-300 px-3 py-2 text-sm text-stone-900"
          />
        </label>
        {editingId != null ? (
          <div className="space-y-1">
            <label
              className={`flex cursor-pointer items-center gap-2 text-sm text-stone-800 ${chefSpecialCheckboxDisabled ? "opacity-60" : ""}`}
            >
              <input
                type="checkbox"
                checked={chefSpecial}
                disabled={chefSpecialCheckboxDisabled}
                onChange={(e) => setChefSpecial(e.target.checked)}
                className="h-4 w-4 rounded border-stone-400 text-amber-700 focus:ring-amber-600 disabled:cursor-not-allowed"
              />
              <span className="font-medium">Chef&apos;s spotlight ({maxChefSpecials} max)</span>
              <span className="text-stone-500">(home &amp; menu)</span>
            </label>
            {chefSpecialCheckboxDisabled ? (
              <p className="text-xs text-amber-900">
                Three specials are already on — turn one off in Chef specials or here before adding another.
              </p>
            ) : null}
          </div>
        ) : null}
        <div className="flex flex-wrap gap-2">
          <button
            type="submit"
            disabled={busy}
            className="rounded-full bg-stone-900 px-5 py-2.5 text-sm font-semibold text-white hover:bg-stone-800 disabled:opacity-50"
          >
            {busy ? "Saving…" : editingId == null ? "Create item" : "Save changes"}
          </button>
          {editingId != null && (
            <button
              type="button"
              onClick={resetForm}
              className="rounded-full border border-stone-300 bg-white px-5 py-2.5 text-sm font-semibold text-stone-800"
            >
              Cancel edit
            </button>
          )}
        </div>
      </form>

      <div className="rounded-2xl border border-stone-200 bg-white shadow-sm overflow-hidden">
        <div className="flex flex-col gap-3 border-b border-stone-100 px-4 py-4 sm:flex-row sm:items-center sm:justify-between sm:px-6">
          <div>
            <h3 className="font-serif text-lg font-semibold text-stone-900">Current menu</h3>
            <p className="text-sm text-stone-500">Changes appear on the public menu immediately.</p>
          </div>
          <button
            type="button"
            onClick={() => void load()}
            disabled={busy}
            className="shrink-0 rounded-full border border-stone-300 px-4 py-2 text-sm font-semibold text-stone-800 hover:bg-stone-50 disabled:opacity-50"
          >
            Refresh
          </button>
        </div>
        {!items ? (
          <p className="p-6 text-stone-500">Loading…</p>
        ) : items.length === 0 ? (
          <p className="p-6 text-stone-500">No items yet. Add one above.</p>
        ) : (
          <div className="overflow-x-auto">
            <table className="min-w-full text-left text-sm">
              <thead className="border-b border-stone-100 bg-stone-50 text-xs font-semibold uppercase tracking-wide text-stone-500">
                <tr>
                  <th className="px-4 py-3">Id</th>
                  <th className="px-4 py-3">Name</th>
                  <th className="px-4 py-3">Category</th>
                  <th className="px-4 py-3">Special</th>
                  <th className="px-4 py-3 text-right">Price</th>
                  <th className="px-4 py-3">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-stone-100">
                {items.map((item) => (
                  <tr key={item.id} className="hover:bg-stone-50/80">
                    <td className="px-4 py-3 font-mono text-stone-600">{item.id}</td>
                    <td className="px-4 py-3">
                      <div className="font-medium text-stone-900">{item.name}</div>
                      <div className="text-xs text-stone-500 line-clamp-2">{item.description}</div>
                    </td>
                    <td className="px-4 py-3 text-stone-700">{item.category}</td>
                    <td className="px-4 py-3 text-stone-600">
                      {item.chefSpecial ? (
                        <span className="rounded-full bg-amber-100 px-2 py-0.5 text-xs font-semibold text-amber-900">
                          Chef
                        </span>
                      ) : (
                        <span className="text-stone-400">—</span>
                      )}
                    </td>
                    <td className="px-4 py-3 text-right tabular-nums font-medium">${item.price.toFixed(2)}</td>
                    <td className="px-4 py-3 space-x-2 whitespace-nowrap">
                      <button
                        type="button"
                        onClick={() => startEdit(item)}
                        className="text-sm font-semibold text-amber-800 hover:underline"
                      >
                        Edit
                      </button>
                      <button
                        type="button"
                        onClick={() => void handleDelete(item.id)}
                        disabled={busy}
                        className="text-sm font-semibold text-red-700 hover:underline disabled:opacity-50"
                      >
                        Delete
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </div>
    </div>
  );
}
