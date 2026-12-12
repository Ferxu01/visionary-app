import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { NgtCanvas, NgtCanvasContent } from 'angular-three/dom';
import * as THREE from 'three';
import { Model3dNgtSceneComponent } from './model-3d-ngt-scene.component';
import { Model3dNgtComponent } from './model-3d-ngt.component';
import { MODEL_LOADER } from './model-3d-ngt.loader';

describe('Model3dNgtComponent', () => {
  const mesh = (name: string) => {
    const result = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    result.name = name;
    return result;
  };

  afterEach(() => vi.restoreAllMocks());

  async function render({ webgl = true, failed = false } = {}) {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue(
      (webgl ? {} : null) as never,
    );
    const source = new THREE.Group().add(mesh('cornea'), mesh('iris'), mesh('ojo'));
    const loader = {
      scene: signal<THREE.Object3D | null>(failed ? null : source),
      failed: signal(failed),
      percent: () => 0,
      reload: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [Model3dNgtComponent, TranslocoTestingModule.forRoot({ langs: { es: {} } })],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MODEL_LOADER, useValue: () => loader },
      ],
    });
    // El canvas necesita WebGL: queda como un elemento sin contenido.
    TestBed.overrideComponent(Model3dNgtComponent, {
      remove: { imports: [NgtCanvas, NgtCanvasContent, Model3dNgtSceneComponent] },
      add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    });

    const fixture = TestBed.createComponent(Model3dNgtComponent);
    fixture.detectChanges();
    const element = fixture.nativeElement as HTMLElement;
    const query = <T extends Element = HTMLButtonElement>(selector: string) =>
      element.querySelector<T>(selector)!;
    const click = (selector: string) => {
      query(selector).click();
      fixture.detectChanges();
    };
    const partButton = (name: string, selector = '.viewer-lab__part-name') =>
      [...element.querySelectorAll<HTMLElement>('.viewer-lab__part')]
        .find((row) => row.textContent?.includes(name))!
        .querySelector<HTMLButtonElement>(selector)!;
    const press = (key: string) => {
      window.dispatchEvent(new KeyboardEvent('keydown', { key }));
      fixture.detectChanges();
    };
    return { fixture, element, loader, query, click, partButton, press };
  }

  const pressed = (button: Element) => button.getAttribute('aria-pressed');

  it('lists the parts and opens the card of the selected one', async () => {
    const { element, query, partButton, fixture } = await render();

    expect(element.querySelectorAll('.viewer-lab__part')).toHaveLength(3);
    expect(query('[data-action="focus"]').disabled).toBe(true);

    partButton('EYE_PART_IRIS').click();
    fixture.detectChanges();

    expect(pressed(partButton('EYE_PART_IRIS'))).toBe('true');
    expect(element.querySelector('.info-modal')).not.toBeNull();
    expect(query('[data-action="focus"]').disabled).toBe(false);
  });

  it('focuses and moves with the buttons and the shortcuts', async () => {
    const { query, partButton, press, fixture } = await render();
    partButton('EYE_PART_IRIS').click();
    fixture.detectChanges();

    press('h');
    press('g');
    expect(pressed(query('[data-action="focus"]'))).toBe('true');
    expect(pressed(query('[data-action="move"]'))).toBe('true');

    press('Escape');
    expect(pressed(query('[data-action="focus"]'))).toBe('false');
    expect(pressed(query('[data-action="move"]'))).toBe('false');
    expect(pressed(partButton('EYE_PART_IRIS'))).toBe('false');
  });

  it('hides parts and reset shows everything assembled again', async () => {
    const { element, query, click, partButton, fixture } = await render();
    partButton('EYE_PART_IRIS').click();
    fixture.detectChanges();

    partButton('EYE_PART_IRIS', '[data-action="hide"]').click();
    click('[data-action="explode"]');
    expect(element.querySelector('.info-modal')).toBeNull();
    expect(query('[data-action="show-all"]').disabled).toBe(false);

    click('[data-action="reset"]');
    expect(pressed(query('[data-action="explode"]'))).toBe('false');
    expect(pressed(partButton('EYE_PART_IRIS', '[data-action="hide"]'))).toBe('false');
    expect(query('[data-action="show-all"]').disabled).toBe(true);
  });

  it('offers to retry when the model fails to load', async () => {
    const { loader, click } = await render({ failed: true });

    click('.viewer__retry');

    expect(loader.reload).toHaveBeenCalled();
  });

  it('warns when the browser has no WebGL', async () => {
    const { element } = await render({ webgl: false });

    expect(element.querySelector('[role="alert"]')).not.toBeNull();
    expect(element.querySelector('.viewer-lab__panel')).toBeNull();
  });
});
