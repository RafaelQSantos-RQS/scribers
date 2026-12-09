import {
  afterRenderEffect,
  Component,
  DestroyRef,
  ElementRef,
  inject,
  input,
  output,
  viewChild,
} from '@angular/core';
import { defaultKeymap, history, historyKeymap } from '@codemirror/commands';
import { HighlightStyle, LanguageSupport, syntaxHighlighting } from '@codemirror/language';
import { Compartment, EditorState, type Extension } from '@codemirror/state';
import {
  drawSelection,
  EditorView,
  highlightActiveLine,
  keymap,
  lineNumbers,
} from '@codemirror/view';
import { tags } from '@lezer/highlight';
import { typstLezerLinter, typst_lezer } from 'codemirror-lang-typst/lezer';

// typst_lezer() installs a linter; the editor is intentionally lint-free.
const typst = typst_lezer();
const typstSupport = typst.support as Extension[];
const typstWithoutLint = new LanguageSupport(
  typst.language,
  typstSupport.filter((extension) => extension !== typstLezerLinter),
);

const lightHighlight = HighlightStyle.define([
  { tag: tags.heading, color: '#1d4ed8', fontWeight: 'bold' },
  { tag: tags.keyword, color: '#7c3aed' },
  { tag: tags.string, color: '#047857' },
  { tag: tags.comment, color: '#6b7280', fontStyle: 'italic' },
  { tag: tags.number, color: '#b45309' },
  { tag: tags.strong, fontWeight: 'bold' },
  { tag: tags.emphasis, fontStyle: 'italic' },
  { tag: tags.link, color: '#1d4ed8', textDecoration: 'underline' },
]);

export interface EditorCursorPosition {
  line: number;
  column: number;
}

export interface EditorCursorTarget extends EditorCursorPosition {
  seq: number;
}

@Component({
  selector: 'app-editor',
  styleUrl: './editor.css',
  templateUrl: './editor.html',
})
export class Editor {
  readonly content = input<string>('');
  readonly fileName = input<string>('main.typ');
  readonly cursorTarget = input<EditorCursorTarget | null>(null);
  readonly contentChange = output<string>();
  readonly saveRequested = output<void>();

  private readonly host = viewChild.required<ElementRef<HTMLElement>>('host');
  private readonly languageCompartment = new Compartment();
  private view: EditorView | undefined;
  private syncing = false;
  private currentIsTypst = true;
  private pendingPosition: EditorCursorPosition | null = null;
  private appliedCursorSeq = 0;

  constructor() {
    afterRenderEffect({
      write: () => {
        const host = this.host().nativeElement;
        const target = this.cursorTarget();
        const isTypst = this.isTypstFile(this.fileName());
        if (!this.view) {
          this.currentIsTypst = isTypst;
          this.view = new EditorView({
            parent: host,
            state: EditorState.create({
              doc: this.content(),
              extensions: [
                lineNumbers(),
                highlightActiveLine(),
                drawSelection(),
                history(),
                EditorView.lineWrapping,
                EditorView.theme({
                  '&': { height: '100%' },
                  '&.cm-focused': { outline: 'none' },
                  '.cm-scroller': { overflow: 'auto' },
                  '.cm-content': { minHeight: '100%' },
                }),
                keymap.of([
                  {
                    key: 'Mod-s',
                    run: () => {
                      this.saveRequested.emit();
                      return true;
                    },
                  },
                  ...defaultKeymap,
                  ...historyKeymap,
                ]),
                this.languageCompartment.of(this.languageExtensions(isTypst)),
                EditorView.updateListener.of((update) => {
                  if (update.docChanged && !this.syncing) {
                    this.contentChange.emit(update.state.doc.toString());
                  }
                }),
              ],
            }),
          });
          this.view.scrollDOM.addEventListener('mousedown', (event) => {
            if (event.target === this.view?.scrollDOM) {
              event.preventDefault();
              this.view.dispatch({ selection: { anchor: this.view.state.doc.length } });
              this.view.focus();
            }
          });
          this.applyPendingOrTarget(target);
          return;
        }

        if (isTypst !== this.currentIsTypst) {
          this.currentIsTypst = isTypst;
          this.view.dispatch({
            effects: this.languageCompartment.reconfigure(this.languageExtensions(isTypst)),
          });
        }
        const value = this.content();
        if (value !== this.view.state.doc.toString()) {
          this.syncing = true;
          try {
            this.view.dispatch({
              changes: { from: 0, to: this.view.state.doc.length, insert: value },
            });
          } finally {
            this.syncing = false;
          }
        }
        this.applyPendingOrTarget(target);
      },
    });

    inject(DestroyRef).onDestroy(() => this.view?.destroy());
  }

  /** Moves the cursor to a 1-based line and column, clamping to document bounds. */
  goToPosition(line: number, column: number): void {
    if (!this.view || this.view.state.doc.toString() !== this.content()) {
      this.pendingPosition = { line, column };
      return;
    }
    this.pendingPosition = null;
    this.applyPosition(this.view, line, column);
  }

  /** Returns the current 1-based cursor line and column, if the editor is mounted. */
  cursorPosition(): EditorCursorPosition | null {
    if (!this.view) return null;
    const head = this.view.state.selection.main.head;
    const lineInfo = this.view.state.doc.lineAt(head);
    return {
      line: lineInfo.number,
      column: head - lineInfo.from + 1,
    };
  }

  private applyPendingOrTarget(target: EditorCursorTarget | null): void {
    if (!this.view) return;
    if (this.pendingPosition) {
      const { line, column } = this.pendingPosition;
      this.pendingPosition = null;
      if (target) {
        this.appliedCursorSeq = target.seq;
      }
      this.applyPosition(this.view, line, column);
      return;
    }
    if (target && target.seq !== this.appliedCursorSeq) {
      this.appliedCursorSeq = target.seq;
      this.applyPosition(this.view, target.line, target.column);
    }
  }

  private applyPosition(view: EditorView, line: number, column: number): void {
    const doc = view.state.doc;
    const safeLine = Number.isFinite(line) ? Math.trunc(line) : 1;
    const clampedLine = Math.max(1, Math.min(safeLine, doc.lines));
    const lineInfo = doc.line(clampedLine);

    const safeCol = Number.isFinite(column) ? Math.trunc(column) : 1;
    const clampedOffset = Math.max(0, Math.min(safeCol - 1, lineInfo.length));
    const pos = lineInfo.from + clampedOffset;

    view.dispatch({
      selection: { anchor: pos },
      scrollIntoView: true,
    });
    view.focus();
  }

  private isTypstFile(name: string): boolean {
    return name.toLowerCase().endsWith('.typ');
  }

  private languageExtensions(isTypst: boolean): Extension[] {
    return isTypst ? [typstWithoutLint, syntaxHighlighting(lightHighlight)] : [];
  }
}
