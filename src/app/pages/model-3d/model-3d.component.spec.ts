import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DragManagerService } from '@core/three-engine/drag-manager.service';
import { EngineService } from '@core/three-engine/engine.service';
import { TranslocoTestingModule } from '@jsverse/transloco';
import * as THREE from 'three';
import { Model3dComponent } from './model-3d.component';

describe('Model3dComponent', () => {
  const part = new THREE.Object3D();
  part.name = 'iris';

  const createEngine = () => ({
    isFocused: signal(false),
    init: vi.fn(),
    dispose: vi.fn(),
    getOutlinePass: () => ({ selectedObjects: [] }),
    getDomElement: () => document.createElement('canvas'),
    loadModel: vi.fn<(type: string, onLoad: () => void, onError: () => void) => void>(
      (_type, onLoad) => onLoad(),
    ),
    findPart: (id: string) => (id === 'iris' ? part : null),
    hasExplodableParts: () => true,
  });

  async function render(engine = createEngine()) {
    TestBed.configureTestingModule({
      imports: [Model3dComponent, TranslocoTestingModule.forRoot({ langs: { es: {} } })],
      providers: [
        // Los iconos se piden por HTTP.
        provideHttpClient(),
        provideHttpClientTesting(),
        { provide: EngineService, useValue: engine },
        {
          provide: DragManagerService,
          useValue: { moveMode: signal(false), init: vi.fn(), setMoveMode: vi.fn() },
        },
      ],
    });
    const fixture = TestBed.createComponent(Model3dComponent);
    fixture.detectChanges();
    return { fixture, element: fixture.nativeElement as HTMLElement, engine };
  }

  it('selects a part from the list without the mouse on the canvas', async () => {
    const { fixture, element } = await render();
    const focus = () => element.querySelector<HTMLButtonElement>('[data-action="focus"]')!;
    expect(focus().disabled).toBe(true);

    element.querySelector<HTMLButtonElement>('.viewer__cut--part .dropdown__button')!.click();
    fixture.detectChanges();
    const options = element.querySelectorAll<HTMLButtonElement>('.selector__option');
    expect(options.length).toBe(2);
    options[1].click();
    fixture.detectChanges();

    expect(element.querySelector('.info-modal')).not.toBeNull();
    expect(focus().disabled).toBe(false);
  });

  it('offers to retry when the model fails to load', async () => {
    const engine = createEngine();
    engine.loadModel.mockImplementationOnce((_type, _onLoad, onError) => onError());
    const { fixture, element } = await render(engine);

    element.querySelector<HTMLButtonElement>('.viewer__retry')!.click();
    fixture.detectChanges();

    expect(engine.loadModel).toHaveBeenCalledTimes(2);
    expect(element.querySelector('[role="alert"]')).toBeNull();
  });

  it('warns when the browser cannot start WebGL', async () => {
    vi.spyOn(console, 'error').mockImplementation(() => undefined);
    const engine = createEngine();
    engine.init.mockImplementation(() => {
      throw new Error('WebGL');
    });
    const { element } = await render(engine);

    expect(element.querySelector('[role="alert"]')).not.toBeNull();
    expect(element.querySelector('[role="toolbar"]')).toBeNull();
    vi.restoreAllMocks();
  });
});
