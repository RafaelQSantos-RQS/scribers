import { ComponentFixture, TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';

import en from '../../../public/i18n/en.json';
import { EditorTabs } from './editor-tabs';

describe('EditorTabs', () => {
  let component: EditorTabs;
  let fixture: ComponentFixture<EditorTabs>;

  beforeEach(async () => {
    await TestBed.configureTestingModule({
      imports: [
        EditorTabs,
        TranslocoTestingModule.forRoot({
          langs: { en },
          translocoConfig: { availableLangs: ['en'], defaultLang: 'en' },
        }),
      ],
    }).compileComponents();

    fixture = TestBed.createComponent(EditorTabs);
    component = fixture.componentInstance;
    await fixture.whenStable();
  });

  it('shows main.typ without a close button', () => {
    const host = fixture.nativeElement as HTMLElement;
    const labels = host.querySelectorAll('.tab__label');
    expect(labels).toHaveLength(1);
    expect(labels[0].textContent?.trim()).toBe('main.typ');
    expect(host.querySelector('.tab__close')).toBeNull();
  });

  it('shows close buttons only on non-main tabs and emits events without cross-firing', async () => {
    fixture.componentRef.setInput('tabs', ['main.typ', 'capitulo.typ']);
    fixture.componentRef.setInput('activeTab', 'capitulo.typ');
    await fixture.whenStable();

    const selected: string[] = [];
    const closed: string[] = [];
    component.tabSelected.subscribe((name) => selected.push(name));
    component.tabClosed.subscribe((name) => closed.push(name));

    const host = fixture.nativeElement as HTMLElement;
    const closeButtons = host.querySelectorAll('.tab__close');
    expect(closeButtons).toHaveLength(1);

    (closeButtons[0] as HTMLButtonElement).click();
    expect(closed).toEqual(['capitulo.typ']);
    expect(selected).toEqual([]);

    const labels = host.querySelectorAll('.tab__label');
    (labels[0] as HTMLButtonElement).click();
    expect(selected).toEqual(['main.typ']);
  });

  it('displays base name on the tab and full relative path in title', async () => {
    fixture.componentRef.setInput('tabs', ['main.typ', 'chapters/intro.typ', 'appendix/intro.typ']);
    fixture.componentRef.setInput('activeTab', 'chapters/intro.typ');
    await fixture.whenStable();

    const host = fixture.nativeElement as HTMLElement;
    const labels = Array.from(host.querySelectorAll('.tab__label')) as HTMLButtonElement[];
    expect(labels.map((el) => el.textContent?.trim())).toEqual([
      'main.typ',
      'intro.typ',
      'intro.typ',
    ]);
    expect(labels.map((el) => el.title)).toEqual([
      'main.typ',
      'chapters/intro.typ',
      'appendix/intro.typ',
    ]);
  });
});
