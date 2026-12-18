import { create } from "zustand";
import { persist } from "zustand/middleware";
import type { Circuit, PartKind, WireColor } from "../lib/types";

const uid = () => Math.random().toString(36).slice(2, 9);

type BoardsState = {
  boards: Record<string, Circuit>;
  done: Record<string, boolean>;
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
  markDone: (exerciseId: string) => void;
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
        markDone: (exerciseId) => {
          if (!get().done[exerciseId]) set({ done: { ...get().done, [exerciseId]: true } });
        },
      };
    },
    { name: "cymove-atelier-electricite", version: 1 },
  ),
);
