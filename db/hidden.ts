import { createInterface } from "node:readline/promises";
import { Writable, type Readable } from "node:stream";

export async function hiddenLine(
  input: Readable,
  output: Writable,
  label: string,
) {
  // Install the non-echoing reader before displaying the paste prompt.
  const rl = createInterface({
    input,
    terminal: true,
    historySize: 0,
    output: new Writable({
      write(_chunk, _encoding, done) {
        done();
      },
    }),
  });
  const abort = new AbortController();
  rl.once("SIGINT", () => abort.abort());
  const pending = rl.question("", { signal: abort.signal });
  output.write(label + " (hidden, press Enter): ");
  try {
    return await pending;
  } finally {
    rl.close();
    output.write("\n");
  }
}
