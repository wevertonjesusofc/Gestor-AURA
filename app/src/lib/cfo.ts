type Entry = {
  type: string;
  amount: number;
  category: string;
  date: Date;
  clientId: string | null;
  projectId: string | null;
};

export function sumByType(entries: Entry[], type: string) {
  return entries.filter((e) => e.type === type).reduce((acc, e) => acc + e.amount, 0);
}

export function sumByCategory(entries: Entry[], type: string, category: string) {
  return entries
    .filter((e) => e.type === type && e.category === category)
    .reduce((acc, e) => acc + e.amount, 0);
}

export function marginByGroup<T extends { id: string; name: string }>(
  entries: Entry[],
  groups: T[],
  key: "clientId" | "projectId"
) {
  return groups
    .map((group) => {
      const groupEntries = entries.filter((e) => e[key] === group.id);
      const receita = sumByType(groupEntries, "receita");
      const despesa = sumByType(groupEntries, "despesa");
      return {
        id: group.id,
        name: group.name,
        receita,
        despesa,
        margem: receita - despesa,
      };
    })
    .filter((g) => g.receita > 0 || g.despesa > 0)
    .sort((a, b) => b.margem - a.margem);
}

export function monthlyAverage(entries: Entry[], type: string, months: number) {
  const now = new Date();
  const start = new Date(now.getFullYear(), now.getMonth() - (months - 1), 1);
  const relevant = entries.filter((e) => e.type === type && e.date >= start);
  const total = relevant.reduce((acc, e) => acc + e.amount, 0);
  return total / months;
}

export function projectAnnual(monthlyValue: number) {
  return monthlyValue * 12;
}
