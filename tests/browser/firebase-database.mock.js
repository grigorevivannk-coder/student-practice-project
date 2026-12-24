const entries = new Map();
let read;
export const getDatabase = () => ({});
export const ref = (_db, path) => path;
export const push = path => path + "/mock-id";
export const serverTimestamp = () => 1700000000000;

export function onValue(path, callback) {
  const listener = () => callback({
    forEach: visit => { for (const record of entries.get(path) ?? []) visit({ val: () => record }); }
  });
  read = listener;
  queueMicrotask(listener);
  return () => { if (read === listener) read = undefined; };
}

export async function set(path, data) {
  const list = path.slice(0, path.lastIndexOf("/"));
  entries.set(list, [...(entries.get(list) ?? []), data]);
  read?.();
}
