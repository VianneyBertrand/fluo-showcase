/** A data file; a server that answers with an error is a failure too, not an empty file. */
export async function loadJson<T>(file: string): Promise<T> {
  const response = await fetch(file);
  if (!response.ok) throw new Error(`${file}: ${response.status}`);
  return (await response.json()) as T;
}
