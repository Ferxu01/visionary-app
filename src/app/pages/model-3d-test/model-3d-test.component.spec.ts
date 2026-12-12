import { provideHttpClient } from '@angular/common/http';
import { provideHttpClientTesting } from '@angular/common/http/testing';
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DragManagerService } from '@core/three-engine/drag-manager.service';
import { EngineService } from '@core/three-engine/engine.service';
import { normalizePartName } from '@core/three-engine/three-engine.model';
import { TranslocoTestingModule } from '@jsverse/transloco';
import * as THREE from 'three';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { Model3dTestComponent } from './model-3d-test.component';

describe('Model3dTestComponent', () => {
  const mesh = (name: string) => {
    const result = new THREE.Mesh(new THREE.BoxGeometry(), new THREE.MeshStandardMaterial());
    result.name = name;
    return result;
  };

  const createEngine = () => {
    const scene = new THREE.Scene();
    const camera = new THREE.PerspectiveCamera();
    camera.position.set(0, 0, 5);
    const model = new THREE.Group().add(mesh('cornea'), mesh('iris'), mesh('ojo'));
    const findPart = (id: string) => {
      let found: THREE.Object3D | null = null;
      model.traverse((child) => {
        if (!found && child !== model && normalizePartName(child.name) === id) found = child;
      });
      return found;
    };

    const outlinePass = new OutlinePass(new THREE.Vector2(1, 1), scene, camera);

    return {
      model,
      isFocused: signal(false),
      init: vi.fn(),
      dispose: vi.fn(),
      getOutlinePass: () => outlinePass,
      getScene: () => scene,
      getCamera: () => camera,
      getControls: () => ({ target: new THREE.Vector3(), minDistance: 0, maxDistance: Infinity }),
      getDomElement: () => document.createElement('canvas'),
      getCurrentModel: () => model,
      loadModel: vi.fn<
        (type: string, onLoad: (model: THREE.Object3D) => void, onError: () => void) => void
      >((_type, onLoad) => onLoad(model)),
      findPart,
      hasExplodableParts: () => true,
      resetModel: vi.fn(),
      resetFocus: vi.fn(),
      setExploded: vi.fn(),
    };
  };

  async function render(engine = createEngine()) {
    TestBed.configureTestingModule({
      imports: [Model3dTestComponent, TranslocoTestingModule.forRoot({ langs: { es: {} } })],
      // Los iconos se piden por HTTP.
      providers: [provideHttpClient(), provideHttpClientTesting()],
    });
    // Los servicios del motor se proveen en el propio componente.
    TestBed.overrideProvider(EngineService, { useValue: engine });
    TestBed.overrideProvider(DragManagerService, {
      useValue: { moveMode: signal(false), init: vi.fn(), setMoveMode: vi.fn() },
    });

    const fixture = TestBed.createComponent(Model3dTestComponent);
    fixture.detectChanges();

    // La carga es un `resource`: su resultado llega en una tarea posterior.
    const settle = async () => {
      await new Promise((resolve) => setTimeout(resolve));
      fixture.detectChanges();
    };
    await settle();

    const element = fixture.nativeElement as HTMLElement;
    const query = <T extends Element = HTMLButtonElement>(selector: string) =>
      element.querySelector<T>(selector)!;
    const click = (selector: string) => {
      query(selector).click();
      fixture.detectChanges();
    };
    const partRow = (name: string) =>
      [...element.querySelectorAll<HTMLElement>('.viewer-lab__part')].find((row) =>
        row.textContent?.includes(name),
      )!;
    return { fixture, element, engine, query, click, partRow, settle };
  }

  it('lists the parts of the model and selects one from the list', async () => {
    const { element, query, partRow, fixture } = await render();

    // Sin traducciones, Transloco muestra la clave (con el idioma como prefijo).
    const names = [...element.querySelectorAll('.viewer-lab__part-name')].map((name) =>
      name.textContent?.trim().replace(/^\w+\./, ''),
    );
    // La pupila es seleccionable en este corte, pero no está en el modelo.
    expect(names).toEqual(['EYE_PART_CORNEA', 'EYE_PART_IRIS', 'EYE_PART_OJO']);
    expect(query('[data-action="focus"]').disabled).toBe(true);

    const iris =
      partRow('EYE_PART_IRIS').querySelector<HTMLButtonElement>('.viewer-lab__part-name')!;
    iris.click();
    fixture.detectChanges();

    expect(iris.getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector('.info-modal')).not.toBeNull();
    expect(query('[data-action="focus"]').disabled).toBe(false);
  });

  it('hides and isolates parts, and deselects a part that is no longer visible', async () => {
    const { engine, query, click, partRow, fixture, element } = await render();
    const [cornea, iris, eye] = engine.model.children;

    partRow('EYE_PART_IRIS').querySelector<HTMLButtonElement>('.viewer-lab__part-name')!.click();
    fixture.detectChanges();

    const hideIris =
      partRow('EYE_PART_IRIS').querySelector<HTMLButtonElement>('[data-action="hide"]')!;
    hideIris.click();
    fixture.detectChanges();
    expect(iris.visible).toBe(false);
    expect(hideIris.getAttribute('aria-pressed')).toBe('true');
    expect(element.querySelector('.info-modal')).toBeNull();

    partRow('EYE_PART_CORNEA').querySelector<HTMLButtonElement>('[data-action="isolate"]')!.click();
    fixture.detectChanges();
    expect([cornea.visible, iris.visible, eye.visible]).toEqual([true, false, false]);

    click('[data-action="show-all"]');
    expect([cornea.visible, iris.visible, eye.visible]).toEqual([true, true, true]);
    expect(query('[data-action="show-all"]').disabled).toBe(true);
  });

  it('separates the parts and shows everything assembled again on reset', async () => {
    const { engine, query, click, partRow, fixture } = await render();
    const hideIris = () =>
      partRow('EYE_PART_IRIS').querySelector<HTMLButtonElement>('[data-action="hide"]')!;

    click('[data-action="explode"]');
    hideIris().click();
    fixture.detectChanges();
    expect(engine.setExploded).toHaveBeenLastCalledWith(true);

    click('[data-action="reset"]');
    expect(engine.resetModel).toHaveBeenCalled();
    expect(engine.setExploded).toHaveBeenLastCalledWith(false);
    expect(query('[data-action="explode"]').getAttribute('aria-pressed')).toBe('false');
    expect(hideIris().getAttribute('aria-pressed')).toBe('false');
    expect(engine.model.children[1].visible).toBe(true);
  });

  it('loads another cut and shows every part again', async () => {
    const { engine, element, partRow, fixture, settle } = await render();
    partRow('EYE_PART_IRIS').querySelector<HTMLButtonElement>('[data-action="hide"]')!.click();
    fixture.detectChanges();

    const sagittal = [...element.querySelectorAll<HTMLButtonElement>('.viewer-lab__segment')].find(
      (segment) => segment.textContent?.includes('SAGITTAL'),
    )!;
    sagittal.click();
    fixture.detectChanges();
    await settle();

    expect(engine.loadModel).toHaveBeenLastCalledWith(
      'Sagital',
      expect.any(Function),
      expect.any(Function),
      expect.any(Function),
    );
    expect(sagittal.getAttribute('aria-pressed')).toBe('true');
    const hideIris = partRow('EYE_PART_IRIS').querySelector('[data-action="hide"]')!;
    expect(hideIris.getAttribute('aria-pressed')).toBe('false');
  });

  it('highlights in the list the part pointed at', async () => {
    const { partRow, fixture } = await render();
    const row = partRow('EYE_PART_CORNEA');

    row.dispatchEvent(new Event('mouseenter'));
    fixture.detectChanges();
    expect(row.classList).toContain('viewer-lab__part--hovered');

    row.dispatchEvent(new Event('mouseleave'));
    fixture.detectChanges();
    expect(row.classList).not.toContain('viewer-lab__part--hovered');
  });

  it('collapses and expands the panel', async () => {
    const { query, click } = await render();
    const toggle = () => query('.viewer-lab__toggle');
    const expanded = toggle().getAttribute('aria-expanded');

    click('.viewer-lab__toggle');
    expect(toggle().getAttribute('aria-expanded')).not.toBe(expanded);
    expect(query<HTMLElement>('#viewer-lab-panel-body').hidden).toBe(expanded === 'true');
  });

  it('offers to retry when the model fails to load', async () => {
    const engine = createEngine();
    engine.loadModel.mockImplementationOnce((_type, _onLoad, onError) => onError());
    const { click, element, settle } = await render(engine);

    click('.viewer__retry');
    await settle();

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
    expect(element.querySelector('.viewer-lab__panel')).toBeNull();
    vi.restoreAllMocks();
  });
});
