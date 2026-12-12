import { Injectable, OnDestroy, signal } from '@angular/core';
import * as THREE from 'three';
import { OrbitControls } from 'three/addons/controls/OrbitControls.js';
import { EffectComposer } from 'three/addons/postprocessing/EffectComposer.js';
import { RenderPass } from 'three/addons/postprocessing/RenderPass.js';
import { OutlinePass } from 'three/addons/postprocessing/OutlinePass.js';
import { GLTF, GLTFLoader } from 'three/addons/loaders/GLTFLoader.js';
import gsap from 'gsap';
import {
  ANIMATION_DURATION,
  ANIMATION_EASE,
  EXPLOSION_CONFIGS,
  MODEL_PATHS,
  ModelRoute,
  ModelType,
  normalizePartName,
  OUTLINE_VISIBLE_COLOR_RGB,
} from './three-engine.model';

@Injectable({ providedIn: 'root' })
export class EngineService implements OnDestroy {
  // Contexto 3D
  private scene!: THREE.Scene;
  private camera!: THREE.PerspectiveCamera;
  private renderer!: THREE.WebGLRenderer;
  private controls!: OrbitControls;
  private composer!: EffectComposer;
  private outlinePass!: OutlinePass;
  private animationFrameId!: number;
  private resizeObserver: ResizeObserver | null = null;

  // Estado del modelo
  private currentModel: THREE.Object3D | null = null;
  private currentModelType: ModelType = 'Sin Corte';
  private isExploded = false;
  /** Identifica la última carga pedida: las anteriores se descartan al terminar. */
  private loadRequest = 0;
  /** Archivos ya descargados: volver a un corte no repite la descarga. */
  private readonly modelFiles = new Map<ModelRoute, ArrayBuffer>();

  // Transformaciones iniciales
  private readonly initialPositions = new Map<THREE.Object3D, THREE.Vector3>();
  private readonly initialRotations = new Map<THREE.Object3D, THREE.Euler>();
  private readonly initialCameraPos = new THREE.Vector3();
  private readonly initialTargetPos = new THREE.Vector3();
  /** Vista calculada al cargar el modelo, base de las vistas orbitales. */
  private readonly fittedCameraPos = new THREE.Vector3();
  private readonly fittedTargetPos = new THREE.Vector3();

  // --- Estado de Foco de Cámara ---
  private savedFocusCameraPos: THREE.Vector3 | null = null;
  private savedFocusTargetPos: THREE.Vector3 | null = null;
  private readonly focused = signal(false);
  /** Indica si la cámara está enfocada en una pieza. */
  readonly isFocused = this.focused.asReadonly();

  init(canvas: HTMLCanvasElement): void {
    this.scene = new THREE.Scene();

    // Dimensiones reales del contenedor o ventana
    const width = canvas.parentElement?.clientWidth || canvas.clientWidth || window.innerWidth;
    const height = canvas.parentElement?.clientHeight || canvas.clientHeight || window.innerHeight;

    this.setupCamera(width, height);
    this.setupRenderer(canvas, width, height);
    this.setupControls();
    this.setupPostProcessing(width, height);
    this.setupLights();

    this.animate();
    this.observeContainerResize(canvas);
  }

  /**
   * Carga el modelo de un corte. Si antes de terminar se pide otro o se libera el motor,
   * el resultado se descarta y no se llama a ningún callback.
   */
  loadModel(
    modelType: ModelType,
    onLoad?: (model: THREE.Object3D) => void,
    onError?: () => void,
    onProgress?: (percent: number | null) => void,
  ): void {
    const request = ++this.loadRequest;

    this.loadGltf(
      MODEL_PATHS[modelType],
      (gltf) => {
        if (request !== this.loadRequest) return;
        this.clearCurrentModel();
        this.currentModelType = modelType;

        this.currentModel = gltf.scene;

        // Formatear nombres de las partes a minúsculas
        this.currentModel.traverse((child) => {
          if (child instanceof THREE.Mesh) {
            child.name = child.name.toLowerCase();
          }
        });

        this.scene.add(this.currentModel);
        this.fitCameraToModel(this.currentModel);
        this.saveInitialState(this.controls.target);

        onLoad?.(this.currentModel);
      },
      (error) => {
        if (request !== this.loadRequest) return;
        console.error('Error al cargar el modelo 3D:', error);
        onError?.();
      },
      (percent) => {
        if (request === this.loadRequest) onProgress?.(percent);
      },
    );
  }

