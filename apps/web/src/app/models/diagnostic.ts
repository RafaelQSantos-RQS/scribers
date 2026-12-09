export interface Diagnostic {
  severity: string;
  file: string;
  line: number;
  column: number;
  message: string;
}
