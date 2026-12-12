import {
  Component,
  computed,
  CUSTOM_ELEMENTS_SCHEMA,
  DestroyRef,
  effect,
  type ElementRef,
  inject,
  input,
  output,
  untracked,
  viewChild,
} from '@angular/core';
import { ANIMATION_DURATION, ANIMATION_EASE } from '@core/three-engine/three-engine.model';
import { extend, injectStore, NgtArgs, objectEvents, type NgtThreeEvent } from 'angular-three';
import { NgtpEffectComposer, NgtpOutline } from 'angular-three-postprocessing';
import { NgtsOrbitControls } from 'angular-three-soba/controls';
import gsap from 'gsap';
import { BlendFunction, OverrideMaterialManager } from 'postprocessing';
import {
  AmbientLight,
  Box3,
  Color,
  DirectionalLight,
  Group,
  LinearSRGBColorSpace,
  type Mesh,
  type Object3D,
  Plane,
  Raycaster,
  Vector2,
  Vector3,
} from 'three';
import { type OrbitControls } from 'three/addons/controls/OrbitControls.js';
import {
  type CameraCommand,
  type CameraView,
  computeDistanceLimits,
  type DistanceLimits,
  zoomDistance,
} from './model.util';

extend({ AmbientLight, DirectionalLight, Group });

const ZOOM_DURATION = 0.4;
const SELECTION_COLOR = 0xff0000;
/**
 * El canvas es `linear` para verse como el visor actual, y entonces la salida no se
 * recodifica a sRGB: hay que compensarlo en el color para que el morado no salga azul.
 */
const HOVER_COLOR = new Color().setHex(0xa855f7, LinearSRGBColorSpace).getHex();

// La máscara del contorno respeta las dos caras de cada material: sin esto, una pieza
// vista por su corte se queda sin contorno.
OverrideMaterialManager.workaroundEnabled = true;

/**
 * Contenido del canvas: luces, modelo, controles de órbita y los dos contornos.
 * Ejecuta las órdenes de cámara y el arrastre de piezas, que necesitan el canvas.
 */
@Component({
  selector: 'app-model-scene',
  templateUrl: './model-scene.component.html',
  imports: [NgtArgs, NgtsOrbitControls, NgtpEffectComposer, NgtpOutline],
  schemas: [CUSTOM_ELEMENTS_SCHEMA],
})
export class ModelSceneComponent {
  readonly model = input.required<Object3D | null>();
  readonly view = input.required<CameraView | null>();
  readonly selection = input.required<Mesh[]>();
  readonly hover = input<Mesh[]>([]);
  readonly command = input<CameraCommand | null>(null);
  /** Pieza que se desplaza al arrastrar (modo mover); `null` si no está activo. */
  readonly draggable = input<Object3D | null>(null);
  /** Mayor desplazamiento del despiece, para que quepa al alejar. */
  readonly maxOffset = input(0);

  readonly pointed = output<NgtThreeEvent<PointerEvent> | null>();
  readonly picked = output<NgtThreeEvent<MouseEvent>>();
  readonly opened = output<NgtThreeEvent<MouseEvent>>();

  private readonly store = injectStore();
  private readonly root = viewChild<ElementRef<Group>>('root');
  /** Vista previa al foco, para volver a ella. */
  private beforeFocus: { position: Vector3; target: Vector3 } | null = null;

  protected readonly limits = computed<DistanceLimits>(() => {
    const view = this.view();
    if (!view) return { min: 0, max: Infinity };
    const fitted = new Vector3(...view.position).distanceTo(new Vector3(...view.target));
    return computeDistanceLimits(view.radius, fitted, this.maxOffset());
  });

  // Cada contorno necesita su capa: con la misma, ambos dibujan las piezas de los dos.
  protected readonly selectionOutline = {
    selectionLayer: 10,
    visibleEdgeColor: SELECTION_COLOR,
    hiddenEdgeColor: SELECTION_COLOR,
    edgeStrength: 4,
    blendFunction: BlendFunction.ALPHA,
  };
  protected readonly hoverOutline = {
    selectionLayer: 11,
    visibleEdgeColor: HOVER_COLOR,
    hiddenEdgeColor: HOVER_COLOR,
    // Por encima de 2 el color se satura y el morado queda casi blanco.
    edgeStrength: 2,
    blendFunction: BlendFunction.ALPHA,
  };