  private loadGltf(
    url: ModelRoute,
    onLoad: (gltf: GLTF) => void,
    onError: (error: unknown) => void,
    onProgress: (percent: number | null) => void,
  ): void {
    const parse = (file: ArrayBuffer) =>
      new GLTFLoader().parse(file, THREE.LoaderUtils.extractUrlBase(url), onLoad, onError);

    const cached = this.modelFiles.get(url);
    if (cached) return parse(cached);

    new THREE.FileLoader().setResponseType('arraybuffer').load(
      url,
      (data) => {
        const file = data as ArrayBuffer;
        this.modelFiles.set(url, file);
        parse(file);
      },
      ({ lengthComputable, loaded, total }) =>
        onProgress(lengthComputable ? Math.round((loaded / total) * 100) : null),
      onError,
    );
  }

  /**
   * Restablece el modelo y la cámara a su posición y rotación iniciales.
   */
  resetModel(): void {
    if (!this.currentModel) return;

    this.resetFocus();

    // 1. Restaurar posición y rotación de las partes
    this.currentModel.traverse((child) => {
      if (this.initialPositions.has(child)) {
        const initialPosition = this.initialPositions.get(child)!;
        const initialRotation = this.initialRotations.get(child)!;

        this.animateTransform(child.position, initialPosition);
        this.animateTransform(child.rotation, initialRotation);
      }
    });

    // 2. Restaurar Cámara y OrbitControls
    this.animateTransform(this.camera.position, this.initialCameraPos);
    this.animateTransform(this.controls.target, this.initialTargetPos, () =>
      this.controls.update(),
    );

    this.isExploded = false;
  }

  /** Deja el modelo desglosado o ensamblado; no hace nada si ya lo está. */
  setExploded(exploded: boolean): void {
    if (exploded !== this.isExploded) this.toggleExplosion();
  }

  /**
   * Alterna entre el modelo ensamblado y desglosado (explotado).
   */
  toggleExplosion(): boolean {
    if (!this.currentModel) return false;

    // Obtener la configuración correspondiente al modelo cargado
    const currentConfig = EXPLOSION_CONFIGS[this.currentModelType] || {};

    // 2. Iterar sobre las mallas y aplicar animación según la pieza
    this.currentModel.traverse((child) => {
      if (child instanceof THREE.Mesh && this.initialPositions.has(child)) {
        const initialPosition = this.initialPositions.get(child)!;
        const normalizedName = normalizePartName(child.name);
        const offsetVector = currentConfig[normalizedName] || new THREE.Vector3(0, 0, 0);

        // Calcular posición objetivo (si está explotado regresa a la inicial, sino añade el offset)
        const targetPosition = this.isExploded
          ? initialPosition.clone()
          : initialPosition.clone().add(offsetVector);

        this.animateTransform(child.position, targetPosition);
      }
    });

    this.isExploded = !this.isExploded;
    return this.isExploded;
  }

  /**
   * Objeto del modelo cargado que representa la parte indicada. Se recorre de
   * padres a hijos, así una parte formada por varias mallas (p. ej. el cristalino)
   * se devuelve como su grupo y se resalta entera.
   */
  findPart(partId: string): THREE.Object3D | null {
    let found: THREE.Object3D | null = null;
    this.currentModel?.traverse((child) => {
      if (!found && child !== this.currentModel && normalizePartName(child.name) === partId) {
        found = child;
      }
    });
    return found;
  }

  /**
   * Coloca la cámara girada `azimuthDegrees` alrededor del eje vertical respecto a
   * la vista ajustada al cargar, a `distanceFactor` veces su distancia, y fija esa
   * vista como la inicial: «restablecer» vuelve a ella.
   */
  setInitialView(azimuthDegrees: number, distanceFactor = 1): void {
    this.camera.position.copy(this.getOrbitPosition(azimuthDegrees, distanceFactor));
    this.camera.lookAt(this.controls.target);
    this.controls.update();
    this.initialCameraPos.copy(this.camera.position);
  }

  /** Anima la cámara a una vista orbital (ver `setInitialView`) sin cambiar la inicial. */
  animateCameraToView(azimuthDegrees: number, distanceFactor = 1): void {
    this.animateTransform(
      this.camera.position,
      this.getOrbitPosition(azimuthDegrees, distanceFactor),
    );
    this.animateTransform(this.controls.target, this.fittedTargetPos, () => this.controls.update());
  }

  private getOrbitPosition(azimuthDegrees: number, distanceFactor: number): THREE.Vector3 {
    const offset = this.fittedCameraPos.clone().sub(this.fittedTargetPos);
    offset.applyAxisAngle(new THREE.Vector3(0, 1, 0), THREE.MathUtils.degToRad(azimuthDegrees));
    offset.multiplyScalar(distanceFactor);
    return this.fittedTargetPos.clone().add(offset);
  }

