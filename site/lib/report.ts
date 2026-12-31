"use client";

import { useSyncExternalStore } from "react";
import type { Insurance } from "./message";
import type { ZoneKey } from "./zones";

export const MAX_PHOTOS = 6;
export type Photo = { id: number; url: string; name: string };
export type Problem = "zones" | "car" | null;
export type Report = {
  zones: ZoneKey[];
  car: string;
  insurance: Insurance | null;
  photos: Photo[];
  tooMany: boolean;
  problems: Exclude<Problem, null>[];
  done: boolean;
};
const EMPTY: Report = { zones: [], car: "", insurance: null, photos: [], tooMany: false, problems: [], done: false };

// Held in memory only and gone on reload. It lives outside the components, so the car, the list,
// the message and the repair scene share it, and a language switch does not clear it.
let report = EMPTY;
const listeners = new Set<() => void>();
export const getReport = () => report;
export function setReport(patch: Partial<Report>) {
  report = { ...report, ...patch };
  listeners.forEach((l) => l());
}
export function toggleZone(key: ZoneKey) {
  const zones = report.zones.includes(key) ? report.zones.filter((z) => z !== key) : [...report.zones, key];
  setReport({ zones, done: false, problems: zones.length ? report.problems.filter((p) => p !== "zones") : report.problems });
}
let nextId = 1;
export function addPhotos(files: File[]) {
  const pictures = files.filter((f) => f.type.startsWith("image/"));
  const room = MAX_PHOTOS - report.photos.length;
  const added = pictures.slice(0, room).map((f) => ({ id: nextId++, url: URL.createObjectURL(f), name: f.name }));
  setReport({ photos: [...report.photos, ...added], tooMany: pictures.length > room, done: false });
}
export function removePhoto(id: number) {
  const photo = report.photos.find((p) => p.id === id);
  if (photo) URL.revokeObjectURL(photo.url);
  setReport({ photos: report.photos.filter((p) => p.id !== id), tooMany: false, done: false });
}
export function startAgain() {
  report.photos.forEach((p) => URL.revokeObjectURL(p.url));
  setReport(EMPTY);
}
export function check(): Report["problems"] {
  const problems: Report["problems"] = [];
  if (!report.zones.length) problems.push("zones");
  if (!report.car.trim()) problems.push("car");
  setReport({ problems, done: !problems.length });
  return problems;
}

export const subscribe = (l: () => void) => {
  listeners.add(l);
  return () => void listeners.delete(l);
};
export const useReport = () => useSyncExternalStore(subscribe, getReport, () => EMPTY);