  constructor() {
    // En la plantilla, los eventos sobre elementos `ngt-*` no pasan la comprobación estricta
    // de tipos. Se enganchan al grupo y los de las mallas del modelo suben hasta él.
    objectEvents(() => this.root(), {
      click: (event) => this.picked.emit(event),
      dblclick: (event) => this.opened.emit(event),
      pointermove: (event) => this.pointed.emit(event),
      pointerout: () => this.pointed.emit(null),
    });

    // La cámara pertenece al canvas: se recoloca al cambiar de modelo.
    effect(() => {
      const view = this.view();
      const controls = this.store.controls() as OrbitControls | null;
      if (!view || !controls) return;
      this.beforeFocus = null;
      const { camera } = this.store.snapshot;
      gsap.killTweensOf([camera.position, controls.target]);
      camera.position.set(...view.position);
      controls.target.set(...view.target);
      controls.update();
    });

    effect(() => {
      const command = this.command();
      if (command) untracked(() => this.execute(command));
    });

    this.initDrag();
  }

  private execute(command: CameraCommand): void {
    const controls = this.store.snapshot.controls as OrbitControls | null;
    const view = this.view();
    if (!controls || !view) return;
    const { camera } = this.store.snapshot;

    switch (command.type) {
      case 'focus': {
        this.beforeFocus ??= {
          position: camera.position.clone(),
          target: controls.target.clone(),
        };
        const box = new Box3().setFromObject(command.object);
        const size = box.getSize(new Vector3());
        const center = box.getCenter(new Vector3());
        const direction = camera.getWorldDirection(new Vector3()).negate();
        const distance = Math.max(Math.max(size.x, size.y, size.z) * 2.5, 1.5);
        this.moveCamera(center.clone().addScaledVector(direction, distance), center);
        break;
      }
      case 'unfocus':
        if (this.beforeFocus) {
          this.moveCamera(this.beforeFocus.position, this.beforeFocus.target);
          this.beforeFocus = null;
        }
        break;
      case 'reset':
        this.beforeFocus = null;
        this.moveCamera(new Vector3(...view.position), new Vector3(...view.target));
        break;
      case 'view':
        this.beforeFocus = null;
        this.moveCamera(new Vector3(...command.view.position), new Vector3(...command.view.target));
        break;
      case 'zoom': {
        const offset = camera.position.clone().sub(controls.target);
        const distance = zoomDistance(offset.length(), command.factor, this.limits());
        const position = controls.target.clone().add(offset.setLength(distance));
        this.moveCamera(position, controls.target.clone(), ZOOM_DURATION);
        break;
      }
    }
  }

  private moveCamera(position: Vector3, target: Vector3, duration = ANIMATION_DURATION): void {
    const controls = this.store.snapshot.controls as OrbitControls;
    const to = ({ x, y, z }: Vector3) => ({
      x,
      y,
      z,
      duration,
      ease: ANIMATION_EASE,
      overwrite: true,
    });
    gsap.to(this.store.snapshot.camera.position, to(position));
    gsap.to(controls.target, { ...to(target), onUpdate: () => void controls.update() });
  }

  /** En modo mover, arrastrar desplaza la pieza en el plano paralelo a la pantalla. */
  private initDrag(): void {
    const canvas = this.store.snapshot.gl.domElement;
    const raycaster = new Raycaster();
    const plane = new Plane();
    const grab = new Vector3();
    const point = new Vector3();
    let dragged: Object3D | null = null;

    const intersect = (event: PointerEvent) => {
      const rect = canvas.getBoundingClientRect();
      const pointer = new Vector2(
        ((event.clientX - rect.left) / rect.width) * 2 - 1,
        -((event.clientY - rect.top) / rect.height) * 2 + 1,
      );
      raycaster.setFromCamera(pointer, this.store.snapshot.camera);
      return raycaster.ray.intersectPlane(plane, point);
    };
    const onDown = (event: PointerEvent) => {
      const object = this.draggable();
      if (!object || event.button !== 0) return;
      const position = object.getWorldPosition(new Vector3());
      const normal = this.store.snapshot.camera.getWorldDirection(new Vector3()).negate();
      plane.setFromNormalAndCoplanarPoint(normal, position);
      if (!intersect(event)) return;
      grab.subVectors(position, point);
      dragged = object;
      this.setControlsEnabled(false);
    };
    const onMove = (event: PointerEvent) => {
      if (!dragged || !intersect(event)) return;
      const position = point.clone().add(grab);
      dragged.position.copy(dragged.parent?.worldToLocal(position) ?? position);
    };
    const onUp = () => {
      if (!dragged) return;
      dragged = null;
      this.setControlsEnabled(true);
    };

    canvas.addEventListener('pointerdown', onDown, { capture: true });
    window.addEventListener('pointermove', onMove);
    window.addEventListener('pointerup', onUp);
    window.addEventListener('pointercancel', onUp);
    inject(DestroyRef).onDestroy(() => {
      canvas.removeEventListener('pointerdown', onDown, { capture: true });
      window.removeEventListener('pointermove', onMove);
      window.removeEventListener('pointerup', onUp);
      window.removeEventListener('pointercancel', onUp);
    });
  }

  private setControlsEnabled(enabled: boolean): void {
    const controls = this.store.snapshot.controls as OrbitControls | null;
    if (controls) controls.enabled = enabled;
  }
}
