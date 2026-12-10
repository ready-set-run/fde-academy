import { modulesA } from "./modules-a.js";
import { modulesB } from "./modules-b.js";

export const modules = [...modulesA, ...modulesB];

export const groups = ["Orientation", "Fluency", "Build", "Deliver", "Depth", "Practice"];

export function moduleById(id) {
  return modules.find((m) => m.id === id);
}