  /** Indica si alguna pieza del modelo cargado se desplaza al separar las piezas. */
  hasExplodableParts(): boolean {
    const config = EXPLOSION_CONFIGS[this.currentModelType] ?? {};
    let found = false;
    this.currentModel?.traverse((child) => {
      if (!found && child instanceof THREE.Mesh && config[normalizePartName(child.name)]) {
        found = true;
      }
    });
    return found;
  }

  getCamera(): THREE.PerspectiveCamera {
    return this.camera;
  }

  getControls(): OrbitControls {
    return this.controls;
  }

  getScene(): THREE.Scene {
    return this.scene;
  }

  getDomElement(): HTMLCanvasElement {
    return this.renderer.domElement;
  }

  getOutlinePass(): OutlinePass {
    return this.outlinePass;
  }

  getCurrentModel(): THREE.Object3D | null {
    return this.currentModel;
  }

  /**
   * Guarda la posición actual de la cámara antes de realizar un acercamiento/focus.
   */
  storePreFocusCameraState(): void {
    if (!this.savedFocusCameraPos) {
      this.savedFocusCameraPos = this.camera.position.clone();
      this.savedFocusTargetPos = this.controls.target.clone();
    }
    this.focused.set(true);
  }

  animateTransform(
    target: THREE.Vector3 | THREE.Euler,
    destination: THREE.Vector3 | THREE.Euler,
    onUpdate?: () => void,
  ): void {
    gsap.to(target, {
      x: destination.x,
      y: destination.y,
      z: destination.z,
      duration: ANIMATION_DURATION,
      ease: ANIMATION_EASE,
      onUpdate: onUpdate,
    });
  }

