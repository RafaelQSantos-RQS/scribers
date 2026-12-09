import { Diagnostic } from './diagnostic';

export interface CompileResult {
  generation: number;
  ok: boolean;
  pages: number;
  diagnostics: Diagnostic[];
}
