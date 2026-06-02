export const nextId = (items) =>
  items.length > 0 ? Math.max(...items.map((i) => i.id)) + 1 : 1;