  /**
   * Restablece la cámara y la opacidad de los materiales al estado previo al foco.
   */
  resetFocus(): void {
    // 1. Restaurar posición de la cámara
    if (this.savedFocusCameraPos && this.savedFocusTargetPos) {
      this.animateTransform(this.camera.position, this.savedFocusCameraPos);
      this.animateTransform(this.controls.target, this.savedFocusTargetPos, () =>
        this.controls.update(),
      );

      this.savedFocusCameraPos = null;
      this.savedFocusTargetPos = null;
    }

    this.focused.set(false);

    // 2. Restaurar opacidades originales de todos los materiales
    this.scene.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        const materials = Array.isArray(child.material) ? child.material : [child.material];

        materials.forEach((mat) => {
          delete mat.userData['faded'];
          if (mat.userData['origOpacity'] !== undefined) {
            gsap.killTweensOf(mat);
            gsap.to(mat, {
              opacity: mat.userData['origOpacity'],
              duration: ANIMATION_DURATION,
              ease: ANIMATION_EASE,
              onComplete: () => {
                mat.transparent = mat.userData['origTransparent'];
                delete mat.userData['origOpacity'];
                delete mat.userData['origTransparent'];
              },
            });
          }
        });
      }
    });
  }

  /**
   * Rota el modelo activo o el objeto seleccionado los grados indicados en el eje especificado.
   */
  rotateCurrentTarget(
    degrees: number,
    axis: 'x' | 'y' | 'z',
    targetObject?: THREE.Object3D | null,
    duration: number = ANIMATION_DURATION,
  ): void {
    const target = targetObject || this.currentModel;
    if (!target) return;

    const radians = THREE.MathUtils.degToRad(degrees);

    gsap.to(target.rotation, {
      [axis]: target.rotation[axis] + radians,
      duration,
      ease: ANIMATION_EASE,
      onUpdate: () => target.updateMatrix(),
    });
  }

  private setupCamera(width: number, height: number): void {
    this.camera = new THREE.PerspectiveCamera(75, width / height, 0.1, 1000);
    this.camera.position.set(0, 2, 5);
  }

  private setupRenderer(canvas: HTMLCanvasElement, width: number, height: number): void {
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true, alpha: true });
    this.renderer.setSize(width, height);
    this.renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  }

  private setupControls(): void {
    this.controls = new OrbitControls(this.camera, this.renderer.domElement);
    this.controls.enableDamping = true;
  }

  private setupPostProcessing(width: number, height: number): void {
    this.composer = new EffectComposer(this.renderer);
    this.composer.addPass(new RenderPass(this.scene, this.camera));

    this.outlinePass = new OutlinePass(new THREE.Vector2(width, height), this.scene, this.camera);
    this.outlinePass.visibleEdgeColor.set(OUTLINE_VISIBLE_COLOR_RGB);
    this.composer.addPass(this.outlinePass);
  }

  /**
   * Poca luz ambiental y una direccional principal (más una de relleno opuesta) para
   * que las piezas claras, como la esclera o la córnea, tengan sombreado y relieve.
   */
  private setupLights(): void {
    const ambientLight = new THREE.AmbientLight(0xffffff, 1.4);
    const keyLight = new THREE.DirectionalLight(0xffffff, 2.4);
    keyLight.position.set(5, 10, 7.5);
    const fillLight = new THREE.DirectionalLight(0xffffff, 0.9);
    fillLight.position.set(-5, -4, -6);
    this.scene.add(ambientLight, keyLight, fillLight);
  }

  private fitCameraToModel(model: THREE.Object3D): void {
    // Centrar la cámara y el target de OrbitControls en el modelo cargado
    const box = new THREE.Box3().setFromObject(model);
    const center = box.getCenter(new THREE.Vector3());
    const size = box.getSize(new THREE.Vector3());

    this.controls.target.copy(center);

    // Ajustar posición de la cámara según el tamaño del modelo
    const maxDim = Math.max(size.x, size.y, size.z);
    const fov = this.camera.fov * (Math.PI / 180);
    const cameraZ = Math.abs(maxDim / 2 / Math.tan(fov / 2)) * 2.5;

    this.camera.position.set(center.x, center.y + maxDim * 0.2, center.z + cameraZ);
    this.camera.lookAt(center);
    this.controls.update();
  }

  private saveInitialState(targetCenter: THREE.Vector3): void {
    this.initialPositions.clear();
    this.initialRotations.clear();

    if (this.currentModel) {
      // También los grupos: las piezas de varias mallas se mueven y rotan enteras.
      this.currentModel.traverse((child) => {
        this.initialPositions.set(child, child.position.clone());
        this.initialRotations.set(child, child.rotation.clone());
      });
    }

    this.initialCameraPos.copy(this.camera.position);
    this.initialTargetPos.copy(targetCenter);
    this.fittedCameraPos.copy(this.camera.position);
    this.fittedTargetPos.copy(targetCenter);
    this.isExploded = false;
  }

  private animate = (): void => {
    this.animationFrameId = requestAnimationFrame(this.animate);
    this.controls.update();
    this.composer.render();
  };

  private clearCurrentModel(): void {
    // La vista previa al foco pertenece al modelo que se descarta.
    this.savedFocusCameraPos = null;
    this.savedFocusTargetPos = null;
    this.focused.set(false);

    if (!this.currentModel) return;

    this.currentModel.traverse((child) => {
      if (child instanceof THREE.Mesh) {
        // 1. Libera los vértices y caras (VBOs) de la GPU
        if (child.geometry) {
          child.geometry.dispose();
        }

        // 2. Libera los shaders y mapas de texturas asociados
        if (Array.isArray(child.material)) {
          child.material.forEach((mat) => this.disposeMaterial(mat));
        } else if (child.material) {
          this.disposeMaterial(child.material);
        }
      }
    });

    this.scene.remove(this.currentModel);
    this.currentModel = null;
  }

  private disposeMaterial(material: THREE.Material): void {
    // Liberar el programa/shader de la GPU
    material.dispose();

    // Liberar explícitamente las texturas asignadas al material
    const textureProperties = [
      'map',
      'alphaMap',
      'aoMap',
      'bumpMap',
      'displacementMap',
      'envMap',
      'lightMap',
      'metalnessMap',
      'normalMap',
      'roughnessMap',
    ];

    textureProperties.forEach((prop) => {
      const texture = (material as unknown as Record<string, unknown>)[prop];
      if (texture && texture instanceof THREE.Texture) {
        texture.dispose();
      }
    });
  }

  /**
   * Ajusta el renderer al contenedor del canvas, no a la ventana: así también
   * responde a cambios de layout como abrir o plegar la barra lateral.
   */
  private observeContainerResize(canvas: HTMLCanvasElement): void {
    const container = canvas.parentElement;
    if (!container) return;

    this.resizeObserver?.disconnect();
    this.resizeObserver = new ResizeObserver(([entry]) => {
      const { width, height } = entry.contentRect;
      if (width > 0 && height > 0) this.resize(width, height);
    });
    this.resizeObserver.observe(container);
  }

  private resize(width: number, height: number): void {
    this.camera.aspect = width / height;
    this.camera.updateProjectionMatrix();
    this.renderer.setSize(width, height);
    this.composer.setSize(width, height);
    // Cambiar el tamaño vacía el buffer del canvas; renderizar aquí (antes del
    // pintado) evita que se muestre un frame en negro mientras se anima el layout.
    this.composer.render();
  }

  /** Libera el bucle de render, el observer y los recursos de WebGL al salir del visor. */
  dispose(): void {
    this.resizeObserver?.disconnect();
    this.resizeObserver = null;
    cancelAnimationFrame(this.animationFrameId);
    this.loadRequest++;
    this.clearCurrentModel();
    this.isExploded = false;
    this.outlinePass?.dispose();
    this.composer?.dispose();
    this.controls?.dispose();
    this.renderer?.dispose();
  }

  ngOnDestroy(): void {
    this.dispose();
  }
}
