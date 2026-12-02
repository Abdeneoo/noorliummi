/** «لـ» before a name, written as Arabic spelling requires: «للحاج أحمد» (not «لـالحاج»), «لأحمد», «لمحمد». The name itself is not changed. */
export function forName(name: string): string { const n = name.trim(); return n.startsWith('ال') ? `لل${n.slice(2)}` : `ل${n}`; }
