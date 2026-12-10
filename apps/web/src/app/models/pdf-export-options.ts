export type PdfStandardChoice =
  | 'default'
  | '1.4'
  | '1.5'
  | '1.6'
  | '1.7'
  | '2.0'
  | 'a-1a'
  | 'a-1b'
  | 'a-2a'
  | 'a-2b'
  | 'a-2u'
  | 'a-3a'
  | 'a-3b'
  | 'a-3u'
  | 'a-4'
  | 'a-4f'
  | 'a-4e';

export interface PdfStandardOption {
  value: PdfStandardChoice;
  label: string;
  unavailableWithUa1: boolean;
}

export interface PdfExportOptions {
  pages: string;
  standard: PdfStandardChoice;
  accessible: boolean;
  tagged: boolean;
}

export const DEFAULT_PDF_EXPORT_OPTIONS: PdfExportOptions = {
  pages: '',
  standard: 'default',
  accessible: false,
  tagged: true,
};
