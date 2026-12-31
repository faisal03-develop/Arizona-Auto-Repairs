import data from "@/data/business.json";
import type { WeekHours } from "./hours";

export const business = { ...data, hours: data.hours as unknown as WeekHours };
export const telHref = `tel:${data.phone}`;
export const PLUS_CODE = "896V+FXW";
