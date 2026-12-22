import { create } from "zustand";
import { persist } from "zustand/middleware";
import { ratio, type Rating } from "../lib/score";
import type { Circuit, PartKind, WireColor } from "../lib/types";

const uid = () => Math.random().toString(36).slice(2, 9);

type BoardsState = {
  boards: Record<string, Circuit>;
  done: Record<string, boolean>;
  /** Meilleur résultat de chaque niveau : une notation par étape. */
  results: Record<string, Rating[]>;
  ensureBoard: (boardId: string, preset: Circuit) => void;
  resetBoard: (boardId: string, preset: Circuit) => void;
  addPart: (boardId: string, kind: PartKind, x: number, y: number) => void;
  movePart: (boardId: string, partId: string, x: number, y: number) => void;
  removePart: (boardId: string, partId: string) => void;
  toggleSwitch: (boardId: string, partId: string) => void;
  replaceFuse: (boardId: string, partId: string) => void;
  blowFuses: (boardId: string, partIds: string[]) => void;
  addWire: (boardId: string, from: string, to: string, color: WireColor) => void;
  removeWire: (boardId: string, wireId: string) => void;
  /** Enregistre un niveau terminé ; garde le meilleur résultat. */
  finish: (exerciseId: string, ratings: Rating[]) => void;
  clearBoard: (boardId: string) => void;
  /** Efface les résultats et les plateaux (poste partagé). */
  clearAll: () => void;
};

const clone = (c: Circuit): Circuit => JSON.parse(JSON.stringify(c));

export const useBoards = create<BoardsState>()(
  persist(
    (set, get) => {
      const update = (boardId: string, fn: (c: Circuit) => Circuit) => {
        const current = get().boards[boardId];
        if (!current) return;
        set({ boards: { ...get().boards, [boardId]: fn(current) } });
      };
      return {
        boards: {},
        done: {},
        results: {},
        ensureBoard: (boardId, preset) => {
          if (!get().boards[boardId]) set({ boards: { ...get().boards, [boardId]: clone(preset) } });
        },
        resetBoard: (boardId, preset) => set({ boards: { ...get().boards, [boardId]: clone(preset) } }),
        addPart: (boardId, kind, x, y) =>
          update(boardId, (c) => ({
            ...c,
            parts: [...c.parts, { id: uid(), kind, x, y, closed: kind === "switch" ? false : undefined }],
          })),
        movePart: (boardId, partId, x, y) =>
          update(boardId, (c) => ({ ...c, parts: c.parts.map((p) => (p.id === partId ? { ...p, x, y } : p)) })),
        removePart: (boardId, partId) =>
          update(boardId, (c) => ({
            ...c,
            parts: c.parts.filter((p) => p.id !== partId),
            wires: c.wires.filter((w) => !w.from.startsWith(`${partId}:`) && !w.to.startsWith(`${partId}:`)),
          })),
        toggleSwitch: (boardId, partId) =>
          update(boardId, (c) => ({
            ...c,
            parts: c.parts.map((p) => (p.id === partId ? { ...p, closed: !p.closed } : p)),
          })),
        replaceFuse: (boardId, partId) =>
          update(boardId, (c) => ({ ...c, parts: c.parts.map((p) => (p.id === partId ? { ...p, blown: false } : p)) })),
        blowFuses: (boardId, partIds) =>
          update(boardId, (c) => ({
            ...c,
            parts: c.parts.map((p) => (partIds.includes(p.id) ? { ...p, blown: true } : p)),
          })),
        addWire: (boardId, from, to, color) =>
          update(boardId, (c) => {
            const exists = c.wires.some((w) => (w.from === from && w.to === to) || (w.from === to && w.to === from));
            if (exists || from === to) return c;
            return { ...c, wires: [...c.wires, { id: uid(), from, to, color }] };
          }),
        removeWire: (boardId, wireId) => update(boardId, (c) => ({ ...c, wires: c.wires.filter((w) => w.id !== wireId) })),
        finish: (exerciseId, ratings) => {
          const { done, results } = get();
          const best = results[exerciseId];
          set({
            done: { ...done, [exerciseId]: true },
            results: !best || ratio(ratings) > ratio(best) ? { ...results, [exerciseId]: ratings } : results,
          });
        },
        clearBoard: (boardId) => {
          const { [boardId]: _, ...boards } = get().boards;
          set({ boards });
        },
        clearAll: () => set({ boards: {}, done: {}, results: {} }),
      };
    },
    {
      name: "cymove-atelier-electricite",
      version: 2,
      // Les plateaux préparés ont changé de disposition : on ne garde que le câblage libre du niveau 1.
      migrate: (old) => {
        const s = (old ?? {}) as Partial<BoardsState>;
        const ex1 = s.boards?.ex1;
        return { boards: ex1 ? { ex1 } : {}, done: s.done ?? {} } as BoardsState;
      },
    },
  ),
);
