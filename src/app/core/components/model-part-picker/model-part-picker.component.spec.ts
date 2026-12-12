import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { CUSTOM_ELEMENTS_SCHEMA, signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { MODEL_LOADER } from '@core/three-viewer/model-loader';
import { ModelSceneComponent } from '@core/three-viewer/model-scene.component';
import { TranslocoTestingModule } from '@jsverse/transloco';
import { NgtCanvas, NgtCanvasContent } from 'angular-three/dom';
import * as THREE from 'three';
import { ModelPartPickerComponent } from './model-part-picker.component';

describe('ModelPartPickerComponent', () => {
  const mesh = (name: string, opacity = 1) => {
    const material = new THREE.MeshStandardMaterial({ transparent: opacity < 1, opacity });
    const result = new THREE.Mesh(new THREE.BoxGeometry(), material);
    result.name = name;
    return result;
  };

  async function render(inputs: Record<string, unknown> = {}, { failed = false } = {}) {
    vi.spyOn(HTMLCanvasElement.prototype, 'getContext').mockReturnValue({} as never);
    const loader = {
      scene: signal<THREE.Object3D | null>(failed ? null : new THREE.Group()),
      failed: signal(failed),
      percent: () => 0,
      reload: vi.fn(),
    };
    TestBed.configureTestingModule({
      imports: [ModelPartPickerComponent, TranslocoTestingModule.forRoot({ langs: { es: {} } })],
      providers: [
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: MODEL_LOADER, useValue: () => loader },
      ],
    });
    // El canvas necesita WebGL: queda como un elemento sin contenido.
    TestBed.overrideComponent(ModelPartPickerComponent, {
      remove: { imports: [NgtCanvas, NgtCanvasContent, ModelSceneComponent] },
      add: { schemas: [CUSTOM_ELEMENTS_SCHEMA] },
    });
    const fixture = TestBed.createComponent(ModelPartPickerComponent);
    const set = (values: Record<string, unknown>) => {
      Object.entries(values).forEach(([key, value]) => fixture.componentRef.setInput(key, value));
      fixture.detectChanges();
    };
    set({ modelType: 'Sin Corte', ...inputs });

    const element = fixture.nativeElement as HTMLElement;
    const selected: string[] = [];
    fixture.componentInstance.partSelected.subscribe((part) => selected.push(part));
    const picker = fixture.componentInstance as unknown as { onPicked(event: unknown): void };
    /** Pulsa el punto del modelo en el que están las mallas indicadas, de delante atrás. */
    const clickOn = (...meshes: THREE.Object3D[]) => {
      picker.onPicked({
        delta: 0,
        stopPropagation: () => undefined,
        intersections: meshes.map((object) => ({ object })),
      });
      fixture.detectChanges();
    };
    return { element, loader, selected, set, clickOn };
  }

  afterEach(() => vi.restoreAllMocks());

  it('emits the first opaque part under the pointer', async () => {
    const { selected, clickOn } = await render();

    clickOn(mesh('cornea', 0.2), mesh('iris'));

    expect(selected).toEqual(['iris']);
  });

  it('keeps the answer on a background click', async () => {
    const { selected, clickOn } = await render();

    clickOn();
    clickOn(mesh('otra'));

    expect(selected).toEqual([]);
  });

  it('does not answer when disabled', async () => {
    const { selected, clickOn } = await render({ disabled: true });

    clickOn(mesh('iris'));

    expect(selected).toEqual([]);
  });

  it('cycles through overlapping parts without naming them', async () => {
    const { element, selected, set, clickOn } = await render();

    clickOn(mesh('iris'), mesh('ojo'));
    set({ selectedPart: 'iris' });
    element.querySelector<HTMLButtonElement>('.part-picker__candidate--cycle')!.click();

    expect(selected).toEqual(['iris', 'ojo']);
    expect(element.textContent).not.toContain('EYE_PART_');
    expect(element.querySelector('select')).toBeNull();
  });

  it('names the overlapping parts and offers the list when names are allowed', async () => {
    const { element, clickOn } = await render({ showPartNames: true });

    clickOn(mesh('iris'), mesh('ojo'));

    expect(element.querySelectorAll('.part-picker__candidate')).toHaveLength(2);
    expect(element.textContent).toContain('EYE_PART_OJO');
    expect(element.querySelector('select')).not.toBeNull();
  });

  it('offers to retry when the model fails to load', async () => {
    const { element, loader } = await render({}, { failed: true });

    element.querySelector<HTMLButtonElement>('.part-picker__loading button')!.click();

    expect(loader.reload).toHaveBeenCalled();
  });
});
