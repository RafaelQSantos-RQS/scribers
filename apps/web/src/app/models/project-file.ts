export type ProjectFileKind = 'folder' | 'typ' | 'image' | 'file' | string;

export interface ProjectFile {
  name: string;
  kind: ProjectFileKind;
  size: number;
}
