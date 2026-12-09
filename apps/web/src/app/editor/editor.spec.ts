import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Editor } from './editor';

describe('Editor', () => {
  let component: Editor;
  let fixture: ComponentFixture<Editor>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [Editor],
    }).compileComponents();

    fixture = TestBed.createComponent(Editor);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('should create', () => {
    expect(component).toBeTruthy();
  });

  it('replaces the document when content changes without echoing it', async () => {
    const emitted: string[] = [];
    component.contentChange.subscribe((value) => emitted.push(value));

    fixture.componentRef.setInput('content', '= Título');
    await fixture.whenStable();

    const content = fixture.nativeElement.querySelector('.cm-content') as HTMLElement;
    expect(content.textContent).toContain('= Título');
    expect(emitted).toEqual([]);
  });

  it('emits saveRequested on Ctrl+S and prevents the browser default', () => {
    let saved = false;
    component.saveRequested.subscribe(() => (saved = true));
    const event = new KeyboardEvent('keydown', {
      key: 's',
      ctrlKey: true,
      bubbles: true,
      cancelable: true,
    });

    const content = fixture.nativeElement.querySelector('.cm-content') as HTMLElement;
    content.dispatchEvent(event);

    expect(saved).toBe(true);
    expect(event.defaultPrevented).toBe(true);
  });

  it('moves the cursor to a 1-based line and column and focuses the editor', async () => {
    fixture.componentRef.setInput('content', 'linha 1\nlinha 2\nlinha 3 aqui');
    await fixture.whenStable();

    component.goToPosition(3, 7);

    expect(component.cursorPosition()).toEqual({ line: 3, column: 7 });
    const content = fixture.nativeElement.querySelector('.cm-content') as HTMLElement;
    expect(document.activeElement).toBe(content);
  });

  it('clamps out-of-bounds positions safely to document limits', async () => {
    fixture.componentRef.setInput('content', 'abc\ndefg');
    await fixture.whenStable();

    component.goToPosition(99, 99);
    expect(component.cursorPosition()).toEqual({ line: 2, column: 5 });

    component.goToPosition(0, -3);
    expect(component.cursorPosition()).toEqual({ line: 1, column: 1 });
  });

  it('applies a queued cursor position after pending content renders', async () => {
    fixture.componentRef.setInput('content', 'primeira\nsegunda linha');
    component.goToPosition(2, 9);
    await fixture.whenStable();

    expect(component.cursorPosition()).toEqual({ line: 2, column: 9 });
  });

  it('switches between Typst highlighting for .typ and plain text for other extensions', async () => {
    fixture.componentRef.setInput('fileName', 'chapters/intro.TYP');
    fixture.componentRef.setInput('content', '= Heading');
    await fixture.whenStable();

    const typstContent = (fixture.nativeElement as HTMLElement).querySelector('.cm-content');
    expect(typstContent?.textContent).toContain('= Heading');

    fixture.componentRef.setInput('fileName', 'refs.bib');
    fixture.componentRef.setInput('content', '@article{a,}');
    await fixture.whenStable();

    expect(typstContent?.textContent).toContain('@article{a,}');
  });

  it('moves cursor to end of document when clicking empty space in scroller', async () => {
    fixture.componentRef.setInput('content', 'line 1\nline 2');
    await fixture.whenStable();

    const scroller = (fixture.nativeElement as HTMLElement).querySelector('.cm-scroller')!;
    scroller.dispatchEvent(new MouseEvent('mousedown', { bubbles: true }));

    const view = (component as unknown as { view: { state: { selection: { main: { head: number } } } } }).view;
    expect(view.state.selection.main.head).toBe('line 1\nline 2'.length);
  });
});
