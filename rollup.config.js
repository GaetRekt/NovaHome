import deckyPlugin from "@decky/rollup";
import commonjs from "@rollup/plugin-commonjs";
import json from "@rollup/plugin-json";
import { nodeResolve } from "@rollup/plugin-node-resolve";
import replace from "@rollup/plugin-replace";
import typescript from "@rollup/plugin-typescript";
import { readFileSync, realpathSync } from "fs";
import { createRequire } from "module";
import { dirname, join } from "path";

// 0.12.0: Matrix is built apart, into dist/matrix.js, and loaded only when it is turned on (src/matrix/load.ts): the
// home and Steam's start do not carry it. Its end-to-end crypto (WebAssembly) goes beside it, in dist/pkg/, where the
// SDK fetches it (`new URL("./pkg/…wasm", import.meta.url)`).
const require = createRequire(import.meta.url);
const sdk = realpathSync(dirname(require.resolve("matrix-js-sdk/package.json")));   // pnpm: its dependencies sit beside it
const wasm = join(dirname(sdk), "@matrix-org/matrix-sdk-crypto-wasm/pkg/matrix_sdk_crypto_wasm_bg.wasm");

const matrix = {
  input: "./src/matrix/engine.ts",
  plugins: [
    typescript({ tsconfig: false, include: ["src/matrix/**/*.ts"], compilerOptions: { target: "ES2020", module: "ESNext", moduleResolution: "node", strict: true, skipLibCheck: true, esModuleInterop: true } }),
    json(),
    nodeResolve({ browser: true, preferBuiltins: false }),
    commonjs(),
    replace({ preventAssignment: true, values: { "process.env.NODE_ENV": JSON.stringify("production") } }),
    { name: "crypto-wasm", generateBundle() { this.emitFile({ type: "asset", fileName: "pkg/matrix_sdk_crypto_wasm_bg.wasm", source: readFileSync(wasm) }); } },
  ],
  context: "globalThis",
  output: { file: "dist/matrix.js", format: "es", inlineDynamicImports: true, sourcemap: false },
};

export default [deckyPlugin(), matrix];
